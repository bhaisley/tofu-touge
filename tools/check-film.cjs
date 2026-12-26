// Run the real display pipeline in the packaged HTML or from a local server.
// node tools/check-film.cjs ["Tofu Touge.html"] [--touch] [--reduced] [--webgl1]
// Set FRAMES=240 SIZE=1920x1080 to collect additional steady-state timings.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

async function exercise({station,frames,noFloat,compact}){
  const w=window.testWorld,d=window.testDrive,f=w.film,r=w.renderer,gl=r.getContext(),T=THREE;
  const check=(condition,description)=>{if(!condition)throw Error(description);};
  const stats={course:w.course.mapId,night:w.course.night,vehicle:w.vehicleId};
  const art=w.sky.material.uniforms;
  check(art.ready.value===1 && art.measured.value===1,'Environment missing');
  check(Boolean(w.scene.environment)===!noFloat,'Wrong PMREM fallback');
  check(w.wetRoad.uniforms.wetHalfWidth.value===w.course.half,'Misaligned edge markings');
  if(compact)check(!w.headlamps.some(l=>l.map),'Excess lamp samplers');
  if(f.active){
    let protectedCount=0;
    w.scene.traverse(o=>{
      const m=o.material;
      if(m?.transparent && !m.depthWrite){
        check(m.blending===T.CustomBlending && m.blendSrcAlpha===T.ZeroFactor &&
          m.blendDstAlpha===T.OneFactor,'Overwrites motion ID: '+o.name);
        protectedCount++;
      }
    });
    check(protectedCount>5,'Expected transparent overlays');
  }
  check(w.vehicleProbes.live?.bounce?.length>0,'Missing directional irradiance');
  check(w.vehicleProbes.live.texture.name===stats.course+(stats.night?'-night':'')+'-reflections.webp','Wrong probes');
  const materials=new Set();
  w.car.group.traverse(mesh=>{
    if(mesh.isMesh && mesh.material.isMeshStandardMaterial)materials.add(mesh.material);
  });
  check(materials.size>10,'Vehicle not loaded');
  for(const material of materials){
    check(material.normalMap?.image && material.roughnessMap?.image,'Missing PBR map');
    if(f.active && !material.transparent)check(!material.alphaToCoverage,'Alpha-to-coverage hides vehicle markings');
  }
  stats.finishes=materials.size;
  const move=i=>{
    const last=d.placementId;
    d.place(station+i*.37);d.placementId=last;
    d.speed=22.2;d.wheelAngle=d.rearWheelAngle=i*.37/.326;
    d.rpm=5134;d.throttle=.71;d.gear=3;
    w.render(1/60,d,true);
  };
  const raf=()=>new Promise(done=>requestAnimationFrame(done));
  const pixel=new Uint8Array(4);
  const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
  const screen=()=>{
    const bytes=new Uint8Array(4*gl.drawingBufferWidth*gl.drawingBufferHeight);
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    return bytes;
  };
  const summary=values=>{
    if(!values.length)return null;
    values.sort((a,b)=>a-b);
    const p=fraction=>+values[Math.floor(fraction*(values.length-1))].toFixed(2);
    return {count:values.length,median:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
  };
  w.cameraMode=0;w.reset();
  for(let i=-15;i<0;i++){move(i);if(i%4===0)await raf();}
  fence();await raf();
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const queries=[],gpu=[],js=[],intervals=[];
  for(let i=0;i<frames;i++){
    const query=ext && i%3===0?gl.createQuery():null;
    if(query){queries.push(query);gl.beginQuery(ext.TIME_ELAPSED_EXT,query);}
    const start=performance.now();move(i);js.push(performance.now()-start);
    if(query)gl.endQuery(ext.TIME_ELAPSED_EXT);
    await raf();intervals.push(performance.now()-start);
  }
  move(frames);
  const visible=screen();
  check(visible.some((x,i)=>i%4!==3 && x>90),'Dark frame');
  if(ext && !gl.getParameter(ext.GPU_DISJOINT_EXT)){
    for(const q of queries){
      if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
    }
  }
  for(const q of queries)gl.deleteQuery(q);
  Object.assign(stats,{resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],post:{...f.stats},
    intervalMs:summary(intervals),submitMs:summary(js),gpuMs:summary(gpu)});
  if(f.active){
    check(f.color.texture.type===T.HalfFloatType && f.color.depthTexture && f.color.width===gl.drawingBufferWidth,'HDR buffer size/type');
    check(f.stats.passes===(f.coarse?5:6) && f.stats.history>=8,'Incomplete pipeline');
    check(f.stats.contacts!==f.coarse,'Contact pass');
    check(f.stats.shutter>0===(!w.reducedMotion && w.motionBlur),'Motion preference');
    check(f.uniforms.glare.value>0 && f.uniforms.sharpFrame.value!==f.uniforms.history.value,'Bloom or history alias');
    check(f.delta[0].elements.some((v,i)=>Math.abs(v-f.delta[1].elements[i])>.001),'Body vs world motion');
    for(let j=2;j<6;j++)check(f.delta[j].elements.some((v,i)=>Math.abs(v-f.delta[1].elements[i])>.001),'Wheel vs body motion');
    // Re-composite one frozen sample without the shutter. With reduced
    // motion it must be byte-identical. Otherwise the road must change.
    f.uniforms.shutter.value=0;f.draw(f.finish,null);
    const crisp=screen();let changed=0;
    for(let k=0;k<visible.length;k+=4)if(Math.abs(visible[k+1]-crisp[k+1])>1)changed++;
    stats.blurPixels=changed;
    check(w.reducedMotion?changed===0:changed>100,'Velocity resolve');
    // The texture cutout can be valid and still disappear after the
    // multisample resolve. Compare identical jitter phases with and without
    // the registration and decals on the actual chase camera.
    const decals=w.car.body.getObjectByName('marks');
    check(decals?.visible,'Missing markings batch');
    f.render(w,w.camera,1/60,0,true,false);
    const marked=screen();
    decals.visible=false;
    try{f.render(w,w.camera,1/60,0,true,false);}finally{decals.visible=true;}
    const unmarked=screen();let painted=0;
    for(let k=0;k<marked.length;k+=4)if(Math.abs(marked[k+1]-unmarked[k+1])>15)painted++;
    check(painted>15,'No visible markings in chase view');
    stats.decalPixels=painted;
    const pose={yaw:.85,pitch:.19,zoom:1.14};
    for(let i=0;i<8;i++)w.render(1/60,d,false,pose);
    check(f.uniforms.stableWeight.value===7/8 && f.stats.shutter===0,'Garage sample convergence');
    // Inspect the real HDR surface tags on a side view. This also catches
    // shader hook conflicts that would silently break only the car's vectors.
    const probe=new T.ShaderMaterial({
      vertexShader:f.finish.vertexShader,uniforms:f.uniforms,depthTest:false,depthWrite:false,toneMapped:false,
      fragmentShader:'varying vec2 st;uniform sampler2D sceneImage,occlusion;void main(){vec4 a=texture2D(sceneImage,st);gl_FragColor=vec4(float(a.a<0.),float(a.a< -7.5),texture2D(occlusion,st).r,1.);}'
    });
    f.draw(probe,null);
    const tagged=screen();let moving=0,wheels=0,shadowed=0;
    for(let i=0;i<tagged.length;i+=4){
      if(tagged[i]>128)moving++;
      if(tagged[i+1]>128)wheels++;
      if(tagged[i+2]<235)shadowed++;
    }
    probe.dispose();
    check(moving>1000 && wheels>100 && moving>wheels*2,'Motion masks');
    if(!f.coarse)check(shadowed>100 && shadowed<visible.length/4,'Contact occlusion');
    w.cycleCamera();move(frames+1);
    check(!f.stats.history && !f.stats.shutter && !f.uniforms.reuse.value,'Camera cut');
    move(frames+2);d.place(station);w.render(1/60,d,true);
    check(!f.stats.history,'Reset after recovery');
    w.render(.115,d,true);
    check(!f.stats.history,'Tab return');
    for(let i=0;i<110;i++)f.budget(.035,true);
    move(frames+3);
    check(f.stats.quality===0 && f.stats.passes===2 && !f.stats.shutter,'Load shedding');
    for(let i=0;i<1500;i++)f.budget(1/60,true);
    check(f.stats.quality===(f.coarse?1:2),'Quality recovery');
  }
  check(w.camera.projectionMatrix.elements[8]===0 && w.camera.projectionMatrix.elements[9]===0,'Leaked projection jitter');
  check(!r.getRenderTarget() && r.autoClear && r.info.autoReset,'Leaked renderer state');
  check(!gl.getError(),'WebGL error');
  return stats;
}

async function check(){
  const args=process.argv.slice(2),touch=args.includes('--touch'),reduced=args.includes('--reduced'),legacy=args.includes('--webgl1');
  const noFloat=args.includes('--no-float'),compact=args.includes('--compact');
  const target=args.find(arg=>!arg.startsWith('--'))||path.join(__dirname,'../Tofu Touge.html');
  const offline=!/^https?:/.test(target);
  const [width,height]=(process.env.SIZE||'1280x720').split('x').map(Number);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const page=await browser.newPage({offline,viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-700));});
    await page.addInitScript(({legacy,noFloat,compact})=>{
      for(const Cls of [WebGLRenderingContext,window.WebGL2RenderingContext].filter(Boolean)){
        const proto=Cls.prototype,ext=proto.getExtension,query=proto.getParameter;
        if(noFloat)proto.getExtension=function(name){
          return /color_buffer_(half_)?float/i.test(name)?null:ext.call(this,name);
        };
        if(compact)proto.getParameter=function(name){
          return name===this.MAX_TEXTURE_IMAGE_UNITS?8:query.call(this,name);
        };
      }
      if(legacy){
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...options){
          return type==='webgl2'?null:get.call(this,type,...options);
        };
      }
      for(const [name,key] of [['TougeWorld','testWorld'],['TougeDrive','testDrive']]){
        let ctor;
        Object.defineProperty(window,name,{get:()=>ctor,set:Base=>{
          ctor=class extends Base{constructor(...args){super(...args);window[key]=this;}};
        }});
      }
      localStorage.setItem('tofu-touge-settings-v1',JSON.stringify({music:false,sound:false}));
    },{legacy,noFloat,compact});
    await page.goto(offline?pathToFileURL(path.resolve(target)).href:target,{timeout:90000});
    const click=s=>page.locator(s).click({timeout:80000});
    const state=name=>page.waitForFunction(s=>document.body.dataset.state===s,name,{timeout:90000});
    for(const [stage,station] of [['downhill',1048],['uphill',870],['fuji-downhill',1510],['fuji-uphill',530]]){
      await click('button[data-map="'+(stage.startsWith('fuji')?'fuji':'haruna')+'"]');
      await click('button[data-stage="'+stage+'"]');await click('#view-car');await state('viewcar');await click('#car-back');
      const result=await page.evaluate(exercise,{station,noFloat,compact,frames:Number(process.env.FRAMES||8)});
      assert.equal(result.post.active,!legacy&&!noFloat);
      console.log(stage,JSON.stringify(result));
      assert.deepEqual(errors,[]);
    }
    await page.setViewportSize({width:903,height:564});
    await click('#start-btn');await state('countdown');await page.keyboard.press('p');await state('paused');
    if(!legacy && !noFloat && !reduced){
      await click('#blur-setting');
      assert(await page.evaluate(()=>!testWorld.motionBlur && JSON.parse(localStorage.getItem('tofu-touge-settings-v1')).motionBlur===false));
      await click('#blur-setting');
    }else assert.equal(await page.locator('#blur-setting').count(),0);
    assert(await page.evaluate(()=>!testWorld.film.active||testWorld.film.color.width===testWorld.renderer.getContext().drawingBufferWidth));
    assert.deepEqual(errors,[]);
    console.log('All four lighting setups, camera cuts, history, frame budget and pause settings passed.');
  }finally{await browser.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});
