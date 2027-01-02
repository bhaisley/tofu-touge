// Prove the ground renderer end to end, against independent implementations.
// node tools/check-surfaces.cjs [http URL | dist folder]
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),zlib=require('node:zlib');
const {chromium}=require('playwright');
const root=path.join(__dirname,'../dist');

// A second decoder, written from the file format rather than from the shader.
function decoder(file){
  const raw=fs.readFileSync(file),n=raw.readUInt32LE(4),h=JSON.parse(raw.subarray(8,8+n));let at=8+n;
  assert.equal(raw.toString('latin1',0,4),'NTC1');
  const half=()=>{const v=raw.readUInt16LE(at);at+=2;const e=v>>10&31,f=v&1023;return (v&32768?-1:1)*(e?(1+f/1024)*2**(e-15):f*2**-24);};
  const net=[[h.inputs,h.hidden],[h.hidden,h.hidden],[h.hidden,8]].map(([c,r])=>({c,r,w:Array.from({length:c*r},half),b:Array.from({length:r},half)}));
  const body=zlib.gunzipSync(raw.subarray(at)),d=new Uint16Array(body.buffer.slice(body.byteOffset,body.byteOffset+body.length));
  const F=h.fine[0],C=h.coarse[0],grid=(base,size)=>(x,y)=>{const i=((y%size+size)%size)*size+(x%size+size)%size,o=[];
    for(let k=0;k<2;k++){const v=d[base+k*size*size+i];o.push((v>>12)/15,(v>>8&15)/15,(v>>4&15)/15,(v&15)/15);}return o;};
  const fine=grid(0,F),coarse=grid(2*F*F,C);
  return {header:h,texel(mip,x,y){
    const s=F/(8192>>mip),fx=(x+.5)*s-.5,fy=(y+.5)*s-.5,ix=Math.floor(fx),iy=Math.floor(fy),a=fx-ix,b=fy-iy;
    const cx=(fx+.5)/2-.5,cy=(fy+.5)/2-.5,jx=Math.floor(cx),jy=Math.floor(cy),c=cx-jx,e=cy-jy;
    let v=[...fine(ix,iy),...fine(ix+1,iy),...fine(ix,iy+1),...fine(ix+1,iy+1)];
    const q=[coarse(jx,jy),coarse(jx+1,jy),coarse(jx,jy+1),coarse(jx+1,jy+1)],w=[(1-c)*(1-e),c*(1-e),(1-c)*e,c*e];
    for(let k=0;k<8;k++)v.push(q.reduce((t,p,i)=>t+p[k]*w[i],0));
    v.push(a,b,Math.sin(2*Math.PI*a)/2,Math.sin(2*Math.PI*b)/2,...[0,1,2,3].map(k=>+(k===mip-h.finest)));
    net.forEach((l,i)=>{v=l.b.map((z,r)=>{for(let k=0;k<l.c;k++)z+=l.w[r*l.c+k]*v[k];return i<2?z*Math.min(1,Math.max(0,z*.25+.5)):z;});});
    return v.map(z=>Math.round(255*Math.min(1,Math.max(0,z))));
  }};
}

async function inspect(){
  const w=testWorld,d=testDrive,s=w.surfaces,r=w.renderer,gl=r.getContext(),check=(c,m)=>{if(!c)throw Error(m);};
  check(s&&s.side,'The virtual path is not running');
  w.cameraMode=1;d.place(1048);w.reset();
  for(let i=0;i<6;i++)w.render(1/60,d,false);
  // Streaming needs only the feedback pass, not finished pictures.
  const stream=async limit=>{for(let i=0;i<limit;i++){s.update(w.camera,640,360);gl.flush();await new Promise(f=>setTimeout(f,0));if(s.settled()&&i>limit/3)break;}};
  // Stand on the verge, close to the road, the gravel and a retaining wall.
  const wall=w.walls[2],mid=(wall.start+wall.end)/2;
  const look=()=>{const e=w.course.at(mid,wall.side*5.2,.75),t=w.course.at(mid+2.2,wall.side*7.9,.25);w.camera.up.set(0,1,0);w.camera.position.copy(e);w.camera.lookAt(t);w.camera.updateMatrixWorld();};
  look();
  const t0=performance.now(),from=s.stats.feedbackPasses;
  await stream(600);const streamMs=Math.round(performance.now()-t0);
  const report=s.report();check(s.settled(),'Pages never settled: '+JSON.stringify(report));
  check(report.decoded>0&&report.resident>0,'Nothing was decoded');
  // Every table entry must name a resident page that covers it.
  const start=[0,64,96,112],slots=new Map(s.slots.filter(q=>q.key>=0).map(q=>[q.x+','+q.y,q.key]));
  for(let layer=0;layer<TougeSurfaces.layers.length;layer++)for(let mip=0;mip<4;mip++)for(let y=0;y<64>>mip;y++)for(let x=0;x<64>>mip;x++){
    const i=4*((layer*64+y)*128+start[mip]+x),[sx,sy,m]=s.table.subarray(i,i+3);
    let want=255;for(let k=mip;k<4;k++)if(s.owner[layer].has(s.key(layer,k,x>>k-mip,y>>k-mip))){want=k;break;}
    check(m===want,`Entry ${layer}/${mip}/${x},${y} says ${m}, expected ${want}`);
    if(m<4)check(slots.get(sx+','+sy)===s.key(layer,m,x>>m-mip,y>>m-mip),'Entry points at the wrong page');
  }
  // Read decoded pages back from the atlas.
  const fb=gl.createFramebuffer(),tex=u=>r.properties.get(s.uniforms[u].value).__webglTexture,pages=[],size=136,seen=new Set();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  for(const q of s.slots){
    if(q.key<0)continue;const layer=q.key>>15,mip=q.key>>12&7;if(seen.has(layer+'/'+mip))continue;seen.add(layer+'/'+mip);
    const out={layer:TougeSurfaces.layers[layer],mip,x:q.key&63,y:q.key>>6&63};
    for(const [name,u] of [['color','pageColor'],['detail','pageDetail']]){
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex(u),0);
      const b=new Uint8Array(size*size*4);gl.readPixels(q.x*size,q.y*size,size,size,gl.RGBA,gl.UNSIGNED_BYTE,b);out[name]=[...b];
    }
    pages.push(out);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);r.resetState();
  // A tighter memory budget must coarsen gracefully instead of thrashing.
  const frame=()=>w.render(1/60,d,false);
  const tiers={};
  for(const name of ['low','medium','ultra','high']){
    s.configure({...TougeGraphics.tiers[name],name});
    frame();
    tiers[name]={slots:s.slots.length,atlas:s.report().atlasMiB};check(!gl.getError(),'GL error in '+name);
  }
  s.configure({...TougeGraphics.tiers.high,name:'tiny',atlas:3});look();
  await stream(160);
  check(s.pressure>0,'No back-pressure with nine pages');const evicted=s.stats.evicted;
  for(let i=0;i<40;i++){s.update(w.camera,640,360);gl.flush();await new Promise(f=>setTimeout(f,0));}
  check(s.stats.evicted-evicted<12,'Atlas thrashes: '+(s.stats.evicted-evicted));
  s.configure({...TougeGraphics.tiers.high,name:'high'});
  check(!r.getRenderTarget()&&!gl.getError(),'Leaked state');
  return {report,pages,tiers,streamMs};
}
(async()=>{
  const arg=process.argv[2];let server,url=arg;
  if(!/^https?:/.test(arg||'')){
    const base=path.resolve(arg||root),types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp'};
    server=http.createServer((q,r)=>{const f=path.join(base,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
      if(!fs.existsSync(f)){r.statusCode=404;return r.end();}r.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r);});
    await new Promise(f=>server.listen(0,'127.0.0.1',f));url='http://127.0.0.1:'+server.address().port;
  }
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|deprecated with r150/i.test(m.text()))errors.push(m.text().slice(0,900));});
    await page.addInitScript(()=>{
      for(const[name,key]of[['TougeWorld','testWorld'],['TougeDrive','testDrive']]){let c;Object.defineProperty(window,name,{get:()=>c,set:B=>{c=class extends B{constructor(...a){super(...a);window[key]=this;}};}});}
      localStorage.setItem('tofu-touge-settings-v1',JSON.stringify({music:false,sound:false}));
    });
    await page.goto(url);await page.click('#view-car',{timeout:60000});
    await page.waitForFunction(()=>document.body.dataset.state==='viewcar',null,{timeout:90000});await page.click('#car-back');
    const {report,pages,tiers,streamMs}=await page.evaluate(inspect);
    const toSrgb=v=>{v/=255;return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055);};
    let worst=0,total=0,count=0,shifted=0;const ranges=Array.from({length:8},()=>[255,0]);
    for(const p of pages){
      const codec=decoder(path.join(root,'assets/surfaces',p.layer+'.ntc'));
      // Page corners and borders included: those texels wrap around the tile.
      for(const [i,j] of [[0,0],[135,0],[0,135],[135,135],[4,4],[67,81],[131,12],[90,133],[33,58]]){
        const want=codec.texel(p.mip,p.x*128-4+i,p.y*128-4+j),o=4*(j*136+i),c=p.color,e=p.detail;
        // The atlas colour attachment is sRGB, and read-back returns the encoded bytes.
        const got=[c[o],c[o+1],c[o+2],e[o],e[o+1],e[o+2],e[o+3],c[o+3]];
        // Controls: the page must hold a picture, and the same texel one step away must not match.
        const other=codec.texel(p.mip,p.x*128-4+i+3,p.y*128-4+j+2);
        got.forEach((v,k)=>{ranges[k][0]=Math.min(ranges[k][0],v);ranges[k][1]=Math.max(ranges[k][1],v);shifted+=Math.abs(v-other[k]);
          assert(Number.isFinite(v)&&Number.isFinite(want[k]));const error=Math.abs(v-want[k]);worst=Math.max(worst,error);total+=error;count++;});
      }
    }
    assert(pages.length>=1&&worst<=3,`GPU and reference decoders differ by ${worst}/255`);
    assert(ranges.every(([lo,hi])=>hi-lo>20),'Decoded pages look blank: '+JSON.stringify(ranges));
    assert(shifted/count>3*(total/count)+1,'The comparison cannot tell neighbouring texels apart');
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({pages:pages.map(p=>p.layer+'/'+p.mip),meanError:+(total/count).toFixed(3),worst,neighbourError:+(shifted/count).toFixed(2),ranges,streamMs,tiers,report}));
    console.log('Neural pages, page table, feedback, tiers and memory pressure passed.');
  }finally{await browser.close();server?.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
