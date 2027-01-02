// Scanned ground at 4K and 8K without 4K and 8K textures in memory.
//
//   .ntc file ──► 4-bit latents (RAM) ──► neural decoder (GPU) ──► page atlas ──► one sample per pixel
//                                              ▲                                     │
//                                   page requests ◄── visibility feedback pass ◄──────┘
//
// Every ground pixel picks ONE material layer, ONE anti-tiling offset and ONE mip
// at random, in proportion to their blend weights. The temporal resolve averages
// those choices, so blending six scans costs the same as reading one.
(() => {
  'use strict';
  const T=THREE;
  const layers=['asphalt','gravel','forest','masonry','rock','grass','concrete'];
  const PAGE=128,BORDER=4,SLOT=PAGE+2*BORDER,MIPS=4,VIRTUAL=8192,TAIL=512;
  const column=[0,64,96,112];        // where each mip's page grid starts in the table
  const art=name=>window.TougeSurfaceURLs?.[name]||'assets/surfaces/'+name;

  // ---------------------------------------------------------------- shaders
  // Integer hashes: identical on every GPU, no sine, no lookup texture.
  const procedural=`
    uvec2 scramble(ivec2 cell){
      uvec2 v=uvec2(cell)*1664525u+1013904223u;
      v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;
      v.x+=v.y*1664525u;v.y+=v.x*1664525u;return v^(v>>16u);
    }
    vec2 hash2(ivec2 cell){return vec2(scramble(cell))*(1./4294967296.);}
    float hash1(ivec2 cell){return float(scramble(cell).x)*(1./4294967296.);}
    // Value noise with its exact gradient: returns (value, d/dx, d/dy).
    vec3 noiseD(vec2 p){
      ivec2 i=ivec2(floor(p));vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
      float a=hash1(i),b=hash1(i+ivec2(1,0)),c=hash1(i+ivec2(0,1)),d=hash1(i+ivec2(1,1));
      float k=a-b-c+d;
      return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y,du*vec2(b-a+k*u.y,c-a+k*u.x));
    }
    // An octave fades to its mean before it reaches the pixel grid, so the
    // pattern has unlimited resolution up close and never aliases far away.
    float octave(float frequency,float footprint){return 1.-smoothstep(.22,.55,frequency*footprint);}
    // Crushed stone set in binder: nearest-feature distance with an analytic gradient.
    vec4 aggregate(vec2 p){
      ivec2 cell=ivec2(floor(p));vec2 f=fract(p),near=vec2(0.);float best=8.;ivec2 id=cell;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 d=vec2(x,y)+hash2(cell+ivec2(x,y))*.86+.07-f;float q=dot(d,d);
        if(q<best){best=q;near=d;id=cell+ivec2(x,y);}
      }
      float r=sqrt(best);
      return vec4(r,near/max(r,.001),hash1(id+91));
    }`;

  const library=`
    precision highp usampler2D;precision highp sampler2DArray;
    uniform usampler2D pageTable;
    uniform sampler2D pageColor,pageDetail;
    uniform sampler2DArray tailColor,tailDetail,reliefMap;
    uniform vec4 surfAtlas;   // texels per side, anisotropy, lod bias, derivative scale
    uniform vec4 surfMarch;   // relief steps, shadow steps, procedural detail, close-range detail
    uniform float surfPhase;
    ${procedural}
    int sLayer;               // chosen scan
    vec2 sUV,sDx,sDy;         // its coordinates and screen derivatives, in tiles
    float sTile,sDepth,sMetre;// metres per tile, relief depth in metres, metres per pixel
    float sHeight,sRelief,sCavity;mat3 sFrame;
    // One independent choice per k. The mirrored and swapped lattices do not
    // correlate across the screen, nor do multiples of the phase over time.
    float sNoise(float k){
      int i=int(k)-1;vec2 p=(i&1)==1?gl_FragCoord.yx:gl_FragCoord.xy;if((i&2)==2)p.x=-p.x;
      return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))+surfPhase*k+k*.38196601);
    }
    // Where two materials meet they interlock in patches the size of a leaf or
    // a clod. Patches too small to see fall back to a per-pixel choice.
    float meet(vec2 p,float metre,float k){
      float noise=sNoise(k),near=octave(5.,metre);
      if(near<=0.)return noise;
      float fine=octave(23.,metre)*.26;
      float patchy=.36*noiseD(p*1.3+k*7.).x+.38*noiseD(p*7.3-k*3.).x+fine*noiseD(p*23.+k).x+(.26-fine)*.5;
      return mix(noise,clamp(smoothstep(.2,.8,patchy)+(noise-.5)*.34,0.,.9999),near);
    }
    struct Scan{vec3 albedo;float height;vec2 slope;float rough;float ao;};
    // Triangular lattice of random offsets (Heitz and Neyret, 2018; Mikkelsen, 2022).
    // One of the three overlapping patches is drawn per pixel instead of blending all.
    vec2 breakTiling(vec2 uv,float density,float pick){
      vec2 st=mat2(1.,0.,-.57735027,1.15470054)*uv*density,f=fract(st);ivec2 i=ivec2(floor(st));
      bool upper=f.x+f.y>1.;
      vec3 w=upper?vec3(f.x+f.y-1.,1.-f.y,1.-f.x):vec3(1.-f.x-f.y,f.x,f.y);
      w*=w;w*=w*w;pick*=w.x+w.y+w.z;
      ivec2 v=pick<w.x?(upper?ivec2(1,1):ivec2(0)):pick<w.x+w.y?ivec2(1,0):ivec2(0,1);
      return hash2(i+v);
    }
    float scanLod(){
      float a=dot(sDx,sDx),b=dot(sDy,sDy);
      float minor=max(min(a,b),max(a,b)/(surfAtlas.y*surfAtlas.y));
      return .5*log2(max(minor,1.e-14))+13.+surfAtlas.z;
    }
    vec2 wrapTile(vec2 uv){return uv-floor(uv);}
    // Seen at a grazing angle one pixel covers a long strip of the scan. A page
    // border only holds the middle of it; visit the rest at random.
    vec2 alongStrip(vec2 uv,int mip){
      vec2 major=(dot(sDx,sDx)>dot(sDy,sDy)?sDx:sDy)*exp2(surfAtlas.z);
      return uv+major*max(0.,1.-5./max(length(major)*float(8192>>mip),1.e-6))*(sNoise(8.)-.5);
    }
    Scan readScan(vec2 uv,float pick){
      vec4 color,detail;float lod=scanLod()+pick-.5;bool paged=false;
      if(lod<3.5 && surfMarch.w>.5){
        int mip=clamp(int(floor(lod+.5)),0,3);
        vec2 tile=min(wrapTile(alongStrip(uv,mip)),.9999999);
        ivec2 page=ivec2(tile*float(64>>mip));
        int start=mip==0?0:mip==1?64:mip==2?96:112;
        uvec4 slot=texelFetch(pageTable,ivec2(start+page.x,sLayer*64+page.y),0);
        if(slot.b<4u){
          // The entry names the finest resident ancestor of the wanted page.
          float grid=float(64>>int(slot.b)),scale=grid*${PAGE}./surfAtlas.x;
          vec2 at=(vec2(slot.rg)*${SLOT}.+${BORDER}.+fract(tile*grid)*${PAGE}.)/surfAtlas.x;
          // Filter taps must stay on this page: 5 texels along either gradient
          // reach at most 3.5 + 0.5 from the centre, which is the border.
          float k=exp2(surfAtlas.z)*scale,room=5./surfAtlas.x;vec2 gx=sDx*k,gy=sDy*k;
          gx*=min(1.,room/max(length(gx),1.e-9));gy*=min(1.,room/max(length(gy),1.e-9));
          color=textureGrad(pageColor,at,gx,gy);
          detail=textureGrad(pageDetail,at,gx,gy);paged=true;
        }
      }
      if(!paged){
        float k=exp2(surfAtlas.z);
        color=textureGrad(tailColor,vec3(uv,sLayer),sDx*k,sDy*k);
        detail=textureGrad(tailDetail,vec3(uv,sLayer),sDx*k,sDy*k);
      }
      return Scan(color.rgb,color.a,detail.rg*2.-1.,detail.b,detail.a);
    }
    // Tangent frame from the chosen projection's own derivatives.
    void frameSurface(vec3 p,vec3 n){
      vec3 q0=dFdx(p),q1=dFdy(p),a=cross(q1,n),b=cross(n,q0);
      vec3 s=a*sDx.x+b*sDy.x,t=a*sDx.y+b*sDy.y;
      float d=max(dot(s,s),dot(t,t));d=d>0.?inversesqrt(d):0.;
      sFrame=mat3(s*d,t*d,n);
      sMetre=sqrt(max(min(dot(sDx,sDx),dot(sDy,sDy)),1.e-14))*sTile;
    }
    float heightAt(vec2 uv,float lod){return textureLod(reliefMap,vec3(uv,sLayer),lod).r;}
    // Parallax occlusion with a random start inside the first slab. Few steps
    // leave noise rather than contour lines, and the temporal resolve removes noise.
    vec2 traceRelief(vec2 uv,vec3 eye,float pick){
      sHeight=1.;
      sRelief=smoothstep(.9,2.6,sDepth/max(sMetre,1.e-6))*step(.5,surfMarch.x)*surfMarch.w;
      if(sRelief<=0.)return uv;
      vec3 v=vec3(dot(eye,sFrame[0]),dot(eye,sFrame[1]),max(.08,dot(eye,sFrame[2])));
      float steps=ceil(mix(surfMarch.x,max(3.,surfMarch.x*.4),v.z)*mix(.5,1.,sRelief));
      vec2 reach=v.xy/max(v.z,.22)*sDepth/sTile*sRelief;
      float lod=max(0.,log2(sMetre/sTile*1024.)+.35),dt=1./steps,t=pick*dt,before=0.,gap=1.,last=1.,h=1.;
      for(int i=0;i<17;i++){
        if(float(i)>steps)break;
        h=heightAt(uv-reach*t,lod);gap=1.-t-h;
        if(gap<=0.)break;
        before=t;last=gap;t=min(1.,t+dt);
      }
      t=mix(t,before,clamp(-gap/max(last-gap,1.e-4),0.,1.));
      sHeight=clamp(1.-t,0.,1.);
      return uv-reach*t;
    }
    // March the same height field towards a light. Stones shadow their neighbours.
    float reliefShadow(vec3 light){
      if(sRelief<=.01||surfMarch.y<.5)return 1.;
      vec3 l=vec3(dot(light,sFrame[0]),dot(light,sFrame[1]),dot(light,sFrame[2]));
      if(l.z<=.01)return 1.;
      float room=1.-sHeight;if(room<.02)return 1.;
      vec2 reach=l.xy/max(l.z,.12)*sDepth/sTile;
      float lod=max(0.,log2(sMetre/sTile*1024.)+.5),n=surfMarch.y,pick=sNoise(5.),shade=0.;
      for(int i=0;i<8;i++){
        if(float(i)>=n)break;
        float a=(float(i)+.25+.7*pick)/n,t=room*a*a;
        float over=heightAt(sUV+reach*t,lod)-(sHeight+t);
        shade=max(shade,clamp(over*9.,0.,1.)*(1.-.55*a));
      }
      return 1.-.88*shade*sRelief;
    }
    // Mineral grain below the scan's own resolution. Three octaves with exact
    // gradients, each present only while it is wider than a pixel.
    void addGrain(inout Scan scan,float strength){
      if(surfMarch.z*surfMarch.w<.5||sMetre>.0035)return;
      vec2 p=sUV*sTile;float tone=0.;vec2 slope=vec2(0.);
      vec3 a=noiseD(p*157.);float k=octave(157.,sMetre);tone+=k*(a.x-.5);slope+=k*a.yz*.16;
      a=noiseD(mat2(.8,-.6,.6,.8)*p*533.);k=octave(533.,sMetre);tone+=k*.8*(a.x-.5);slope+=k*a.yz*.14;
      a=noiseD(p.yx*1787.);k=octave(1787.,sMetre);tone+=k*.7*(a.x-.5);slope+=k*a.yz*.12;
      scan.albedo*=1.+tone*.34*strength;scan.slope-=slope*strength;scan.rough=clamp(scan.rough+tone*.16*strength,.06,1.);
    }
    // Relief below the texel grid: the occlusion cone also hides low lights.
    float microShadow(float nl){return clamp(nl+2.*sCavity*sCavity-1.,0.,1.);}
    vec3 bounceAO(float ao,vec3 albedo){
      vec3 a=2.0404*albedo-.3324,b=-4.7951*albedo+.6417,c=2.7552*albedo+.6903;
      return max(vec3(ao),((ao*a+b)*ao+c)*ao);
    }`;

  // Three's physically based BRDF stays as it is. Each light first passes
  // through the relief and micro-occlusion of the surface it strikes.
  const lightHook=`
    #include <lights_physical_pars_fragment>
    void RE_Direct_Scan(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,
      const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
      IncidentLight l=directLight;float nl=dot(geometryNormal,l.direction);
      if(nl<=0.||dot(l.color,vec3(1.))<=1.e-5)return;
      l.color*=microShadow(nl)*reliefShadow(l.direction);
      RE_Direct_Physical(l,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    }
    #undef RE_Direct
    #define RE_Direct RE_Direct_Scan
  `;
  const ambientHook=`
    #include <lights_fragment_end>
    {
      float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      reflectedLight.indirectDiffuse*=bounceAO(sCavity,diffuseColor.rgb);
      reflectedLight.indirectSpecular*=clamp(pow(nv+sCavity,exp2(-16.*roughnessFactor-1.))-1.+sCavity,0.,1.);
    }`;

  // Each kind of ground states where its scans lie. This text is compiled into
  // both the visible material and the feedback pass, so requests always match.
  const landVertex=`attribute float rim,grassCover;
    varying float passRim,passGrass;varying vec3 passLand,passSlope;`;
  const landPlace=`passLand=(modelMatrix*vec4(transformed,1.)).xyz;passRim=rim;passGrass=grassCover;passSlope=mat3(modelMatrix)*normal;`;
  const meadow=`
    // Broad colonies and broken edges, evaluated rather than stored.
    vec2 colonies(vec2 p){
      vec2 q=mat2(.8,-.6,.6,.8)*p;
      float broad=.62*noiseD(q*.052).x+.26*noiseD(q*.131+7.3).x+.12*noiseD(p*.31+2.1).x;
      float broken=.55*noiseD(p*.43+19.).x+.45*noiseD(q*1.07+3.7).x;
      return vec2(broad,broken);
    }
    float grassWeight(float habitat,vec2 c){return smoothstep(.19,.73,habitat+.72*(c.x-.5)+.38*(c.y-.5));}
    vec3 meadowTint(vec3 tint,float cover){return mix(tint,tint*.68+vec3(.33,.37,.32),cover);}`;
  const kinds={
    terrain:{
      vertex:landVertex,place:landPlace,
      varyings:'varying float passRim,passGrass;varying vec3 passLand,passSlope;',
      select:`${meadow}
        vec2 landColony;float landRock,landGrass;
        void selectSurface(){
          vec3 n=normalize(passSlope),dx=dFdx(passLand),dy=dFdy(passLand);
          landColony=colonies(passLand.xz);
          float steep=1.-abs(n.y);
          landGrass=grassWeight(passGrass,landColony)*(1.-smoothstep(.17,.52,steep));
          float strata=.51+.24*sin(passLand.y*.47+passLand.x*.069)+.18*sin(passLand.z*.14+sin(passLand.x*.073))+.22*(landColony.y-.5);
          landRock=smoothstep(.12,.31,steep)*smoothstep(.32,.68,strata)*.9;
          float metre=min(length(dx),length(dy))*surfAtlas.w,pick=meet(passLand.xz+passLand.y*.7,metre,1.);
          // Keep a blend only where it is visible as one; elsewhere commit to a layer.
          if(pick<smoothstep(.12,.88,landRock)){
            bool side=sNoise(2.)<smoothstep(.28,.72,abs(n.x)/(abs(n.x)+abs(n.z)+.0001));
            float s=side?-sign(n.x):sign(n.z);
            sLayer=4;sTile=2.7;sDepth=.11;
            sUV=(side?vec2(s*passLand.z,passLand.y):vec2(s*passLand.x,passLand.y))/sTile;
            sDx=(side?vec2(s*dx.z,dx.y):vec2(s*dx.x,dx.y))/sTile;sDy=(side?vec2(s*dy.z,dy.y):vec2(s*dy.x,dy.y))/sTile;
          }else{
            bool green=meet(passLand.xz,metre,3.)<smoothstep(.1,.9,landGrass);
            sLayer=green?5:2;sTile=green?2.:2.6;sDepth=green?.045:.05;
            sUV=passLand.xz/sTile;sDx=dx.xz/sTile;sDy=dy.xz/sTile;
          }
          sDx*=surfAtlas.w;sDy*=surfAtlas.w;
          sUV+=breakTiling(sUV,sLayer==4?.72:1.1,sNoise(4.));
        }`
    },
    shoulder:{
      vertex:`attribute vec3 forestTint;attribute float grassCover;varying vec3 vergeTint,vergeLand;varying vec2 vergeRoad;varying float vergeCover,vergeUp;`,
      place:`vergeLand=(modelMatrix*vec4(transformed,1.)).xyz;vergeRoad=uv;vergeTint=forestTint;vergeCover=grassCover;vergeUp=abs(normal.y);`,
      varyings:`varying vec3 vergeTint,vergeLand;varying vec2 vergeRoad;varying float vergeCover,vergeUp;`,
      select:`${meadow}
        vec2 landColony;float vergeLeaf,landGrass;
        void selectSurface(){
          landColony=colonies(vergeLand.xz);float edge=abs(vergeRoad.x)+(noiseD(vergeLand.xz*.37+5.).x-.5)*2.4;
          vergeLeaf=smoothstep(5.48,8.45,edge);
          landGrass=grassWeight(vergeCover,landColony)*smoothstep(5.12,7.45,edge)*(1.-smoothstep(.17,.52,1.-vergeUp));
          vec3 dx=dFdx(vergeLand),dy=dFdy(vergeLand);float metre=min(length(dx),length(dy))*surfAtlas.w;
          bool green=meet(vergeLand.xz,metre,1.)<smoothstep(.1,.9,landGrass),leaf=meet(vergeLand.zx,metre,2.)<smoothstep(.1,.9,vergeLeaf);
          vec2 p=green||leaf?vergeLand.xz:vergeRoad;vec2 rx=dFdx(vergeRoad),ry=dFdy(vergeRoad);
          sLayer=green?5:leaf?2:1;sTile=green?2.:leaf?2.6:2.5;sDepth=green?.045:leaf?.05:.022;
          sUV=p/sTile;sDx=(green||leaf?dx.xz:rx)/sTile*surfAtlas.w;sDy=(green||leaf?dy.xz:ry)/sTile*surfAtlas.w;
          sUV+=breakTiling(sUV,1.1,sNoise(4.));
        }`
    },
    road:{
      vertex:'varying vec2 roadMetres;varying vec3 roadWorld;',
      place:'roadMetres=uv;roadWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
      varyings:'varying vec2 roadMetres;varying vec3 roadWorld;',
      select:`
        void selectSurface(){
          sLayer=0;sTile=4.04;sDepth=.011;
          sUV=roadMetres/sTile;sDx=dFdx(sUV)*surfAtlas.w;sDy=dFdy(sUV)*surfAtlas.w;
          sUV+=breakTiling(sUV,.62,sNoise(4.));
        }`
    },
    masonry:{
      vertex:'varying vec2 wallUV;varying vec3 wallWorld;',
      place:'wallUV=uv;wallWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
      varyings:'varying vec2 wallUV;varying vec3 wallWorld;',
      select:`
        void selectSurface(){
          sLayer=3;sTile=3.6;sDepth=.085;sUV=wallUV;
          sDx=dFdx(wallUV)*surfAtlas.w;sDy=dFdy(wallUV)*surfAtlas.w;
        }`
    },
    // Poles, copings, kerbs, steps and garden boulders: UVs already run in metres.
    structure:{
      vertex:'uniform float uvMetres;varying vec2 castUV;varying vec3 castWorld,castUp;',
      place:'castUV=uv*uvMetres;castWorld=(modelMatrix*vec4(transformed,1.)).xyz;castUp=mat3(modelMatrix)*normal;',
      varyings:'varying vec2 castUV;varying vec3 castWorld,castUp;',
      select:`
        void selectSurface(){
          sLayer=6;sTile=2.71;sDepth=.008;sUV=castUV/sTile;
          sDx=dFdx(sUV)*surfAtlas.w;sDy=dFdy(sUV)*surfAtlas.w;
          sUV+=breakTiling(sUV,1.,sNoise(4.));
        }`
    },
    rock:{
      vertex:'varying vec2 rockUV;varying vec3 rockWorld,rockUp;',
      place:'rockUV=uv;rockWorld=(modelMatrix*vec4(transformed,1.)).xyz;rockUp=mat3(modelMatrix)*normal;',
      varyings:'varying vec2 rockUV;varying vec3 rockWorld,rockUp;',
      select:`
        void selectSurface(){
          sLayer=4;sTile=2.7;sDepth=.12;sUV=rockUV;
          sDx=dFdx(rockUV)*surfAtlas.w;sDy=dFdy(rockUV)*surfAtlas.w;
          sUV+=breakTiling(sUV,.72,sNoise(4.));
        }`
    }
  };
  const begin=`
    selectSurface();
    vec3 sNormal=normalize(vNormal)*(gl_FrontFacing?1.:-1.);
    frameSurface(-vViewPosition,sNormal);
    sUV=traceRelief(sUV,normalize(vViewPosition),sNoise(6.));
    Scan scan=readScan(sUV,sNoise(7.));
    addGrain(scan,sLayer==4||sLayer==0?1.:.7);
    // The scan's own average is already in its colour and in the scene's light.
    // Only what is deeper than average counts as a cavity.
    const float openness[7]=float[7](.965,.712,.477,.937,.915,.740,.970);
    sCavity=clamp(scan.ao/openness[sLayer]*.94+.06,0.,1.);`;

  function material(surfaces,kind,{pars='',color,roughness='scan.rough',normal='',relief='1.',after={},uniforms={},name,key='',...extra}){
    const k=kinds[kind],m=new T.MeshStandardMaterial({name:name||'Scanned '+kind,roughness:1,metalness:0,...extra});
    m.userData.surface=kind;
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,surfaces.uniforms,uniforms);
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+k.vertex)
        .replace('#include <begin_vertex>','#include <begin_vertex>\n'+k.place);
      let f=shader.fragmentShader.replace('#include <common>','#include <common>\n'+library+k.varyings+k.select+pars)
        .replace('#include <map_fragment>',begin+color)
        .replace('#include <color_fragment>','')
        .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(${roughness},.05,1.);`)
        .replace('#include <normal_fragment_maps>',`{
          vec2 slope=scan.slope*(${relief});
          normal=normalize(sFrame*vec3(slope,sqrt(max(.02,1.-dot(slope,slope)))));
          ${normal}
        }`)
        .replace('#include <lights_physical_pars_fragment>',lightHook)
        .replace('#include <lights_fragment_end>',ambientHook);
      for(const [from,to] of Object.entries(after))f=f.replace(from,to);
      shader.fragmentShader=f;
    };
    m.customProgramCacheKey=()=>'scan '+kind+' '+key;
    return m;
  }

  // ---------------------------------------------------------------- neural decoder
  const decoderVertex=`#version 300 es
    void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}`;
  const decoderFragment=(inputs,hidden)=>`#version 300 es
    precision highp float;precision highp int;precision highp sampler2D;
    uniform sampler2D fineA,fineB,coarseA,coarseB;
    uniform ivec2 origin,page;  // slot corner in the atlas; first texel of the bordered page
    uniform vec4 window;        // latent window origin (fine xy, coarse xy)
    uniform float fineScale;uniform vec4 level;
    // Row-major 4x4 blocks: weight block (row r, column c) of each layer, then its biases.
    layout(std140) uniform Decoder{mat4 w0[${inputs*hidden}];mat4 w1[${hidden*hidden}];mat4 w2[${2*hidden}];vec4 b0[${hidden}];vec4 b1[${hidden}];vec4 b2[2];};
    layout(location=0) out vec4 color;layout(location=1) out vec4 detail;
    vec4 act(vec4 x){return x*clamp(x*.25+.5,0.,1.);}
    vec3 linear(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
    void main(){
      vec2 at=(vec2(page+ivec2(gl_FragCoord.xy)-origin)+.5)*fineScale-.5;
      vec2 cell=floor(at),f=at-cell;ivec2 i=ivec2(cell-window.xy);
      vec2 low=(at+.5)*.5-.5,lc=floor(low),g=low-lc;ivec2 j=ivec2(lc-window.zw);
      vec4 x[${inputs}];
      for(int k=0;k<4;k++){ivec2 p=i+ivec2(k&1,k>>1);x[2*k]=texelFetch(fineA,p,0);x[2*k+1]=texelFetch(fineB,p,0);}
      vec4 q=vec4((1.-g.x)*(1.-g.y),g.x*(1.-g.y),(1.-g.x)*g.y,g.x*g.y);
      x[8]=vec4(0.);x[9]=vec4(0.);
      for(int k=0;k<4;k++){ivec2 p=j+ivec2(k&1,k>>1);x[8]+=q[k]*texelFetch(coarseA,p,0);x[9]+=q[k]*texelFetch(coarseB,p,0);}
      x[10]=vec4(f,sin(6.2831853*f)*.5);x[11]=level;
      vec4 h[${hidden}],e[${hidden}];
      for(int r=0;r<${hidden};r++){vec4 s=b0[r];for(int c=0;c<${inputs};c++)s+=w0[r*${inputs}+c]*x[c];h[r]=act(s);}
      for(int r=0;r<${hidden};r++){vec4 s=b1[r];for(int c=0;c<${hidden};c++)s+=w1[r*${hidden}+c]*h[c];e[r]=act(s);}
      vec4 o0=b2[0],o1=b2[1];
      for(int c=0;c<${hidden};c++){o0+=w2[c]*e[c];o1+=w2[${hidden}+c]*e[c];}
      o0=clamp(o0,0.,1.);o1=clamp(o1,0.,1.);
      color=vec4(linear(o0.rgb),o1.a);detail=vec4(o0.a,o1.rgb);
    }`;

  function halfFloat(h){
    const s=h&0x8000?-1:1,e=(h>>10)&31,f=h&1023;
    return e===0?s*f*2**-24:e===31?NaN:s*(1+f/1024)*2**(e-15);
  }
  async function readNeural(name){
    const response=await fetch(art(name));
    if(!response.ok)throw Object.assign(Error('Could not load '+name),{permanent:response.status>=400&&response.status<500});
    const file=await response.arrayBuffer(),view=new DataView(file);
    if(view.getUint32(0,false)!==0x4e544331)throw Object.assign(Error(name+' is not a neural texture'),{permanent:true});
    const headerBytes=view.getUint32(4,true),header=JSON.parse(new TextDecoder().decode(new Uint8Array(file,8,headerBytes)));
    const sizes=[[header.inputs,header.hidden],[header.hidden,header.hidden],[header.hidden,8]];
    let at=8+headerBytes;const blocks=[],biases=[];
    for(const [cols,rows] of sizes){
      // Rearrange into column-major 4x4 blocks once; the shader multiplies blocks.
      const w=(r,c)=>halfFloat(view.getUint16(at+2*(r*cols+c),true));
      for(let r=0;r<rows;r+=4)for(let c=0;c<cols;c+=4)for(let j=0;j<4;j++)for(let i=0;i<4;i++)blocks.push(w(r+i,c+j));
      at+=2*rows*cols;for(let r=0;r<rows;r++)biases.push(halfFloat(view.getUint16(at+2*r,true)));
      at+=2*rows;
    }
    const stream=new Blob([new Uint8Array(file,at)]).stream().pipeThrough(new DecompressionStream('gzip'));
    const texels=new Uint16Array(await new Response(stream).arrayBuffer()),fine=header.fine[0]**2,coarse=header.coarse[0]**2;
    if(texels.length!==2*(fine+coarse))throw Error(name+' is truncated');
    return {header,weights:new Float32Array([...blocks,...biases]),
      fine:[texels.subarray(0,fine),texels.subarray(fine,2*fine)],
      coarse:[texels.subarray(2*fine,2*fine+coarse),texels.subarray(2*fine+coarse)]};
  }

  class Surfaces {
    constructor(renderer,profile,names=layers){
      this.renderer=renderer;this.gl=renderer.getContext();this.names=names;this.disposed=false;
      this.wanted=new Map();this.arrived=0;this.frugal=!!navigator.connection?.saveData;
      this.stats={resident:0,decoded:0,evicted:0,requests:0,feedbackPasses:0,readbackFrames:0,bytes:0,decodeMs:0,missing:0};
      this.neural=new Map();this.failed=new Map();this.decoderFailed=false;this.frame=0;this.pending=[];this.inFlight=[];this.pressure=0;this.calm=0;
      this.objects=[];this.seenObjects=new Map();
      const placeholder=kind=>{const t=new T[kind]();t.version=0;return t;};
      const v=value=>({value});
      this.uniforms={pageTable:v(placeholder('Texture')),pageColor:v(placeholder('Texture')),pageDetail:v(placeholder('Texture')),
        tailColor:v(placeholder('DataArrayTexture')),tailDetail:v(placeholder('DataArrayTexture')),reliefMap:v(placeholder('DataArrayTexture')),
        surfAtlas:v(new T.Vector4(SLOT,8,0,1)),surfMarch:v(new T.Vector4()),surfPhase:TougeFilm.noisePhase};
      for(const[name,u]of Object.entries(this.uniforms))if(u.value.isTexture)u.value.name='Surface '+name;
      this.table=new Uint8Array(128*64*layers.length*4);
      for(let i=0;i<this.table.length;i+=4)this.table[i+2]=255;
      this.owner=layers.map(()=>new Map());
      this.allocateFixed();this.configure(profile);
      this.ready=this.loadTails();
    }
    // GL objects live outside Three so that single pages, layers and table
    // regions can be updated. Three only needs to know what to bind.
    adopt(uniform,texture){
      const p=this.renderer.properties.get(uniform.value);
      if(p.__webglTexture&&p.__webglTexture!==texture)this.gl.deleteTexture(p.__webglTexture);
      p.__webglTexture=texture;p.__webglInit=true;uniform.value.version=0;
    }
    texture(target,min,mag,wrap,anisotropy=1){
      const gl=this.gl,t=gl.createTexture();gl.bindTexture(target,t);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,mag);
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(target,gl.TEXTURE_WRAP_T,wrap);
      const e=anisotropy>1&&gl.getExtension('EXT_texture_filter_anisotropic');
      if(e)gl.texParameterf(target,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(anisotropy,gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    }
    cleanUnpack(){
      const gl=this.gl;
      gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);
    }
    allocateFixed(){
      const gl=this.gl,u=this.uniforms,A=gl.TEXTURE_2D_ARRAY,n=layers.length;this.cleanUnpack();
      const levels=Math.log2(TAIL)+1;
      this.adopt(u.tailColor,this.texture(A,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT,8));gl.texStorage3D(A,levels,gl.SRGB8_ALPHA8,TAIL,TAIL,n);
      this.adopt(u.tailDetail,this.texture(A,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT,8));gl.texStorage3D(A,levels,gl.RGBA8,TAIL,TAIL,n);
      this.adopt(u.reliefMap,this.texture(A,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT));gl.texStorage3D(A,levels+1,gl.R8,2*TAIL,2*TAIL,n);
      this.adopt(u.pageTable,this.texture(gl.TEXTURE_2D,gl.NEAREST,gl.NEAREST,gl.CLAMP_TO_EDGE));
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8UI,128,64*n);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,128,64*n,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,this.table);
      this.renderer.resetState();
    }
    configure(profile){
      this.profile=profile;this.failed.clear();const gl=this.gl,u=this.uniforms,side=this.decoderFailed?0:profile.atlas;
      u.surfMarch.value.set(profile.reliefSteps,profile.shadowSteps,profile.procedural,side?1:0);
      u.surfAtlas.value.y=Math.max(1,profile.anisotropy);this.baseBias=profile.lodBias;this.pressure=0;this.aim();
      if(this.side===side)return;
      this.side=side;this.slots=[];this.pages=new Map();this.owner.forEach(m=>m.clear());
      for(let i=0;i<this.table.length;i+=4)this.table[i+2]=255;
      this.dirty=new Set(layers.keys());this.cleanUnpack();
      const size=Math.max(1,side)*SLOT;
      for(const[uniform,format]of[[u.pageColor,gl.SRGB8_ALPHA8],[u.pageDetail,gl.RGBA8]]){
        this.adopt(uniform,this.texture(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE,Math.min(8,profile.anisotropy)));
        gl.texStorage2D(gl.TEXTURE_2D,1,format,size,size);
      }
      u.surfAtlas.value.x=size;
      if(!this.atlas)this.atlas=gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.atlas);
      const tex=uniform=>this.renderer.properties.get(uniform.value).__webglTexture;
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex(u.pageColor),0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,tex(u.pageDetail),0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      for(let y=side-1;y>=0;y--)for(let x=side-1;x>=0;x--)this.slots.push({x,y,key:-1,used:-1});
      this.free=this.slots.slice();this.renderer.resetState();
    }
    async loadTails(){
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
      const read=async name=>{
        for(let tries=1;;tries++)try{
          const img=new Image();img.crossOrigin='anonymous';img.src=art(name);await img.decode();return img;
        }catch{
          if(tries===3||this.disposed){console.warn('Could not load '+name);return null;}
          await new Promise(go=>setTimeout(go,400*tries));
        }
      };
      // A missing picture becomes flat, rough and grey: the pass stays playable.
      const pixels=(img,size,plain)=>{canvas.width=canvas.height=size;ctx.fillStyle=plain;ctx.fillRect(0,0,size,size);if(img)ctx.drawImage(img,0,0,size,size);return ctx.getImageData(0,0,size,size).data;};
      await Promise.all(this.names.map(async name=>{
        const layer=layers.indexOf(name),[albedo,surface,relief]=await Promise.all(['albedo','surface','relief'].map(k=>read(name+'-'+k+'.webp')));
        if(this.disposed)return;
        const flat='rgb(255,240,0)',a=pixels(albedo,TAIL,'rgb(110,105,95)'),s=pixels(surface,TAIL,'rgb(128,128,220)'),low=pixels(relief,TAIL,flat),r=pixels(relief,2*TAIL,flat),n=2*TAIL;
        const color=new Uint8Array(a.length),detail=new Uint8Array(a.length),height=new Uint8Array(n*n);
        // WebP rows run downwards; the atlas and the page table count v upwards.
        for(let y=0;y<TAIL;y++)for(let x=0;x<TAIL;x++){
          const i=4*((TAIL-1-y)*TAIL+x),o=4*(y*TAIL+x);
          color[o]=a[i];color[o+1]=a[i+1];color[o+2]=a[i+2];color[o+3]=low[i];
          detail[o]=s[i];detail[o+1]=s[i+1];detail[o+2]=s[i+2];detail[o+3]=low[i+1];
        }
        for(let y=0;y<n;y++)for(let x=0;x<n;x++)height[y*n+x]=r[4*((n-1-y)*n+x)];
        const gl=this.gl,A=gl.TEXTURE_2D_ARRAY,bind=u=>gl.bindTexture(A,this.renderer.properties.get(u.value).__webglTexture);
        this.cleanUnpack();
        bind(this.uniforms.tailColor);gl.texSubImage3D(A,0,0,0,layer,TAIL,TAIL,1,gl.RGBA,gl.UNSIGNED_BYTE,color);
        bind(this.uniforms.tailDetail);gl.texSubImage3D(A,0,0,0,layer,TAIL,TAIL,1,gl.RGBA,gl.UNSIGNED_BYTE,detail);
        bind(this.uniforms.reliefMap);gl.texSubImage3D(A,0,0,0,layer,n,n,1,gl.RED,gl.UNSIGNED_BYTE,height);
        this.renderer.resetState();
      }));
      if(this.disposed)return;
      const gl=this.gl,A=gl.TEXTURE_2D_ARRAY;
      for(const u of ['tailColor','tailDetail','reliefMap']){gl.bindTexture(A,this.renderer.properties.get(this.uniforms[u].value).__webglTexture);gl.generateMipmap(A);}
      this.renderer.resetState();this.tailsLoaded=true;
    }
    // Latents arrive one material at a time after the pass is playable. Until
    // then, and if a download fails, the resident tail images are sampled.
    // A dropped connection is tried again after a pause; a missing file is not.
    blocked(name){const f=this.failed.get(name);return !!f&&performance.now()<f.until;}
    streamNeural(){
      if(this.streaming)return;
      // A scan is downloaded the first time the camera gets close enough to a
      // surface to need it, busiest first. Many runs never fetch them all.
      this.streaming=(async()=>{
        while(this.wanted.size&&!this.disposed&&this.side){
          const [name]=[...this.wanted].sort((a,b)=>b[1]-a[1])[0];this.wanted.delete(name);
          if(this.neural.has(name)||this.blocked(name))continue;
          try{
            const data=await readNeural(name+'.ntc');if(this.disposed)return;
            this.neural.set(name,data);this.failed.delete(name);this.stats.bytes+=data.header.bytes;
          }catch(error){
            const tries=(this.failed.get(name)?.tries||0)+1;console.warn(error.message);
            this.failed.set(name,{tries,until:error.permanent||tries>=4?Infinity:performance.now()+5000*3**(tries-1)});
          }
        }
      })().finally(()=>{this.streaming=null;this.arrived=this.stats.feedbackPasses;});
    }
    buildDecoder(header){
      const gl=this.gl,inputs=header.inputs/4,hidden=header.hidden/4,make=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return s;};
      const program=gl.createProgram();
      gl.attachShader(program,make(gl.VERTEX_SHADER,decoderVertex));gl.attachShader(program,make(gl.FRAGMENT_SHADER,decoderFragment(inputs,hidden)));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
        const shaders=gl.getAttachedShaders(program)||[],why='Neural decoder: '+gl.getProgramInfoLog(program)+shaders.map(s=>gl.getShaderInfoLog(s)).join('\n');
        gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));throw Error(why);
      }
      gl.uniformBlockBinding(program,gl.getUniformBlockIndex(program,'Decoder'),7);
      gl.useProgram(program);['fineA','fineB','coarseA','coarseB'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(program,n),i));
      const at={};for(const n of ['origin','page','window','fineScale','level'])at[n]=gl.getUniformLocation(program,n);
      this.cleanUnpack();
      const stage=size=>{const t=this.texture(gl.TEXTURE_2D,gl.NEAREST,gl.NEAREST,gl.CLAMP_TO_EDGE);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA4,size,size);return t;};
      this.decoder={program,at,vao:gl.createVertexArray(),stages:[stage(276),stage(276),stage(140),stage(140)],window:new Uint16Array(276*276),ubo:new Map()};
    }
    // Decode one page. Only the latent window under that page visits the GPU,
    // so sixteen-fold compressed materials cost no video memory of their own.
    decode(layer,mip,px,py,slot){
      const gl=this.gl,data=this.neural.get(layers[layer]);
      if(!this.decoder)this.buildDecoder(data.header);
      const d=this.decoder,h=data.header,scale=h.fine[0]/(VIRTUAL>>mip),x0=px*PAGE-BORDER,y0=py*PAGE-BORDER;
      const first=v=>Math.floor((v+.5)*scale-.5),low=v=>Math.floor(((v+.5)*scale)*.5-.5);
      const fx=first(x0),fy=first(y0),fn=first(x0+SLOT-1)-fx+2,cx=low(x0),cy=low(y0),cn=low(x0+SLOT-1)-cx+2;
      const upload=(unit,grid,size,ox,oy,n)=>{
        const mask=size-1,out=d.window;
        for(let y=0;y<n;y++){const row=((oy+y)&mask)*size;for(let x=0;x<n;x++)out[y*n+x]=grid[row+((ox+x)&mask)];}
        gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,d.stages[unit]);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,n,n,gl.RGBA,gl.UNSIGNED_SHORT_4_4_4_4,out.subarray(0,n*n));
      };
      for(let k=0;k<2;k++){upload(k,data.fine[k],h.fine[0],fx,fy,fn);upload(2+k,data.coarse[k],h.coarse[0],cx,cy,cn);}
      if(!d.ubo.has(layer)){
        const b=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,b);gl.bufferData(gl.UNIFORM_BUFFER,data.weights,gl.STATIC_DRAW);d.ubo.set(layer,b);
      }
      gl.bindBufferBase(gl.UNIFORM_BUFFER,7,d.ubo.get(layer));
      gl.viewport(slot.x*SLOT,slot.y*SLOT,SLOT,SLOT);
      gl.uniform2i(d.at.origin,slot.x*SLOT,slot.y*SLOT);gl.uniform2i(d.at.page,x0,y0);
      gl.uniform4f(d.at.window,fx,fy,cx,cy);gl.uniform1f(d.at.fineScale,scale);
      const level=[0,0,0,0];level[mip-h.finest]=1;gl.uniform4fv(d.at.level,level);
      gl.drawArrays(gl.TRIANGLES,0,3);this.stats.decoded++;
    }
    key(layer,mip,x,y){return layer<<15|mip<<12|y<<6|x;}
    // A page that is not resident inherits its parent's entry, down to the finest mip.
    relink(layer,mip,x,y,inherited){
      const slot=this.owner[layer].get(this.key(layer,mip,x,y)),entry=slot?[slot.x,slot.y,mip]:inherited;
      const i=4*((layer*64+y)*128+column[mip]+x);
      this.table[i]=entry[0];this.table[i+1]=entry[1];this.table[i+2]=entry[2];
      if(mip>0)for(let k=0;k<4;k++)this.relink(layer,mip-1,2*x+(k&1),2*y+(k>>1),entry);
    }
    inherited(layer,mip,x,y){
      for(let m=mip+1;m<MIPS;m++){
        x>>=1;y>>=1;const slot=this.owner[layer].get(this.key(layer,m,x,y));if(slot)return [slot.x,slot.y,m];
      }
      return [0,0,255];
    }
    assign(key,slot){
      if(slot.key>=0){
        const k=slot.key,layer=k>>15,mip=k>>12&7,y=k>>6&63,x=k&63;
        this.owner[layer].delete(k);this.relink(layer,mip,x,y,this.inherited(layer,mip,x,y));this.dirty.add(layer);this.stats.evicted++;
      }
      const layer=key>>15,mip=key>>12&7,y=key>>6&63,x=key&63;
      slot.key=key;slot.used=this.frame;this.owner[layer].set(key,slot);
      this.relink(layer,mip,x,y,[slot.x,slot.y,mip]);this.dirty.add(layer);
    }
    // ---------------------------------------------------- visibility feedback
    // A tiny visibility buffer: every texel holds the scan, mip and page seen
    // there, plus the object that won the depth test.
    watch(root){
      this.feedback?.dispose();
      const scene=new T.Scene(),materials={},watched=[];
      // Three keeps one program per material, so batched and plain meshes get
      // a copy each instead of looking it up again at every switch.
      for(const [kind,k] of Object.entries(kinds))for(const batched of ['',' batched'])materials[kind+batched]=new T.ShaderMaterial({
        name:'Visibility feedback: '+kind,glslVersion:T.GLSL3,side:T.DoubleSide,uniforms:{...this.uniforms,surfAtlas:{value:new T.Vector4()},surfPhase:{value:0},objectId:{value:0},uvMetres:{value:1}},
        vertexShader:k.vertex+'void main(){vec3 transformed=position;'+k.place+'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`precision highp int;${library}${k.varyings}${k.select}
          uniform float objectId;layout(location=0) out highp uvec4 request;
          void main(){
            selectSurface();
            float lod=scanLod()+sNoise(7.)-.5;
            if(lod>=3.5){request=uvec4(0u,0u,0u,uint(objectId));return;}
            int mip=clamp(int(floor(lod+.5)),sLayer==0?0:1,3);
            ivec2 page=ivec2(min(wrapTile(alongStrip(sUV,mip)),.9999999)*float(64>>mip));
            request=uvec4(uint(128+sLayer*4+mip),uvec2(page),uint(objectId));
          }`
      });
      root.traverse(mesh=>{
        const kind=mesh.isMesh&&mesh.material.userData?.surface;if(!kind)return;
        const proxy=new T.Mesh(mesh.geometry,materials[kind+(mesh.sections?' batched':'')]);proxy.matrixAutoUpdate=false;proxy.matrixWorldAutoUpdate=false;
        proxy.matrixWorld=mesh.matrixWorld;watched.push({mesh,proxy});
        const id=1+(watched.length-1)%255,metres=mesh.material.userData.uvMetres||1;
        // A batch draws only the sections this camera can see.
        if(mesh.sections)Object.assign(proxy,{isBatchedMesh:true,boundingSphere:mesh.boundingSphere,_matricesTexture:mesh._matricesTexture,
          _multiDrawStarts:mesh._multiDrawStarts,_multiDrawCounts:mesh._multiDrawCounts});
        proxy.onBeforeRender=(r,s,c,g,m)=>{if(mesh.sections){mesh.select(c);proxy._multiDrawCount=mesh._multiDrawCount;}m.uniforms.objectId.value=id;m.uniforms.uvMetres.value=metres;m.uniformsNeedUpdate=true;};
        scene.add(proxy);
      });
      this.watched=watched;
      this.feedback={scene,materials,camera:new T.PerspectiveCamera(),target:null,dispose(){for(const m of Object.values(materials))m.dispose();this.target?.dispose();}};
    }
    requestPages(camera,width,height){
      const f=this.feedback,r=this.renderer,gl=this.gl,reduce=8,w=Math.ceil(width/reduce),h=Math.ceil(height/reduce);
      if(!f.target||f.target.width!==w||f.target.height!==h){
        f.target?.dispose();
        f.target=new T.WebGLRenderTarget(w,h,{format:T.RGBAIntegerFormat,type:T.UnsignedByteType,internalFormat:'RGBA8UI',minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,stencilBuffer:false});
      }
      const eye=f.camera;eye.copy(camera,false);eye.matrixAutoUpdate=false;eye.matrixWorldAutoUpdate=false;eye.matrixWorld.copy(camera.matrixWorld);eye.matrixWorldInverse.copy(camera.matrixWorldInverse);
      // Walk a different pixel of every 8 x 8 block each time.
      const n=this.stats.feedbackPasses++,jx=(n*.754877666)%1,jy=(n*.569840296)%1,e=eye.projectionMatrix.elements;
      e[8]+=(2*jx-1)/w;e[9]+=(2*jy-1)/h;
      const a=this.uniforms.surfAtlas.value;
      for(const m of Object.values(f.materials)){m.uniforms.surfAtlas.value.set(a.x,a.y,a.z,1/reduce);m.uniforms.surfPhase.value=(n*.61803399)%1;}
      for(const {mesh,proxy} of this.watched)proxy.visible=mesh.visible;
      const previous=r.getRenderTarget(),shadow=r.shadowMap.autoUpdate,color=new T.Color(),alpha=r.getClearAlpha();r.getClearColor(color);
      r.shadowMap.autoUpdate=false;r.setClearColor(0,0);
      try{
        r.setRenderTarget(f.target);r.clear();r.render(f.scene,eye);
        // A fresh buffer each time: browsers keep a shared-memory copy of a
        // read-back buffer only until it is written again.
        const buffer=gl.createBuffer(),bytes=w*h*4;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.bufferData(gl.PIXEL_PACK_BUFFER,bytes,gl.STREAM_READ);
        gl.readPixels(0,0,w,h,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
        this.inFlight.push({buffer,bytes,sync:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),frame:this.frame});gl.flush();
      }finally{r.setRenderTarget(previous);r.shadowMap.autoUpdate=shadow;r.setClearColor(color,alpha);}
    }
    collect(){
      const gl=this.gl,job=this.inFlight[0];if(!job)return;
      const state=gl.clientWaitSync(job.sync,0,0);
      if(state!==gl.ALREADY_SIGNALED&&state!==gl.CONDITION_SATISFIED)return;
      this.inFlight.shift();gl.deleteSync(job.sync);this.stats.readbackFrames=this.frame-job.frame;
      if(!this.seen||this.seen.length!==job.bytes)this.seen=new Uint8Array(job.bytes);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,job.buffer);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,this.seen);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
      gl.deleteBuffer(job.buffer);
      const counts=new Map(),seen=this.seen;let last=-1,tally=0;
      const add=()=>{if(last>=0)counts.set(last,(counts.get(last)||0)+tally);};
      const met=new Uint8Array(256);
      for(let i=0;i<seen.length;i+=4){
        const a=seen[i];met[seen[i+3]]=1;
        if(a<128)continue;
        const k=(a>>2&31)<<15|(a&3)<<12|seen[i+2]<<6|seen[i+1];
        if(k===last)tally++;else{add();last=k;tally=1;}
      }
      add();
      // An object that won this depth test is no candidate for occlusion.
      if(this.onSeen)this.watched.forEach(({mesh},i)=>{if(met[1+i%255]&&!mesh.sections)this.onSeen(mesh);});
      const missing=[],wants=new Map();let used=0;
      for(const [key,count] of counts){
        const layer=key>>15,slot=this.owner[layer].get(key);
        if(slot){slot.used=this.frame;used++;}
        else if(this.neural.has(layers[layer]))missing.push([key,count]);
        else if(!this.blocked(layers[layer]))wants.set(layers[layer],(wants.get(layers[layer])||0)+count);
      }
      if(!this.frugal)this.wanted=wants;
      if(this.wanted.size)this.streamNeural();
      // Coarse pages first: each one sharpens four times the area of the next.
      missing.sort((a,b)=>(b[0]>>12&7)-(a[0]>>12&7)||b[1]-a[1]);
      this.pending=missing;this.stats.requests=counts.size;this.stats.missing=missing.length;
      // If one view wants more pages than fit, ask for slightly coarser ones
      // rather than evicting pages that are still on screen.
      const wanted=used+missing.length,room=this.slots.length;
      this.pressure=wanted>room*.94?Math.min(2,this.pressure+.25):wanted<room*.6?Math.max(0,this.pressure-.125):this.pressure;
    }
    // Choose mips for the displayed picture: the resolve rebuilds its detail
    // from fewer scene pixels, so their own footprint would ask for too little.
    aim(){this.uniforms.surfAtlas.value.z=this.baseBias+this.pressure+TougeFilm.mipBias.value;}
    // Without a decoder the resident scans carry the whole picture.
    disablePages(){
      const gl=this.gl;this.decoderFailed=true;this.side=0;this.slots=[];this.pending.length=0;this.wanted.clear();this.stats.missing=0;
      for(const j of this.inFlight.splice(0)){gl.deleteSync(j.sync);gl.deleteBuffer(j.buffer);}
    }
    transcode(limit){
      if(!this.pending.length)return;
      if(!this.decoder)try{this.buildDecoder(this.neural.get(layers[this.pending[0][0]>>15]).header);}
      catch(error){this.renderer.resetState();this.pending.length=0;if(!this.gl.isContextLost()){console.warn(error.message);this.disablePages();}return;}
      const gl=this.gl,start=performance.now();let bound=false;
      this.slots.sort((a,b)=>a.used-b.used);let oldest=0;
      while(limit-->0&&this.pending.length){
        const [key]=this.pending.shift(),layer=key>>15;
        if(this.owner[layer].has(key))continue;
        const slot=this.slots[oldest++];
        if(!slot||slot.used>=this.frame-2&&slot.key>=0){this.pending.length=0;break;}
        if(!bound){
          bound=true;
          this.cleanUnpack();gl.bindFramebuffer(gl.FRAMEBUFFER,this.atlas);gl.useProgram(this.decoder.program);gl.bindVertexArray(this.decoder.vao);
          for(const cap of [gl.BLEND,gl.DEPTH_TEST,gl.CULL_FACE,gl.SCISSOR_TEST,gl.STENCIL_TEST,gl.SAMPLE_ALPHA_TO_COVERAGE])gl.disable(cap);
          gl.colorMask(true,true,true,true);
        }
        this.decode(layer,key>>12&7,key&63,key>>6&63,slot);this.assign(key,slot);
      }
      if(bound){
        gl.activeTexture(gl.TEXTURE0);this.flushTable();
        gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.renderer.resetState();
        this.stats.decodeMs=performance.now()-start;
      }
    }
    flushTable(){
      const gl=this.gl;if(!this.dirty.size)return;this.cleanUnpack();
      gl.bindTexture(gl.TEXTURE_2D,this.renderer.properties.get(this.uniforms.pageTable.value).__webglTexture);
      for(const layer of this.dirty)gl.texSubImage2D(gl.TEXTURE_2D,0,0,layer*64,128,64,gl.RGBA_INTEGER,gl.UNSIGNED_BYTE,this.table,layer*64*128*4);
      this.dirty.clear();
    }
    // Once per displayed frame, before the scene is drawn.
    update(camera,width,height){
      this.frame++;
      if(!this.side||!this.feedback||!this.tailsLoaded)return;
      const target=this.renderer.getRenderTarget();
      if(this.dirty.size){this.flushTable();this.renderer.resetState();}
      const decoded=this.stats.decoded;
      this.collect();this.aim();this.transcode(this.profile.pages);
      this.refreshed=this.stats.decoded!==decoded;
      this.renderer.setRenderTarget(target);
      if(this.inFlight.length<2&&this.frame%this.profile.feedback===0){
        camera.updateMatrixWorld();this.requestPages(camera,width,height);
      }
    }
    // Secondary views (wet-road mirror, mirrors, probes) skip relief and pages.
    simple(draw){
      const m=this.uniforms.surfMarch.value,w=m.w;m.w=0;try{return draw();}finally{m.w=w;}
    }
    // Work that a parked view should still wait for.
    get busy(){return !!this.side&&!!(this.pending.length||this.stats.missing);}
    settled(){
      return !this.side||(!this.streaming&&!this.wanted.size&&this.stats.feedbackPasses>Math.max(24,this.arrived+4)&&!this.stats.missing&&!this.pending.length);
    }
    report(){
      const atlas=this.side?(this.side*SLOT)**2*8:0,tail=layers.length*(TAIL*TAIL*8*4/3+4*TAIL*TAIL*4/3);
      let source=0,latents=0;const quality={};
      for(const [name,{header}] of this.neural){source+=header.rawBytes;latents+=header.gpuBytes;quality[name]={psnr:header.psnr,bitsPerTexel:header.bitsPerTexel,bytes:header.bytes};}
      return {...this.stats,tier:this.profile.name,slots:this.slots.length,resident:this.slots.filter(s=>s.key>=0).length,lodBias:this.uniforms.surfAtlas.value.z,
        atlasMiB:+(atlas/2**20).toFixed(1),tailMiB:+(tail/2**20).toFixed(1),latentRamMiB:+(latents/2**20).toFixed(1),uncompressedMiB:+(source/2**20).toFixed(1),quality};
    }
    dispose(){
      if(this.disposed)return;this.disposed=true;const gl=this.gl;
      for(const u of Object.values(this.uniforms))if(u.value.isTexture){const p=this.renderer.properties.get(u.value);if(p.__webglTexture)gl.deleteTexture(p.__webglTexture);this.renderer.properties.remove(u.value);}
      this.feedback?.dispose();gl.deleteFramebuffer(this.atlas);
      for(const j of this.inFlight){gl.deleteSync(j.sync);gl.deleteBuffer(j.buffer);}
      if(this.decoder){const d=this.decoder;gl.deleteProgram(d.program);gl.deleteVertexArray(d.vao);for(const t of d.stages)gl.deleteTexture(t);for(const b of d.ubo.values())gl.deleteBuffer(b);}
      this.neural.clear();
    }
  }
  Surfaces.material=material;Surfaces.begin=begin;Surfaces.layers=layers;Surfaces.readNeural=readNeural;
  window.TougeSurfaces=Surfaces;
})();
