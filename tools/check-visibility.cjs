// Verify occlusion culling, terrain detail and the lighter car passes on the real frames.
//   node tools/check-visibility.cjs [dist folder | http URL] [--stages downhill,fuji-downhill,...]
//     [--size 640x360] [--stations 4] [--steps 8] [--webgl1] [--no-float]
// Every compared pair shares the camera, jitter, time and shadow map. The script
// reads the linear scene target, before the temporal filter could hide an error.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const argv=process.argv.slice(2),opt=(n,d)=>{const i=argv.indexOf(n);return i<0?d:argv[i+1];};
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const serve=root=>new Promise(done=>{const s=http.createServer((q,r)=>{
  const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}
  r.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r);
}).listen(0,'127.0.0.1',()=>done(s));});

async function exercise({stations,steps,fallback}){
  const w=testWorld,d=testDrive,v=w.visibility,r=w.renderer,gl=r.getContext(),T=THREE,f=w.film;
  const check=(ok,what)=>{if(!ok)throw Error(what);};
  const raf=()=>new Promise(go=>requestAnimationFrame(go));
  const report={stage:w.course.mapId+(w.course.night?' night':' day'),active:v.active,stations:[]};

  // --- Terrain tiles: every level must meet its neighbours on the same rim.
  const rim=({start,count},a)=>{
    const edges=new Map();
    for(let i=start;i<start+count;i+=3)for(let k=0;k<3;k++){
      const p=a[i+k],q=a[i+(k+1)%3],key=Math.min(p,q)+':'+Math.max(p,q);
      edges.set(key,(edges.get(key)||0)+1);
    }
    check([...edges.values()].every(n=>n<=2),'Overlapping terrain triangles');
    return [...edges].filter(([,n])=>n===1).map(([key])=>key).sort().join();
  };
  const area=({start,count},a,p)=>{ // signed plan area: a hole or a fold would change it
    let sum=0;
    for(let i=start;i<start+count;i+=3){
      const [A,B,C]=[a[i]*3,a[i+1]*3,a[i+2]*3];
      const s=(p[B]-p[A])*(p[C+2]-p[A+2])-(p[B+2]-p[A+2])*(p[C]-p[A]);
      check(s<0,'Terrain triangle faces down');sum+=s;
    }
    return sum;
  };
  if(!fallback){
    check(v.tiles.length>1,'The mountainside is not tiled');
    const {index,attributes}=v.ground.geometry;let coarse=0;
    for(const {levels} of v.tiles){
      const want=rim(levels[0],index.array),size=area(levels[0],index.array,attributes.position.array);
      for(const level of levels.slice(1)){
        coarse++;
        check(rim(level,index.array)===want,'A coarse tile leaves a crack');
        check(Math.abs(area(level,index.array,attributes.position.array)/size-1)<1e-5,'A coarse tile has a hole');
      }
    }
    report.terrain={tiles:v.tiles.length,coarseVersions:coarse};
    report.batches=report.sections=0;w.scene.traverse(o=>{if(o.sections){report.batches++;report.sections+=o.sections.length;}});
  }
  const flags=()=>{const out=[];w.scene.traverse(o=>{out.push(o.visible);if(o.sections)for(const x of o.sections)out.push(!x.hidden);});return out;};
  // Steady 80 km/h, or 200 km/h in a growing slide that swings the camera.
  const move=(s,i,wild=false)=>{
    const id=d.placementId;d.place(s+i*(wild?.93:.37));d.placementId=id;if(wild)d.heading+=.016*i;
    d.speed=22.2;d.wheelAngle=d.rearWheelAngle=i*.37/.326;d.rpm=5134;d.throttle=.71;d.gear=3;
    w.render(1/60,d,true);
  };
  const length=w.course.finish-w.course.start;
  if(fallback){
    for(let i=0;i<3;i++)move(w.course.start+length*.4,i);
    check(!v.active && v.report().hidden===0 && !v.pass,'The direct path must leave culling off');
    check(gl.getError()===0,'WebGL error');
    return report;
  }

  // --- Read the main target of one render as display-referred bytes.
  const {width,height}=(w.render(1/60,d,false),f.color),half=new Uint16Array(4*width*height);
  const code=new Uint8Array(65536);
  for(let i=0;i<65536;i++){const x=T.DataUtils.fromHalfFloat(i);code[i]=Math.round(255*(Math.max(0,x)/(1+Math.max(0,x)))**(1/2.2));}
  const grab=()=>{r.readRenderTargetPixels(f.color,0,0,width,height,half);const out=new Uint8Array(3*width*height);
    for(let i=0;i<width*height;i++)for(let c=0;c<3;c++)out[3*i+c]=code[half[4*i+c]];return out;};
  const compare=(a,b)=>{let over=0,peak=0;
    for(let i=0;i<a.length;i+=3){const e=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));if(e>2)over++;peak=Math.max(peak,e);}
    return {share:over/(width*height),peak};};
  // Repeat the main scene render inside Film.render, first as a reference.
  const native=r.render.bind(r);let twice=null;
  r.render=(scene,camera)=>{
    if(twice && scene===w.scene && r.getRenderTarget()===f.color)twice(()=>native(scene,camera));
    else native(scene,camera);
  };
  const info=()=>({calls:r.info.render.calls,triangles:r.info.render.triangles});
  v.adaptive=false;
  let worst=0,hiddenSeen=0;
  for(let k=0;k<stations;k++){
    const at=w.course.start+length*(k+.5)/stations,row={station:Math.round(at),hidden:[],changed:[]};
    w.cameraMode=k%3;w.reset();d.place(at);
    // Right after a cut nothing may be hidden, whatever was known before.
    for(let i=0;i<2;i++){let n=-1;twice=draw=>{n=v.hidden.length;draw();};w.render(1/60,d,true);
      check(n===0,'Something was hidden just after a cut');}
    twice=null;
    for(let i=1;i<=steps+5;i++){
      if(i>5)twice=draw=>{
        const n=v.hidden.length;
        for(const c of v.hidden)v.show(c,true);
        draw();const all=info(),reference=grab();
        for(const c of v.hidden)v.show(c,false);
        draw();const less=info(),{share,peak}=compare(reference,grab());
        row.hidden.push(n);row.changed.push(share);worst=Math.max(worst,share);hiddenSeen+=n;
        row.peak=Math.max(row.peak||0,peak);
        row.calls=[all.calls,less.calls];row.triangles=[Math.round(all.triangles),Math.round(less.triangles)];
      };
      const before=flags(),inside=r.render;let during=null;
      r.render=(scene,camera)=>{if(scene===w.scene && r.getRenderTarget()===f.color)during=flags();return inside(scene,camera);};
      let after=null;const end=v.afterMain;v.afterMain=function(){end.call(this);after=flags();};
      try{move(at,i,k%2===1);}finally{r.render=inside;v.afterMain=end;}
      // Streaming changes flags earlier in the frame; only the main pass must not.
      check(before.length===after.length && !v.hidden.length,'Flags were not restored');
      if(i===steps+5)row.restored=during.some((x,j)=>x!==after[j])||!row.hidden.at(-1);
      twice=null;await raf();
    }
    check(row.restored,'The hidden flags did not come back after the main pass');
    report.stations.push(row);
  }
  report.worstShare=worst;
  check(worst<1e-4,'Culling changed the picture: '+worst);

  // A failed frame must not leave anything invisible.
  const draw=r.renderBufferDirect;let hiddenWhenThrown=0;
  const visible=()=>v.candidates.filter(c=>c.mesh.visible && !c.section?.hidden).length,count=visible();
  r.renderBufferDirect=()=>{if(r.getRenderTarget()===f.color){hiddenWhenThrown=v.hidden.length;throw Error('planned');}};
  let thrown=false;try{w.render(1/60,d,false);}catch(e){thrown=e.message==='planned';}
  r.renderBufferDirect=draw;
  check(thrown && visible()===count,'An exception left objects hidden');
  for(let i=0;i<2;i++)w.render(1/60,d,false);

  // --- Lighter shadow and mirror passes against the full car.
  w.cameraMode=0;w.reset();d.place(w.course.start+length*.4);w.render(1/60,d,true);
  // Hold the wind, the clock, the dither and page streaming still, and count
  // as a cut to redraw every pass.
  const clock=performance.now,now=clock.call(performance),elapsed=w.elapsed;performance.now=()=>now;
  const tick=f.tick,stream=w.surfaces?.update;if(stream)w.surfaces.update=()=>{};
  const shot=()=>{let out;w.elapsed=elapsed;f.tick=tick;w.cameraReady=false;twice=go=>{go();out=grab();};
    w.render(1/60,d,false);twice=null;return out;};
  v.detail=true;shot();const light=shot(),again=shot(),noise=compare(light,again).share;
  const meshes=[];w.car.group.traverse(o=>{if(o.isMesh && Object.hasOwn(o,'onBeforeShadow'))meshes.push([o,o.onBeforeShadow]);});
  for(const [m] of meshes)m.onBeforeShadow=()=>{};
  const shadowDiff=compare(light,shot());for(const [m,h] of meshes)m.onBeforeShadow=h;
  const reflect=v.reflect;v.reflect=()=>{};const mirrorDiff=compare(light,shot());v.reflect=reflect;
  v.detail=false;const terrainDiff=compare(light,shot());v.detail=true;
  performance.now=clock;if(stream)w.surfaces.update=stream;
  report.passes={repeatNoise:noise,shadow:shadowDiff,mirror:mirrorDiff,terrain:terrainDiff,lightShadowMeshes:meshes.length};
  check(noise===0,'The pass comparison is not repeatable');
  for(const [name,{share,peak}] of Object.entries({shadow:shadowDiff,mirror:mirrorDiff,terrain:terrainDiff}))
    check(share<.002 && peak<48,'The lighter '+name+' pass is visible');
  check(w.car.group.children.length && !v.reflected,'A light car stayed on the main view');

  // Orbit quickly, resize and mark an object as seen.
  const some=v.candidates.find(c=>c.streak>2)||v.candidates[0];some.streak=9;v.seen(some.mesh);check(some.streak===0,'seen() must show an object');
  w.camera.fov+=20;w.camera.updateProjectionMatrix();
  check(!v.latest || v.openEdges(w.camera,v.latest)===15,'A wider view must open all four edges');
  w.scale*=.9;w.resize();let n=-1;twice=go=>{n=v.hidden.length;go();};w.render(1/60,d,false);twice=null;
  check(n===0,'A resize must show everything');
  check(gl.getError()===0,'WebGL error');
  report.report=v.report();report.hiddenSeen=hiddenSeen;
  r.render=native;
  v.adaptive=true;v.asleep=2;v.judged=23;v.worth=0;for(let i=0;i<2;i++)w.render(1/60,d,false);
  check(v.asleep===0,'A resting pass must wake up');v.adaptive=false;
  v.configure({...w.graphics,occlusion:false});check(!v.active && !v.pass,'configure() must switch culling off');
  v.configure({...w.graphics,occlusion:true});check(v.active,'configure() must switch culling on');
  w.render(1/60,d,false);v.dispose();w.render(1/60,d,false);check(gl.getError()===0,'WebGL error after dispose');
  return report;
}
(async()=>{
  const target=argv[0]&&!argv[0].startsWith('--')?argv[0]:path.join(__dirname,'../dist');
  const server=/^https?:/.test(target)?null:await serve(path.resolve(target));
  const url=server?'http://127.0.0.1:'+server.address().port+'/':target,[width,height]=opt('--size','640x360').split('x').map(Number);
  const webgl1=argv.includes('--webgl1'),noFloat=argv.includes('--no-float');
  const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
  try{
    for(const stage of opt('--stages','downhill,uphill,fuji-downhill,fuji-uphill').split(',')){
      const page=await browser.newPage({viewport:{width,height}}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Visibility:|error/i.test(m.text())&&!/404|ERR_/.test(m.text()))errors.push(m.text().slice(0,600));});
      await page.addInitScript(({stage,webgl1,noFloat})=>{
        for(const[name,key]of[['TougeWorld','testWorld'],['TougeDrive','testDrive']]){let ctor;
          Object.defineProperty(window,name,{get:()=>ctor,set:Base=>{ctor=class extends Base{constructor(...a){super(...a);window[key]=this;}};}});}
        localStorage.setItem('tofu-touge-settings-v1',JSON.stringify({music:false,sound:false,stage}));
        if(webgl1){const get=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...a){return type==='webgl2'?null:get.call(this,type,...a);};}
        if(noFloat)for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext]){const get=C.prototype.getExtension;
          C.prototype.getExtension=function(name){return /color_buffer_(half_)?float/.test(name)?null:get.call(this,name);};}
      },{stage,webgl1,noFloat});
      await page.goto(url);
      await page.locator(`button[data-map="${stage.startsWith('fuji')?'fuji':'haruna'}"]`).click();
      await page.locator(`button[data-stage="${stage}"]`).click();
      await page.locator('#start-btn').click({timeout:60000});
      await page.waitForFunction(()=>document.body.dataset.state==='countdown',null,{timeout:180000});
      await page.keyboard.press('p');await page.waitForFunction(()=>document.body.dataset.state==='paused');
      const result=await page.evaluate(exercise,{stations:Number(opt('--stations',4)),steps:Number(opt('--steps',8)),fallback:webgl1||noFloat});
      console.log(JSON.stringify(result,(k,x)=>typeof x==='number'&&!Number.isInteger(x)?+x.toPrecision(3):x));
      if(errors.length)throw Error(errors.join('\n'));
      await page.close();
    }
  }finally{await browser.close();server?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
