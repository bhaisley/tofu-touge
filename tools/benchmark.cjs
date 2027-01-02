// Measure any build of the game under identical, scripted conditions.
//   node tools/benchmark.cjs <dist folder | http URL> --out DIR [--shots] [--time] [--label NAME]
//     [--stages downhill,uphill,fuji-downhill,fuji-uphill] [--views chase,road,...] [--size 1280x720]
//     [--frames 30] [--tier low|medium|high|ultra] [--render-scale 1] [--chrome-args "..."] [--headed]
// The script only calls World/Drive methods that exist in every release, so an
// older checkout can be measured with the same file. Frame times include a
// one-pixel read-back, which waits for the GPU to finish each frame. The report
// names the WebGL renderer, the quality setting and the scene resolution. Each build
// runs at its own preset; --render-scale 1 makes the scene pixels equal. A 1% low
// or 99th percentile needs --frames 200 or more, below that it is the worst frame.
// About the renderer: numbers from a software rasterizer say how two
// builds compare, and nothing about the speed of a real graphics card.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const argv=process.argv.slice(2),has=n=>argv.includes(n),opt=(n,d)=>{const i=argv.indexOf(n);return i<0?d:argv[i+1];};
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml',
  '.png':'image/png','.json':'application/json','.mp3':'audio/mpeg','.wav':'audio/wav'};
function serve(root){
  return new Promise(resolve=>{
    const server=http.createServer((q,r)=>{
      const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
      if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end();}
      r.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');
      r.setHeader('content-length',fs.statSync(f).size);fs.createReadStream(f).pipe(r);
    }).listen(0,'127.0.0.1',()=>resolve(server));
  });
}
// [station along the stage, {eye offset across/along/up, target across/along/up, fov}]; null = the game's own camera
const stations={downhill:1048,uphill:870,'fuji-downhill':1510,'fuji-uphill':530};
const views={
  chase:{mode:0}, low:{mode:1}, bonnet:{mode:2},
  road:{eye:[1.2,-7,.62],to:[.4,9,.0],fov:44},        // kneeling on the asphalt behind the car
  macro:{eye:[2.9,-5.2,.34],to:[2.6,-3.6,.0],fov:38}, // forty centimetres above the aggregate
  verge:{eye:[2.4,4,1.05],to:[7.2,9.5,.1],fov:48},    // shoulder, gravel, grass
  bank:{eye:[-1.5,3,1.5],to:[-13,12,1.9],fov:52},     // whatever rises on the left: wall, cliff or forest floor
  wall:{station:{downhill:690,uphill:690},eye:[0,0,1.25],to:[null,3.2,.7],fov:46},
  rock:{eye:[0,0,2.1],to:[14,16,3.2],fov:50}
};
function instrument(){
  // Exact byte counts of every texture, render target and buffer requested from WebGL.
  const size=(f,g)=>({[g.RGBA8]:4,[g.SRGB8_ALPHA8]:4,[g.RGBA]:4,[g.RGB8]:4,[g.RGB]:4,[g.SRGB8]:4,[g.RGBA16F]:8,[g.RGBA32F]:16,[g.RG16F]:4,[g.RG8]:2,[g.R8]:1,
    [g.R16F]:2,[g.R32F]:4,[g.RG32F]:8,[g.DEPTH_COMPONENT24]:4,[g.DEPTH_COMPONENT16]:2,[g.DEPTH_COMPONENT32F]:4,[g.DEPTH24_STENCIL8]:4,
    [g.RGBA4]:2,[g.RGB565]:2,[g.R11F_G11F_B10F]:4,[g.RGB9_E5]:4,[g.RGB10_A2]:4,[g.RGBA8UI]:4,[g.RG16UI]:4,[g.R32UI]:4,[g.RGBA16UI]:8,[g.DEPTH_COMPONENT]:4,[g.RED]:1,[g.RG]:2,
    0x8E8C:1,0x8E8D:1,0x8E8E:1,0x8E8F:1,0x93B0:1}[f]??4);
  const mem=window.__gpu={textures:new Map(),buffers:new Map(),uploaded:0,targets:new Set()};
  const P=window.WebGL2RenderingContext?.prototype;if(!P)return;
  const bound=new WeakMap(),slot=g=>bound.get(g)||(bound.set(g,{unit:0,tex:{},buf:{},rb:null}),bound.get(g));
  const wrap=(n,f)=>{const o=P[n];P[n]=function(...a){const r=o.apply(this,a);f.call(this,a,r);return r;};};
  const key=(g,t)=>(t>=g.TEXTURE_CUBE_MAP_POSITIVE_X&&t<=g.TEXTURE_CUBE_MAP_NEGATIVE_Z?g.TEXTURE_CUBE_MAP:t)+':'+slot(g).unit;
  wrap('activeTexture',function(a){slot(this).unit=a[0];});
  wrap('bindTexture',function(a){slot(this).tex[key(this,a[0])]=a[1];});
  wrap('bindBuffer',function(a){slot(this).buf[a[0]]=a[1];});
  wrap('bindRenderbuffer',function(a){slot(this).rb=a[1];});
  wrap('texStorage2D',function([t,l,f,w,h]){let n=0;for(let i=0;i<l;i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i);
    mem.textures.set(slot(this).tex[key(this,t)],n*size(f,this)*(t===this.TEXTURE_CUBE_MAP?6:1));});
  wrap('texStorage3D',function([t,l,f,w,h,d]){let n=0;for(let i=0;i<l;i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i)*(t===this.TEXTURE_3D?Math.max(1,d>>i):d);
    mem.textures.set(slot(this).tex[key(this,t)],n*size(f,this));});
  wrap('texImage2D',function(a){if(a[1]!==0||a.length<9)return;mem.textures.set(slot(this).tex[key(this,a[0])],a[3]*a[4]*size(a[2],this));});
  const rb=(w,h,f,s,g)=>mem.textures.set(slot(g).rb,w*h*size(f,g)*Math.max(1,s));
  wrap('renderbufferStorage',function([,f,w,h]){rb(w,h,f,1,this);});
  wrap('renderbufferStorageMultisample',function([,s,f,w,h]){rb(w,h,f,s,this);});
  wrap('bufferData',function(a){const n=typeof a[1]==='number'?a[1]:a[1]?.byteLength||0;mem.buffers.set(slot(this).buf[a[0]],n);});
  wrap('framebufferTexture2D',function(a){if(a[3])mem.targets.add(a[3]);});
  for(const n of ['deleteTexture','deleteRenderbuffer'])wrap(n,a=>{mem.textures.delete(a[0]);mem.targets.delete(a[0]);});
  wrap('deleteBuffer',a=>mem.buffers.delete(a[0]));
  // Draw calls and triangles counted at the API, across every pass.
  const c=window.__draws={calls:0,triangles:0,vertices:0};
  const tri=(g,m,n,k=1)=>{c.calls++;c.vertices+=n*k;if(m===g.TRIANGLES)c.triangles+=n/3*k;else if(m===g.TRIANGLE_STRIP)c.triangles+=(n-2)*k;};
  wrap('drawElements',function(a){tri(this,a[0],a[1]);});wrap('drawArrays',function(a){tri(this,a[0],a[2]);});
  wrap('drawElementsInstanced',function(a){tri(this,a[0],a[1],a[4]);});wrap('drawArraysInstanced',function(a){tri(this,a[0],a[2],a[3]);});
  wrap('getExtension',function(a,e){if(a[0]==='WEBGL_multi_draw'&&e&&!e.__n){e.__n=1;
    for(const n of ['multiDrawElementsWEBGL','multiDrawElementsInstancedWEBGL']){const o=e[n].bind(e);e[n]=(m,cs,co,t,os,oo,...r)=>{
      const inst=n.includes('Instanced'),count=r[r.length-1];c.calls++;for(let i=0;i<count;i++){const k=inst?r[0][r[1]+i]:1;c.vertices+=cs[co+i]*k;c.triangles+=cs[co+i]/3*k;}
      return o(m,cs,co,t,os,oo,...r);};}}});
}
async function drive({stage,viewList,stations,views,frames,shots,time,warm,renderScale}){
  if(renderScale && testWorld.film.fullScale){testWorld.film.renderScale=testWorld.film.fullScale=renderScale;testWorld.film.resize();}
  const w=testWorld,d=testDrive,r=w.renderer,gl=r.getContext(),T=THREE,px=new Uint8Array(4);
  const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  const raf=()=>new Promise(f=>requestAnimationFrame(f));
  const native={chase:w.positionChase};let rig=null;
  w.positionChase=function(dt,c,cut){
    if(!rig)return native.chase.call(this,dt,c,cut);
    const p=w.course.sample(d.contact.s),at=v=>{const o=w.course.at(d.contact.s+v[1],v[0]);return o;};
    const e=at(rig.eye),t=at(rig.to);
    // Heights are above the rendered ground, except far targets, which are above the road.
    e.y=w.roadHeight(e.x,e.z,p.i)+rig.eye[2];t.y+=rig.to[2];
    this.camera.position.copy(e);this.look.copy(t);
  };
  // Let pages stream in for this view. Only the feedback pass runs, not whole frames.
  const settle=async()=>{const s=w.surfaces;if(!s?.update)return;
    const from=s.stats.feedbackPasses;for(let i=0;i<900;i++){s.update(w.camera,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.flush();await new Promise(f=>setTimeout(f,0));
      if(s.settled()&&s.stats.feedbackPasses-from>40)break;if(!s.side)break;}};
  const out={stage,views:{}};
  for(const name of viewList){
    const v=views[name];
    let station=stations[stage];if(v.station){if(v.station[stage]===undefined)continue;station=v.station[stage];}
    if(name==='wall'){const wall=w.walls.find(q=>{const s=w.course.physicalStation?.(station)??station;return s>=q.start&&s<=q.end;});
      if(!wall)continue;const side=wall.side*w.course.direction;rig={...v,to:[side*7.5,v.to[1],v.to[2]],eye:[side*4.1,v.eye[1],v.eye[2]]};}
    else rig=v.eye?v:null;
    w.cameraMode=v.mode??0;w.reset();d.place(station);d.speed=0;d.wheelAngle=d.rearWheelAngle=0;d.throttle=0;d.rpm=1100;d.gear=1;
    const fov=w.camera.fov;
    if(rig){const base=w.camera.updateProjectionMatrix;w.camera.updateProjectionMatrix=function(){this.fov=rig?rig.fov:this.fov;base.call(this);};w.camera.__base=base;}
    for(let i=0;i<4;i++)w.render(1/60,d,true);
    await settle();
    for(let i=0;i<warm;i++){w.render(1/60,d,false);if(i%4===3)await raf();}
    fence();
    if(shots){const c=document.createElement('canvas');c.width=gl.drawingBufferWidth;c.height=gl.drawingBufferHeight;
      w.render(1/60,d,false);c.getContext('2d').drawImage(r.domElement,0,0);await __savePicture(name,c.toDataURL('image/png'));}
    if(time){
      // A steady 80 km/h roll from the same station, one simulated 60 Hz step per frame.
      const ms=[],js=[],id=d.placementId;let calls=0,tris=0;
      const step=i=>{d.place(station+i*.37);d.placementId=id;d.speed=22.2;d.wheelAngle=d.rearWheelAngle=i*.37/.326;d.rpm=5134;d.throttle=.71;d.gear=3;w.render(1/60,d,true);};
      for(let i=-6;i<0;i++){step(i);fence();await raf();}
      for(let i=0;i<frames;i++){
        const c0=__draws.calls,t0=__draws.triangles,a=performance.now();step(i);const b=performance.now();fence();const e=performance.now();
        ms.push(e-a);js.push(b-a);calls+=__draws.calls-c0;tris+=__draws.triangles-t0;await raf();
      }
      const q=(a,f)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.max(0,Math.ceil(f*s.length)-1)];};
      const mean=ms.reduce((a,b)=>a+b,0)/ms.length,worst=[...ms].sort((a,b)=>b-a).slice(0,Math.ceil(ms.length/100));
      out.views[name]={frames,fps:+(1000/mean).toFixed(3),low1:frames<200?null:+(1000*worst.length/worst.reduce((a,b)=>a+b,0)).toFixed(3),worstMs:+Math.max(...ms).toFixed(1),
        meanMs:+mean.toFixed(1),medianMs:+q(ms,.5).toFixed(1),p95Ms:+q(ms,.95).toFixed(1),p99Ms:frames<200?null:+q(ms,.99).toFixed(1),
        cpuSubmitMs:+q(js,.5).toFixed(1),drawCalls:Math.round(calls/frames),triangles:Math.round(tris/frames)};
    }
    if(rig){const base=w.camera.__base;rig=null;w.camera.updateProjectionMatrix=base;w.camera.fov=fov;base.call(w.camera);}
  }
  w.positionChase=native.chase;
  const sum=m=>[...m.values()].reduce((a,b)=>a+b,0);let rt=0;for(const t of __gpu.targets)rt+=__gpu.textures.get(t)||0;
  let rbo=0;for(const[k,v]of __gpu.textures)if(k instanceof WebGLRenderbuffer)rbo+=v;
  out.gpuMiB={sampledTextures:+((sum(__gpu.textures)-rt-rbo)/2**20).toFixed(1),renderTargets:+((rt+rbo)/2**20).toFixed(1),geometry:+(sum(__gpu.buffers)/2**20).toFixed(1)};
  out.gpuMiB.total=+(out.gpuMiB.sampledTextures+out.gpuMiB.renderTargets+out.gpuMiB.geometry).toFixed(1);
  out.heapMiB=performance.memory?+(performance.memory.usedJSHeapSize/2**20).toFixed(1):null;
  out.programs=r.info.programs.length;out.scale=w.scale;out.resolution=[gl.drawingBufferWidth,gl.drawingBufferHeight];
  const f=w.film;out.graphics=w.graphics?.name||null;out.renderScale=f?.renderScale??1;out.scene=f?.color?[f.color.width,f.color.height]:out.resolution;
  out.samples=f?.color?.samples||0;out.filmQuality=f?.stats?.quality??null;out.glError=gl.getError();
  out.surfaces=w.surfaces?.report?.()||null;out.visibility=w.visibility?.report?.()||null;
  const ext=gl.getExtension('WEBGL_debug_renderer_info');out.renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  return out;
}
(async()=>{
  const target=argv[0],out=path.resolve(opt('--out','benchmark')),label=opt('--label','run');fs.mkdirSync(out,{recursive:true});
  const server=/^https?:/.test(target)?null:await serve(path.resolve(target));
  const url=server?'http://127.0.0.1:'+server.address().port+'/':target;
  const [width,height]=opt('--size','1280x720').split('x').map(Number);
  const args=(opt('--chrome-args','')||'').split(' ').filter(Boolean);args.push('--enable-precise-memory-info');
  const browser=await chromium.launch({args,headless:!has('--headed')});
  const report=[];
  try{
    for(const stage of opt('--stages','downhill,uphill,fuji-downhill,fuji-uphill').split(',')){
      const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage();
      let bytes=0,requests=0;const errors=[];
      page.on('pageerror',e=>{errors.push(e.message);if(has('--verbose'))console.error(e.stack);});page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,900));if(has('--verbose'))console.error(m.text().slice(0,2500));}});
      page.on('response',r=>{if(!/\.(mp3|wav)/.test(r.url())){requests++;bytes+=Number(r.headers()['content-length']||0);}});
      await page.exposeFunction('__savePicture',(name,data)=>fs.writeFileSync(path.join(out,`${stage}-${name}.png`),Buffer.from(data.split(',')[1],'base64')));
      await page.addInitScript(`(${instrument})()`);
      await page.addInitScript(({stage,tier})=>{
        for(const[name,key]of[['TougeWorld','testWorld'],['TougeDrive','testDrive']]){let ctor;
          Object.defineProperty(window,name,{get:()=>ctor,set:Base=>{ctor=class extends Base{constructor(...a){super(...a);window[key]=this;}};}});}
        localStorage.setItem('tofu-touge-settings-v1',JSON.stringify({music:false,sound:false,stage,graphics:tier||undefined}));
      },{stage,tier:opt('--tier','')});
      await page.goto(url);
      const t0=Date.now();
      await page.locator(`button[data-map="${stage.startsWith('fuji')?'fuji':'haruna'}"]`).click();
      await page.locator(`button[data-stage="${stage}"]`).click();
      await page.locator('#start-btn').click({timeout:60000});
      await page.waitForFunction(()=>document.body.dataset.state==='countdown',null,{timeout:180000});
      const loadMs=Date.now()-t0;const loaded=bytes,loadedRequests=requests;
      await page.keyboard.press('p');await page.waitForFunction(()=>document.body.dataset.state==='paused');
      const result=await page.evaluate(drive,{stage,viewList:opt('--views','chase').split(','),stations,views,
        frames:Number(opt('--frames',30)),shots:has('--shots'),time:has('--time'),warm:Number(opt('--warm',16)),renderScale:Number(opt('--render-scale',0))});
      Object.assign(result,{loadMs,requestsAtStart:loadedRequests,MiBAtStart:+(loaded/2**20).toFixed(2),MiBTotal:+(bytes/2**20).toFixed(2),errors});
      report.push(result);console.log(JSON.stringify(result));
      if(errors.length)process.exitCode=1;
      await context.close();
    }
  }finally{await browser.close();server?.close();}
  fs.writeFileSync(path.join(out,`${label}.json`),JSON.stringify(report,null,1));
})().catch(e=>{console.error(e);process.exitCode=1;});
