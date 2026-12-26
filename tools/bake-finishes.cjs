'use strict';
// Tangent slopes (RG) and a relative roughness control (B) share one fetch.
// All source signals are deterministic. Run with Node and Sharp.
const path=require('node:path'),sharp=require('sharp');
const root=path.resolve(__dirname,'../dist/assets/art');
let state=862410;
const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)-.5;
const unit=x=>Math.min(1,Math.max(0,x));
const byte=n=>Math.round(255*unit(n));
function noise(n,w,h=w){
  const values=Float32Array.from({length:w*h},random);
  const get=(x,y)=>values[(x%w)+(y%h)*w];
  return (x,y)=>{
    const u=x*w/n,v=y*h/n,i=Math.floor(u),j=Math.floor(v);
    const a=u-i,b=v-j,l=a*a*(3-2*a),k=b*b*(3-2*b);
    return (1-k)*((1-l)*get(i,j)+l*get(i+1,j))+k*((1-l)*get(i,j+1)+l*get(i+1,j+1));
  };
}
async function pack(name,n,height,rough,gain){
  const output=Buffer.alloc(n*n*3),z=(x,y)=>height[((y+n)%n)*n+(x+n)%n];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=x+y*n;
    // Texture V increases towards the top of the source image.
    const dx=(z(x-1,y)-z(x+1,y))*gain,dy=(z(x,y+1)-z(x,y-1))*gain;
    const scale=.5/Math.sqrt(dx*dx+dy*dy+1);
    output[p*3]=byte(.5+dx*scale);
    output[p*3+1]=byte(.5+dy*scale);
    output[p*3+2]=byte(rough[p]);
  }
  const info=await sharp(output,{raw:{width:n,height:n,channels:3}}).webp({lossless:true,effort:5})
    .toFile(path.join(root,name+'-detail.webp'));
  console.log(name,n,info.size);
}
async function procedural(name,n,gain){
  const broad=noise(n,7),medium=noise(n,27),fine=noise(n,73),line=noise(n,7,100);
  const h=new Float32Array(n*n),r=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=x+y*n,a=broad(x,y),b=medium(x,y),f=fine(x,y),t=random();
    if(name==='lacquer'){
      // Resin levelling, slight orange peel and metallic basecoat flakes.
      h[p]=.45*a+.55*b+.25*f+.12*t;
      r[p]=.5+.10*a+.20*b+.25*f+.26*t;
    }else if(name==='cast'){
      h[p]=.12*a+.14*b+.18*f+.46*line(x,y)+.16*t;
      r[p]=.5+.15*b+.12*t+.16*f+.38*line(x,y);
    }else if(name==='weave'){
      const u=2*Math.PI*x/8,v=2*Math.PI*y/8;
      const crossing=Math.sin(u)*Math.sin(v);
      h[p]=.27*crossing+.12*Math.cos(2*u)+.12*Math.cos(2*v)+.12*t;
      r[p]=.52-.17*crossing+.2*f+.08*t;
    }else{
      h[p]=.22*a+.28*b+.29*f+.38*t-.055*(t<-.39);
      r[p]=.5+.19*a-.19*b+.36*f+.17*t;
    }
  }
  await pack(name,n,h,r,gain);
}
async function relief(name,n,gain){
  const image=await sharp(path.join(root,name+'.webp')).ensureAlpha()
    .resize(n,n,{fit:'fill'}).raw().toBuffer();
  const base=new Float32Array(n*n),h=new Float32Array(n*n),r=new Float32Array(n*n);
  for(let p=0;p<base.length;p++)base[p]=(.24*image[p*4]+.67*image[p*4+1]+.09*image[p*4+2])/255;
  const sample=(x,y)=>base[((y+n)%n)*n+(x+n)%n];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=x+y*n;
    const average=(sample(x-3,y)+sample(x+3,y)+sample(x,y-3)+sample(x,y+3))/4;
    const a=image[p*4+3]/255;
    // High-pass the pigment. Painted-in lighting should not turn into
    // large bumps, and shaded voids and leaf cutouts have no surface.
    const detail=(base[p]-average)*a;
    h[p]=detail+.025*a*random();
    r[p]=.5-detail*1.75+.06*a*random();
  }
  await pack(name,n,h,r,gain);
}
// Moulded optics redirect the scene reflection below a smooth cover.
// UVs follow each individual lens. Keep the profile symmetric so paired
// lamps catch the same highlights on straight approaches.
async function optics(name,n){
  const h=new Float32Array(n*n),r=new Float32Array(n*n),tau=2*Math.PI;
  const ridge=t=>1-(2*(t-Math.floor(t)) - 1)**2;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=x+n*y,u=(x+.5)/n-.5,v=(y+.5)/n-.5;
    if(name==='fresnel'){
      const a=Math.atan2(v,u),d=2*Math.hypot(u,v);
      const teeth=Math.cos(a*40)*unit((d-.30)*9);
      const ring=ridge(d*11.5);
      h[p]=(.56*ring+.17*teeth+.16*Math.cos(d*tau*4))*unit((1-d)*28);
      r[p]=.63-.28*ring-.12*teeth;
    }else{
      const edge=unit((.5-Math.max(Math.abs(u),Math.abs(v)))*30);
      const tier=Math.floor(Math.abs(v)*8);
      const flute=ridge(u*(tier<2?18:24)+.5);
      const face=ridge(v*8);
      h[p]=edge*(.70*flute+.40*ridge(8*u+.5)+.44*face+.20*ridge(v*21));
      r[p]=.75-.43*flute-.10*face;
    }
  }
  await pack(name,n,h,r,1.26);
}
(async()=>{
  await optics('fluted',144);
  await optics('fresnel',168);
  for(const item of [['lacquer',192,1.7],['cast',128,1.85],['weave',128,1],['compound',192,1.3]])await procedural(...item);
  for(const item of [['roadside-concrete',256,2.3],['roadside-zinc',192,1.95],['roadside-cedar',256,2.1],
    ['roadside-ceramic',192,1.85],['haruna-bark',256,2.55],['haruna-boughs',256,1.8],
    ['haruna-thickets',192,1.8],['haruna-understory',192,1.85],['haruna-grasses',192,1.85]])await relief(...item);
})().catch(e=>{console.error(e);process.exitCode=1;});
