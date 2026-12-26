'use strict';
// Build the small, radiometrically linear lighting data used in both HTML editions.
// Usage: node tools/bake-lighting.cjs DIRECTORY_WITH_POLY_HAVEN_1K_HDR_FILES
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const art = path.resolve(__dirname, '../dist/assets/art');
const source = process.argv[2];
const skies = [
  ['haruna-dawn', 'kloppenheim_06_puresky'],
  ['haruna-night', 'dikhololo_night'],
  ['mikuni-afternoon', 'kloofendal_48d_partly_cloudy_puresky'],
  ['mikuni-blue-hour', 'qwantani_dawn_puresky']
];

// Radiance RGBE, north pole first, one scanline per RLE packet.
function loadRadiance(file) {
  const buf=fs.readFileSync(file);
  const header=buf.subarray(0,4096).toString('latin1').match(/^#\?(?:RADIANCE|RGBE)[\s\S]*?\n-Y (\d+) \+X (\d+)\r?\n/);
  if (!header || !header[0].includes('FORMAT=32-bit_rle_rgbe')) throw Error('Expected -Y +X RGBE: '+file);
  const height=+header[1],width=+header[2],line=new Uint8Array(width*4),rgb=new Float32Array(width*height*3);
  let i=header[0].length;
  for(let y=0;y<height;y++){
    if(buf[i]!==2 || buf[i+1]!==2 || buf.readUInt16BE(i+2)!==width)throw Error('Invalid HDR scanline '+y);
    i+=4;
    for(let j=0;j<4*width;){
      const code=buf[i++],n=code>128?code-128:code;
      if(!n || n>width-j%width)throw Error('Invalid run at byte '+i);
      if(code>128)line.fill(buf[i++],j,j+n);
      else{line.set(buf.subarray(i,i+n),j);i+=n;}
      j+=n;
    }
    for(let x=0;x<width;x++){
      const e=line[3*width+x],unit=e===0?0:2**(e-136);
      for(let c=0;c<3;c++)rgb[3*(y*width+x)+c]=(line[c*width+x]+.5)*unit;
    }
  }
  return {rgb,width,height};
}

// Keep the visible mountain silhouette, terrain and lake in the game. The
// upper dome provides incident light above that horizon. Aim the bright cloud
// lobe along the game's directional key, but exclude the solar disc from IBL.
// The shadowed directional light carries that energy exactly once.
const calibration = {
  'haruna-dawn':       {key:[.76,.28,-.59], peak:[627,242], gains:[.98,.97,.91], exposure:.59, limit:14},
  'haruna-night':      {key:[-.55,.52,.76], peak:[349,253], gains:[.65,.84,1.24], exposure:.27, limit:1.8},
  'mikuni-afternoon':  {key:[-.823,.244,.513], peak:[609,119], gains:[1.03,.99,.95], exposure:1.02, limit:12},
  'mikuni-blue-hour':  {key:[.93,.28,.22], peak:[611,232], gains:[1.04,.94,1.02], exposure:.32, limit:10}
};
async function packSky(id, file) {
  const {rgb,width,height}=loadRadiance(file);
  if(width!==1024 || height!==512)throw Error('Expected a 1K lat-long map');
  const {key,peak,gains,exposure,limit}=calibration[id];
  const stride=width/2,rows=height/4,output=Buffer.alloc(stride*rows*3);
  const azimuth=Math.atan2(key[0],-key[2]),elevation=Math.asin(key[1]/Math.hypot(...key));
  const top=Math.PI/2,peakElevation=top-(peak[1]+.5)*Math.PI/height;
  let strongest=0;
  for(let j=0;j<rows;j++)for(let i=0;i<stride;i++){
    const delta=(i+.5)/stride*2*Math.PI-Math.PI-azimuth;
    const x=Math.floor(peak[0]+delta*width/(2*Math.PI)+width*2)%width;
    const e=(1-(j+.5)/rows)*top;
    // A smooth local warp preserves zenith and horizon. The star field is
    // directional fill only, the moon has its own disc in the sky shader.
    const scale=Math.max(Math.cos(delta),0)**3;
    const arc=e<elevation ? e/elevation : (top-e)/(top-elevation);
    const sourceE=e+(peakElevation-elevation)*scale*arc*(id==='haruna-night'?0:1);
    const y=Math.min(height/2-2,Math.max(0,Math.floor((top-sourceE)*height/Math.PI-.5)));
    for(let c=0;c<3;c++){
      let value=0;
      for(const offset of [0,1])for(const col of [x,(x+1)%width]){
        const k=((y+offset)*width+col)*3;
        const max=Math.max(rgb[k],rgb[k+1],rgb[k+2]);
        value+=.25*rgb[k+c]*Math.min(1,limit/Math.max(max,.001));
      }
      value*=exposure*gains[c];strongest=Math.max(strongest,value);
      // Log radiance, 14 stops per channel. Lossless bytes avoid YUV chroma
      // bleed around the source and don't need float-texture upload support.
      output[(j*stride+i)*3+c]=Math.max(0,Math.min(255,Math.round((Math.log2(value+1/1024)+10)*255/14)));
    }
  }
  const dest=path.join(art,id+'-radiance.webp');
  const {size}=await sharp(output,{raw:{width:stride,height:rows,channels:3}}).webp({lossless:true,effort:6}).toFile(dest);
  console.log(id, size+' bytes', 'peak '+strongest.toFixed(3));
}
async function main(){
  if(!source)throw Error('Pass the directory containing the 1K Radiance HDR files');
  for(const [id,name] of skies)await packSky(id,path.join(source,name+'_1k.hdr'));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
