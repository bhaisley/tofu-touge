// Run with Node, Playwright and optionally CHROME_BIN. All inputs are local.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');

async function checkSky({version,urls}){
  const T=THREE,canvas=document.createElement('canvas');
  const gl=canvas.getContext(version===2?'webgl2':'webgl');
  if(!gl)throw Error('WebGL '+version+' unavailable');
  const renderer=new T.WebGLRenderer({canvas,context:gl});
  window.TougeArtURLs=urls;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,2,.35,2350);
  const sky=TougeLighting.makeSky(scene,renderer,{mapId:'fuji',splits:[22],at:()=>new T.Vector3()});
  const u=sky.material.uniforms,results=[];
  function render(azimuth,elevation,fov,w,h){
    renderer.setSize(w,h,false);
    camera.rotation.set(T.MathUtils.degToRad(elevation),-T.MathUtils.degToRad(azimuth),0,'YXZ');
    camera.fov=fov;camera.aspect=w/h;camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    renderer.render(scene,camera);
    const bytes=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
    return bytes;
  }
  for(const night of [false,true]){
    sky.userData.setNight(night);await sky.userData.whenReady();
    if(!u.ready.value)throw Error('Could not load the Mikuni panorama');
    const original=u.panorama.value,{width,height}=original.image;
    // Recolour land alone, preserving both signed-distance fields and the
    // complete sky. Above every possible crest the result must be identical.
    const sheet=document.createElement('canvas');sheet.width=width;sheet.height=height;
    const ink=sheet.getContext('2d');ink.drawImage(original.image,0,0);
    ink.globalCompositeOperation='source-atop';ink.fillStyle='#ff00ff';
    ink.fillRect(0,height/4,width,3*height/4);
    const tinted=new T.CanvasTexture(sheet);
    tinted.colorSpace=original.colorSpace;tinted.wrapS=original.wrapS;
    let leaked=0,checked=0,fold=0,changed=0;
    for(const [azimuth,w,h,offset] of [[247,1280,720,0],[0,960,480,1],[71,320,180,-1]]){
      // Include the 23-degree sky arc, 27-degree fold, longitude wrap and
      // the far terrain wrap opposite Fuji. Exercise both parallax limits.
      camera.position.set(440*offset,68*offset,440*offset);
      const pitch=27,fov=58;
      u.panorama.value=original;const a=render(azimuth,pitch,fov,w,h);
      u.panorama.value=tinted;const b=render(azimuth,pitch,fov,w,h);
      const k=2*Math.tan(T.MathUtils.degToRad(fov/2))/h;
      const sin=Math.sin(T.MathUtils.degToRad(pitch)),cos=Math.cos(T.MathUtils.degToRad(pitch));
      for(let y=1;y<h-1;y++)for(let x=0;x<w;x++){
        const i=4*(y*w+x)+1,dx=(x+.5-w/2)*k,dy=(y+.5-h/2)*k;
        const el=T.MathUtils.radToDeg(Math.asin((sin+cos*dy)/Math.hypot(dx,dy,1)));
        const delta=Math.abs(a[i]-b[i]);
        if(el<17.5){if(delta>15)changed++;continue;}
        checked++;if(delta>1)leaked++;
        if(Math.abs(el-27)<.3)fold=Math.max(fold,Math.abs(a[i]-.5*(a[i-4*w]+a[i+4*w])));
      }
    }
    u.panorama.value=original;tinted.dispose();
    let pole=0;
    for(const el of [-90,90]){
      const pixels=render(0,el,6,129,129);
      for(let i=0;i<pixels.length;i++)pole=Math.max(pole,Math.abs(pixels[i]-pixels[i%4]));
    }
    // At this grazing angle the far half of Yamanaka covers many waves
    // per pixel. A base-level sample turns the water into isolated flashes.
    camera.position.set(0,0,0);u.lakeTime.value=12;
    const lake=render(293,-1,16,1200,480);
    let flashes=0;
    for(let y=190;y<220;y++)for(let x=20;x<490;x++){
      const i=4*(1200*y+x)+1;
      if(Math.abs(lake[i]-lake[i+4*1200])>34)flashes++;
    }
    results.push({version,night,leaked,checked,changed,fold,pole,flashes,error:gl.getError()});
  }
  sky.userData.release();renderer.dispose();renderer.forceContextLoss();
  return results;
}

async function main(){
  const files=['lake','afternoon-horizon','blue-hour-horizon','afternoon-radiance','blue-hour-radiance'];
  const dist=path.join(__dirname,'../dist');
  const urls={};
  for(const stem of files){
    const name='mikuni-'+stem+'.webp';
    urls[name]='data:image/webp;base64,'+fs.readFileSync(path.join(dist,'assets/art',name)).toString('base64');
  }
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const page=await browser.newPage({offline:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800));});
    for(const file of ['vendor/three.min.js','js/fuji.js','js/lighting.js'])await page.addScriptTag({path:path.join(dist,file)});
    for(const version of [2,1]){
      const results=await page.evaluate(checkSky,{version,urls});
      assert.deepEqual(errors,[]);
      for(const result of results){
        console.log(result);
        assert.equal(result.error,0);
        assert(result.checked>400000 && result.changed>1000,'Must see both sky and terrain');
        assert.equal(result.leaked,0,'Terrain leaked above the surveyed skyline');
        assert(result.fold<12,'Dark seam at the sky fold');
        assert(result.pole<=1,'The poles should converge to a single colour');
        assert(result.flashes<60,'Unfiltered ripples on the far side of Yamanaka');
      }
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
