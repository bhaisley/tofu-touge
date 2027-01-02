// Run the real display pipeline in the packaged HTML or from a local server.
// node tools/check-film.cjs ["Tofu Touge.html"] [--touch] [--reduced] [--webgl1]
// SIZE=800x450 keeps a software rasterizer bearable. Widths under 760 take the
// touch path.
// Set FRAMES=240 SIZE=1920x1080 to collect additional steady-state timings.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

async function exercise({station,frames,noFloat,compact,deep}){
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
    check(f.color.texture.type===T.HalfFloatType && f.color.depthTexture,'HDR buffer type');
    const sized=()=>{
      const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,k=f.renderScale;
      check(f.color.width===Math.round(W*k) && f.color.height===Math.round(H*k),'Scene target is not output*renderScale');
      check(f.contact.width===Math.ceil(f.color.width/2),'Contact target size');
      check(f.temporal.every(t=>t.width===W && t.height===H),'History is not output-sized');
      check(f.stats.renderScale===k && f.stats.scene[0]===f.color.width && f.stats.output[0]===W,'Reported sizes');
      check(f.color.samples===(w.graphics.msaa && f.coverage?2:0),'Multisampling outside the ultra setting');
    };
    sized();
    const full=w.graphics.modern?w.graphics.renderScale:1;
    check(f.renderScale===full && f.fullScale===full,'Render scale differs from the graphics profile');
    const contacts=!f.coarse && (!w.graphics.modern || !!w.graphics.contacts);
    check(f.stats.passes===(contacts?6:5) && f.stats.history>=8,'Incomplete pipeline');
    check(f.stats.contacts===contacts,'Contact pass');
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
    const phases=[];
    for(let i=1;i<4;i++){move(frames+i*.01);phases.push(f.noisePhase.value);}
    check(f.noisePhase===TougeFilm.noisePhase && new Set(phases).size===3 && phases.every(x=>x>=0 && x<1),'Noise phase');
    const pose={yaw:.85,pitch:.19,zoom:1.14};
    for(let i=0;i<8;i++)w.render(1/60,d,false,pose);
    check(f.uniforms.stable.value===1 && f.uniforms.age.value===7 && f.stats.shutter===0,'Garage sample convergence');
    if(deep){
      // A parked view must come to rest, and hold detail that one low-resolution
      // frame does not. Compare both with 32 native frames averaged.
      const settle=n=>{for(let i=0;i<n;i++)w.render(1/60,d,false,pose);};
      const own=f.renderScale;
      f.frame=0;settle(24);const early=screen();settle(8);const late=screen();
      let drift=0;
      for(let k=0;k<late.length;k++)drift+=Math.abs(late[k]-early[k]);
      stats.settledDrift=+(drift/late.length*4/3).toFixed(3);
      check(stats.settledDrift<.6,'A parked view keeps changing: '+stats.settledDrift);
      if(own<1){
        const enlarge=new T.ShaderMaterial({vertexShader:f.finish.vertexShader,uniforms:f.uniforms,depthTest:false,depthWrite:false,toneMapped:false,
          fragmentShader:`varying vec2 st;uniform highp sampler2D sceneImage,sharpFrame;uniform vec2 pixel,jitter;void main(){
            vec2 p=st/pixel+jitter-.5,f=fract(p);ivec2 q=ivec2(floor(p)),m=textureSize(sceneImage,0)-1;
            #define AT(x,y) texelFetch(sceneImage,clamp(q+ivec2(x,y),ivec2(0),m),0).rgb
            gl_FragColor=vec4(mix(mix(AT(0,0),AT(1,0),f.x),mix(AT(0,1),AT(1,1),f.x),f.y),texture2D(sharpFrame,st).a);}`});
        const into=f.temporal[f.flip];
        f.draw(enlarge,into);f.uniforms.sharpFrame.value=into.texture;f.draw(f.finish,null);
        const single=screen();enlarge.dispose();
        f.renderScale=1;f.resize();f.frame=0;settle(33);const reference=screen();
        f.renderScale=own;f.resize();f.frame=0;
        const detail=bytes=>{
          const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,out=new Float32Array((W-2)*(H-2));
          for(let y=1,n=0;y<H-1;y++)for(let x=1;x<W-1;x++,n++){
            const k=4*(y*W+x)+1;
            out[n]=4*bytes[k]-bytes[k-4]-bytes[k+4]-bytes[k-4*W]-bytes[k+4*W];
          }
          return out;
        };
        const wanted=detail(reference),correlation=bytes=>{
          const a=detail(bytes);let ab=0,aa=0,bb=0;
          for(let i=0;i<a.length;i++){ab+=a[i]*wanted[i];aa+=a[i]*a[i];bb+=wanted[i]*wanted[i];}
          return ab/Math.sqrt(aa*bb);
        };
        stats.detail={upsampled:+correlation(late).toFixed(3),bilinear:+correlation(single).toFixed(3)};
        check(stats.detail.upsampled>stats.detail.bilinear+.03,'Upsampling adds no detail: '+JSON.stringify(stats.detail));
      }
      // The frame budget spends scene pixels before canvas pixels, and a new
      // render scale leaves the accumulated picture alone.
      settle(3);
      const minimum=Math.min(.55,f.fullScale),full=f.renderScale,canvas=w.scale,age=f.frame,kept=f.temporal.map(t=>t.texture);
      while(f.renderScale===full)w.measureFrame(.035);
      check(w.scale===canvas && f.frame===age && f.temporal.every((t,i)=>t.texture===kept[i]),'Render scale reset the history');
      sized();settle(1);check(f.stats.history===age && f.uniforms.reuse.value===1,'History lost after a scale change');
      for(let i=0;i<4000 && w.scale>w.minScale+.011;i++){
        if(w.scale<canvas)check(f.renderScale<=.5501,'Canvas shrank before the scene');
        w.measureFrame(.035);
      }
      check(f.renderScale>=.55-1e-6,'Render scale below its floor');sized();
      for(let i=0;i<40000 && (w.scale<canvas-.001 || f.renderScale<full-.001);i++)w.measureFrame(1/60);
      check(Math.abs(w.scale-canvas)<.002 && Math.abs(f.renderScale-full)<.002,'Resolution recovery');
      const setting=w.graphics.requested;
      if(!f.coarse){
        // Contact shadows outlast the scene pixels, and come back with them.
        f.stats.quality=2;f.pressure=0;
        for(let i=0;i<4000 && f.stats.quality===2;i++)w.measureFrame(.035);
        check(f.renderScale<=minimum+.011,'Contact pass dropped before the render scale');
        for(let i=0;i<40000 && (w.scale<canvas-.001 || f.renderScale<full-.001 || f.stats.quality<2);i++)w.measureFrame(1/60);
        check(f.stats.quality===2 && Math.abs(f.renderScale-full)<.002,'Contact pass recovery');
      }
      for(const name of ['low','ultra',setting]){
        w.setGraphics(name);check(f.renderScale===(w.graphics.modern || name==='low'?w.graphics.renderScale:1),'Setting '+name);sized();
        settle(1);check(!gl.getError(),'WebGL error in setting '+name);
      }
      f.stats.quality=f.coarse?1:2;f.pressure=0;
      for(let i=0;i<8;i++)w.render(1/60,d,false,pose);
    }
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
    if(contacts)check(shadowed>100 && shadowed<visible.length/4,'Contact occlusion');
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
  if(!f.active){
    check(TougeFilm.noisePhase.value===.5 && f.noisePhase.value===.5,'Dither moves without a resolve');
    w.setGraphics('ultra');w.setGraphics('auto');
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
      const result=await page.evaluate(exercise,{station,noFloat,compact,deep:stage==='downhill',frames:Number(process.env.FRAMES||8)});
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
    assert(await page.evaluate(()=>!testWorld.film.active||(()=>{
      const f=testWorld.film,W=testWorld.renderer.getContext().drawingBufferWidth;
      return f.temporal[0].width===W && f.color.width===Math.round(W*f.renderScale);
    })()));
    assert.deepEqual(errors,[]);
    console.log('All four lighting setups, camera cuts, history, frame budget and pause settings passed.');
  }finally{await browser.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});
