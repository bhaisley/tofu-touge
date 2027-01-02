// The ground must survive what networks and drivers do:
//   node tools/check-surface-faults.cjs [dist]
// 1. a missing picture, 2. a dropped scan download that works the second time,
// 3. a driver that cannot link the neural decoder.
'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=path.resolve(process.argv[2]||path.join(__dirname,'../dist')),types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp'};
const server=http.createServer((q,r)=>{
  const f=path.join(base,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  if(!f.startsWith(base)||!fs.existsSync(f)){r.statusCode=404;return r.end();}
  r.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r);
});
async function open(browser,url,prepare){
  const page=await browser.newPage({viewport:{width:800,height:450}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    let c;Object.defineProperty(window,'TougeWorld',{get:()=>c,set:B=>{c=class extends B{constructor(...a){super(...a);window.testWorld=this;}};}});
    localStorage.setItem('tofu-touge-settings-v1',JSON.stringify({music:false,sound:false}));
  });
  await prepare(page);await page.goto(url);await page.click('#view-car',{timeout:60000});
  await page.waitForFunction(()=>document.body.dataset.state==='viewcar',null,{timeout:90000});
  return {page,errors};
}
// Drive the feedback loop without waiting for whole frames.
const stream=(page,done)=>page.evaluate(async done=>{
  const w=testWorld,s=w.surfaces,ok=new Function('s','return '+done),end=performance.now()+40000;
  while(!ok(s)&&performance.now()<end){s.update(w.camera,800,450);w.renderer.getContext().flush();await new Promise(go=>setTimeout(go,4));}
  return {ok:!!ok(s),decoded:s.stats.decoded,side:s.side,busy:s.busy,failed:[...s.failed].map(([n,f])=>[n,f.tries]),gl:w.renderer.getContext().getError()};
},done);
(async()=>{
  await new Promise(go=>server.listen(0,'127.0.0.1',go));
  const url='http://127.0.0.1:'+server.address().port,browser=await chromium.launch();
  try{
    let missing=0;const drops=new Map();
    const a=await open(browser,url,async page=>{
      await page.route(/gravel-albedo\.webp/,r=>{missing++;return r.fulfill({status:404,body:''});});
      await page.route(/\.ntc/,r=>{const n=(drops.get(r.request().url())||0)+1;drops.set(r.request().url(),n);return n===1?r.abort('connectionreset'):r.continue();});
    });
    assert.equal(missing,3,'A missing picture is tried three times');
    const first=await stream(a.page,'s.stats.decoded>4');
    assert(first.ok,'A dropped scan never came back: '+JSON.stringify(first));
    assert([...drops.values()].some(n=>n>1),'The scan was not asked for twice');
    assert.equal(first.gl,0);assert.deepEqual(a.errors,[]);await a.page.close();
    const b=await open(browser,url,page=>page.addInitScript(()=>{
      const P=WebGL2RenderingContext.prototype,source=P.shaderSource;
      P.shaderSource=function(shader,text){source.call(this,shader,/uniform Decoder\{/.test(text)?text+'\nbroken':text);};
    }));
    const second=await stream(b.page,'s.decoderFailed');
    assert(second.ok&&second.side===0&&!second.busy&&second.decoded===0,'A failed decoder must rest: '+JSON.stringify(second));
    const drawn=await b.page.evaluate(()=>{
      const w=testWorld,gl=w.renderer.getContext();w.setGraphics('ultra');const c=document.createElement('canvas');c.width=80;c.height=45;
      w.cameraReady=false;document.querySelector('#car-back').click();
      for(let i=0;i<3;i++)w.film.render(w,w.camera,1/60,0,i===0,false);
      const x=c.getContext('2d');x.drawImage(w.renderer.domElement,0,0,80,45);const d=x.getImageData(0,0,80,45).data,seen=new Set();
      for(let i=0;i<d.length;i+=4)seen.add(d[i]>>3);return {tones:seen.size,side:w.surfaces.side,gl:gl.getError()};
    });
    assert(drawn.tones>8&&drawn.side===0&&drawn.gl===0,'The fallback picture is wrong: '+JSON.stringify(drawn));
    assert.deepEqual(b.errors,[]);
    console.log(JSON.stringify({first,second,drawn}));console.log('Missing picture, dropped scan and failed decoder passed.');
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
