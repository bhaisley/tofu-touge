// The game renders once to a scene-linear half-float target. The temporal
// resolve, contact field and optical passes never see the DOM or the HUD.
(() => {
  'use strict';
  const T=THREE;
  const vertexShader=`
    varying vec2 st;
    void main(){
      st=position.xy*.5+.5;
      gl_Position=vec4(position.xy,0.,1.);
    }`;
  const geometry=`
    varying vec2 st;
    uniform highp sampler2D zBuffer;
    uniform vec2 pixel;
    uniform vec4 lens;
    float linearZ(float z){return lens.w/(z+lens.z);}
    float zAt(vec2 uv){return linearZ(texture2D(zBuffer,uv).r);}
    vec3 eyeAt(vec2 uv,float z){return vec3((uv*2.-1.)*lens.xy,-1.)*z;}`;

  // Half-resolution solid-angle occlusion. Derive normals from the shallower
  // of the two depth gradients so rooflines don't acquire a dark fringe.
  // A short shadow ray restores detail below the sun map's normal bias.
  const contacts=geometry+`
    uniform vec3 toKey;
    uniform float phase, sunContact;
    vec3 tangentAt(vec3 p,vec2 uv,vec2 offset){
      vec3 a=eyeAt(uv+offset,zAt(uv+offset))-p;
      vec3 b=p-eyeAt(uv-offset,zAt(uv-offset));
      return abs(a.z)<abs(b.z)?a:b;
    }
    void main(){
      vec2 uv=(floor(st/pixel)+.5)*pixel;
      float z=zAt(uv);
      if(z>72.){gl_FragColor=vec4(1.,z,0.,1.);return;}
      vec3 p=eyeAt(uv,z);
      vec3 dx=tangentAt(p,uv,vec2(pixel.x,0.));
      vec3 dy=tangentAt(p,uv,vec2(0.,pixel.y));
      vec3 n=normalize(cross(dx,dy)+vec3(0.,0.,1.e-10));
      float metres=max(.00001,2.*z*lens.y*pixel.y);
      float r=clamp(.16+z*.035,.15,.65), radius=clamp(r/metres,3.,60.);
      float rand=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+phase);
      float theta=6.28318531*rand;
      vec2 dir=vec2(cos(theta),sin(theta));
      float sum=0.;
      for(int i=0;i<9;i++){
        float a=(float(i)+.6)/9.;
        vec2 pos=uv+floor(dir*(1.4+radius*a*a)+.5)*pixel;
        vec3 v=eyeAt(pos,zAt(pos))-p;
        float q=dot(v,v);
        sum+=max(0.,(dot(n,v)-.002)*inversesqrt(q+.000002)-.07)*max(0.,1.-q/(r*r));
        dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
      }
      float vis=1.-min(.48,sum*.155);
      float nl=dot(n,toKey);
      if(nl>.06 && z<32. && sunContact>0.){
        vec3 origin=p+n*max(.006,.72*metres);
        float hit=0.;
        for(int k=0;k<5;k++){
          float a=(float(k)+.35+rand*.6)/5.;
          vec3 point=origin+toKey*(.011+.32*a*a);
          vec2 pos=.5-.5*point.xy/(point.z*lens.xy);
          float h=-point.z-zAt(pos);
          float block=smoothstep(.002,.009,h)*(1.-smoothstep(.04,.16,h));
          hit=max(hit,block*(1.-.64*a));
        }
        vis*=1.-hit*sunContact*smoothstep(.06,.35,nl)*(1.-smoothstep(18.,32.,z));
      }
      gl_FragColor=vec4(mix(vis,1.,smoothstep(34.,72.,z)),z,0.,1.);
    }`;

  // Opaque moving surfaces store a negative part identifier in scene alpha.
  // Glass and smoke still composite normally. For each pixel we can therefore
  // reproject the actual body, each rotating wheel or the static scene without
  // a second geometry pass. All transforms here are UNJITTERED.
  const motion=geometry+`
    uniform highp sampler2D sceneImage;
    uniform mat4 lastWorld, lastBody, lastWheel[4];
    vec4 previousClip(vec2 uv,float depth,float tag){
      vec4 clip=vec4(uv*2.-1.,depth*2.-1.,1.);
      if(tag>=0.)return lastWorld*clip;
      if(tag> -7.5)return lastBody*clip;
      return lastWheel[clamp(int(-tag-7.5),0,3)]*clip;
    }`;
  // Temporal upsampling. The scene is rasterized on a coarser grid whose
  // offset moves every frame. A sample's true position is its texel centre
  // minus that offset, so each output pixel weighs the nine closest samples by
  // distance and adds them to a full-resolution history. A frame that has no
  // sample near this pixel barely counts.
  const resolve=motion+`
    uniform highp sampler2D history, occlusion;
    uniform vec2 contactSize, outPixel, jitter, sharpness;
    uniform float reuse, hasContacts, stable, age, typical;
    vec3 toYCoCg(vec3 rgb){
      return vec3(dot(rgb,vec3(.25,.5,.25)),(rgb.r-rgb.b)*.5,(2.*rgb.g-rgb.r-rgb.b)*.25);
    }
    vec3 fromYCoCg(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
    vec2 contactTap(ivec2 ij,float z,float weight){
      vec2 sampleAO=texelFetch(occlusion,clamp(ij,ivec2(0),ivec2(contactSize)-1),0).rg;
      float diff=abs(sampleAO.y-z)/(.02+.024*z);
      float w=weight/(1.+diff*diff);
      return vec2(sampleAO.x*w,w);
    }
    float visibility(vec2 uv,float z) {
      if(hasContacts<.5 || z>=72.)return 1.;
      vec2 p=uv*contactSize-.5, f=fract(p);
      ivec2 q=ivec2(floor(p));
      vec2 a=contactTap(q,z,(1.-f.x)*(1.-f.y))+
             contactTap(q+ivec2(1,0),z,f.x*(1.-f.y))+
             contactTap(q+ivec2(0,1),z,(1.-f.x)*f.y)+
             contactTap(q+ivec2(1),z,f.x*f.y);
      return (a.x+.035)/(a.y+.035);
    }
    float gentler(float a,float b){return abs(a)<abs(b)?a:b;}
    // Bilinear history loses a little detail every frame it moves. Five taps
    // of a Catmull-Rom filter keep it; bounding the result by the taps stops
    // the negative lobes from ringing around lamps.
    vec3 pastColor(vec2 uv){
      vec2 p=uv/outPixel, c=floor(p-.5)+.5, f=p-c;
      const float k=.65;
      vec2 w0=-k*f*(1.-f)*(1.-f), w1=1.+f*f*(k-3.+(2.-k)*f), w3=-k*f*f*(1.-f);
      vec2 w2=1.-w0-w1-w3, w12=w1+w2;
      vec2 a=(c-1.)*outPixel, m=(c+w2/w12)*outPixel, b=(c+2.)*outPixel;
      vec3 t0=texture2D(history,m).rgb;
      vec3 t1=texture2D(history,vec2(a.x,m.y)).rgb, t2=texture2D(history,vec2(b.x,m.y)).rgb;
      vec3 t3=texture2D(history,vec2(m.x,a.y)).rgb, t4=texture2D(history,vec2(m.x,b.y)).rgb;
      float k0=w12.x*w12.y,k1=w0.x*w12.y,k2=w3.x*w12.y,k3=w12.x*w0.y,k4=w12.x*w3.y;
      vec3 sum=(t0*k0+t1*k1+t2*k2+t3*k3+t4*k4)/(k0+k1+k2+k3+k4);
      vec3 low=min(t0,min(min(t1,t2),min(t3,t4))), high=max(t0,max(max(t1,t2),max(t3,t4)));
      // The middle tap is itself an average, so a true peak may pass the taps.
      vec3 room=.35*(high-low);
      return clamp(sum,max(vec3(0.),low-room),high+room);
    }
    void main(){
      vec2 centre=st/pixel+jitter;
      ivec2 base=ivec2(floor(centre)), top=textureSize(sceneImage,0)-1;
      vec2 toBase=vec2(base)+.5-centre;
      // Sharp and wide estimates of the current frame: the first feeds the
      // history, the second stands in where there is none.
      vec4 fine=vec4(0.), broad=vec4(0.);
      vec3 lo=vec3(1.e4),hi=vec3(-1.e4),lo2=lo,hi2=hi,m1=vec3(0.),m2=vec3(0.);
      float d[9];
      float nearest=2.,farthest=0.,tag=1.,frontTag=1.,confidence=0.,total=0.;
      vec2 front=vec2(0.);
      for(int i=0;i<9;i++){
        ivec2 o=ivec2(i%3,i/3)-1, q=clamp(base+o,ivec2(0),top);
        vec4 s=texelFetch(sceneImage,q,0);
        float depth=texelFetch(zBuffer,q,0).r;
        d[i]=depth;
        vec2 away=toBase+vec2(o);
        if(i==4)tag=s.a;
        if(depth<nearest){nearest=depth;frontTag=s.a;front=away;}
        farthest=max(farthest,depth);
        // An overflowed highlight is infinite and would poison the history.
        vec3 v=toYCoCg(min(s.rgb,vec3(200.)));
        // Weigh in a compressed domain: one glint must not own the pixel.
        float calm=1./(1.+v.x);
        float w=exp(-dot(away*away,sharpness));
        confidence=max(confidence,w);
        fine+=vec4(v,1.)*(w*calm);
        float near=exp(-1.05*dot(away,away));
        broad+=vec4(v,1.)*(near*near*calm);
        // Keep the runners-up as well. See the clip box below.
        lo2=min(lo2,max(lo,v));lo=min(lo,v);
        hi2=max(hi2,min(hi,v));hi=max(hi,v);
        // Weighted moments slide smoothly as the nine samples change. An equal
        // count would print the scene grid on soft moving light.
        m1+=v*near;m2+=v*v*near;total+=near;
      }
      // Device depth is linear across a plane. Extend it from the sample to
      // this pixel, or the road would reproject half a pixel off up close.
      float depth=d[4]-dot(toBase,vec2(gentler(d[5]-d[4],d[4]-d[3]),gentler(d[7]-d[4],d[4]-d[1])));
      depth=clamp(depth,nearest,farthest);
      float z=linearZ(depth), zNear=linearZ(nearest), zFar=linearZ(farthest);
      float ao=visibility(centre*pixel,linearZ(d[4]));
      vec3 cur=broad.rgb/broad.a*ao;
      vec3 color=max(vec3(0.),fromYCoCg(cur));
      // Pixels bordering something closer follow the closer surface, so the
      // antialiased rim of the car travels with the car.
      bool rim=(frontTag<0. && frontTag!=tag) || linearZ(d[4])>zNear*1.06+.03;
      vec4 last;
      vec2 prev;
      if(rim){
        tag=frontTag;
        vec2 uv=st+front*pixel;
        last=previousClip(uv,nearest,tag);
        prev=st+.5+.5*last.xy/max(last.w,.0001)-uv;
      }else{
        last=previousClip(st,depth,tag);
        prev=.5+.5*last.xy/max(last.w,.0001);
      }
      if(reuse>.5 && last.w>.001 && all(lessThan(abs(prev-.5),.5-outPixel*.5))){
        vec3 sharp=fine.rgb/max(fine.a,1.e-8)*ao;
        // Running mean for the frames since a cut, weighted by how well each
        // one sampled this pixel. A parked view stays in this mode.
        float fresh=confidence/(confidence+age*typical);
        if(stable>.5){
          vec3 old=texture2D(history,prev).rgb;
          gl_FragColor=vec4(mix(old,max(vec3(0.),fromYCoCg(sharp)),fresh),z);
          return;
        }
        float oldZ=texture2D(history,prev).a;
        vec3 old=toYCoCg(pastColor(prev));
        // Anything between the nearest and farthest neighbour is a plausible
        // previous depth. Outside that range the surface was hidden.
        float dz=max(0.,max(zNear*last.w-oldZ,oldZ-zFar*last.w))/(.018+.017*last.w*z);
        vec3 mean=m1*ao/total,sigma=sqrt(max(m2*ao*ao/total-mean*mean,vec3(0.)));
        float speed=length((prev-st)/outPixel);
        float still=1.-smoothstep(.1,4.,speed);
        // Stochastic materials produce lone extreme samples. In motion, move
        // the limits toward the runner-up so that one cannot open the box.
        float doubt=.65*(1.-still);
        lo=mix(lo,lo2,doubt)*ao;hi=mix(hi,hi2,doubt)*ao;
        vec3 range=sigma*mix(1.1,1.8,still)+vec3(.00085+.006*mean.x);
        lo=max(lo,mean-range);hi=min(hi,mean+range);
        // Clip history along its chroma vector, rather than clamping the
        // channels independently. Edges stay neutral even on the red LEDs.
        vec3 middle=(hi+lo)*.5,ext=(hi-lo)*.5+vec3(.0004+.004*mean.x);
        vec3 delta=old-middle,scale=abs(delta)/ext;
        float excess=max(scale.x,max(scale.y,scale.z));
        vec3 prior=middle+delta/max(1.,excess);
        float contrast=(hi.x-lo.x)/(.035+hi.x);
        // Where light slides over a smooth road, pixels that got a sample
        // would update ahead of their neighbours and draw the scene grid.
        // With no detail to protect, blend the wide estimate in evenly.
        float even=(1.-smoothstep(.05,.3,contrast))*(1.-still);
        float trust=mix(confidence,.5,even);
        float take=trust/(trust+mix(1.,10.,still));
        // Spinning rims change faster than any vector can describe.
        if(tag< -7.5)take=max(take,mix(.3,take,still));
        // Flicker shows on high-contrast edges the history already agrees
        // with. Slow down there, by no more than half.
        float edge=smoothstep(.18,.65,contrast);
        take*=1.-.5*edge*(1.-smoothstep(.8,1.6,excess))*still;
        // History far outside the box was wrong, not noisy.
        take=max(take,.34*smoothstep(1.6,5.,excess)*(1.-.6*still));
        take=mix(take,1.,smoothstep(.55,2.5,dz)*(1.-.79*still));
        take=max(take,fresh);
        cur=mix(sharp,cur,max(even,smoothstep(.45,.8,take)));
        // Blend in a compressed luminance domain to suppress sparkling
        // subpixel specular highlights while preserving true HDR in history.
        float keep=1.-take;
        float weight=keep*(1.+cur.x)/max(.0001,1.+mix(prior.x,cur.x,keep));
        color=max(vec3(0.),fromYCoCg(mix(cur,prior,weight)));
      }
      gl_FragColor=vec4(clamp(color,vec3(0.),vec3(48.)),z);
    }`;

  // Low-pass *before* decimation. The soft knee operates in radiance, so
  // glowing lamps can spill light without outlining a white road marking.
  const bloom=`
    uniform highp sampler2D source;
    uniform vec2 span;
    uniform float knee;
    varying vec2 st;
    vec3 radiance(vec2 uv){
      vec3 c=texture2D(source,uv).rgb;
      if(knee<=0.)return c;
      float y=max(max(c.r,c.g),c.b);
      float s=clamp(y-knee*.55,0.,knee*.9);
      float glow=max(y-knee,s*s/(1.8*knee));
      return c*(min(glow,7.)/max(y,.0001));
    }
    void main(){
      vec2 axis=vec2(span.x,-span.y);
      vec3 a=radiance(st+span)+radiance(st-span)+radiance(st+axis)+radiance(st-axis);
      vec3 b=radiance(st+vec2(span.x*1.6,0.))+radiance(st-vec2(span.x*1.6,0.))+
             radiance(st+vec2(0.,span.y*1.6))+radiance(st-vec2(0.,span.y*1.6));
      gl_FragColor=vec4((a*2.+b+radiance(st)*4.)/16.,1.);
    }`;

  const finish=motion+`
    uniform highp sampler2D sharpFrame, tightBloom, softBloom, veilBloom;
    uniform vec3 toKey, upAxis, hazeTint, balance;
    uniform vec2 atmosphere, outPixel, jitter;
    uniform float shutter, radiusLimit, glare, detail, cornerFalloff, toe;
    vec3 motionExposure(vec4 centre,out float blur){
      blur=0.;
      if(shutter<=0.)return centre.rgb;
      vec2 at=st+jitter*pixel;
      vec4 last=previousClip(st,texture2D(zBuffer,at).r,texture2D(sceneImage,at).a);
      vec2 pixels=(st-(.5+.5*last.xy/max(last.w,.001)))/outPixel*shutter;
      float lengthPx=length(pixels);
      blur=smoothstep(.75,2.2,lengthPx);
      if(blur<=.001 || last.w<.001)return centre.rgb;
      vec2 stepUV=outPixel*pixels*min(1.,radiusLimit/lengthPx)/6.;
      float span=.015+.025*centre.w;
      vec4 sum=vec4(centre.rgb,1.);
      for(int i=-3;i<=3;i++){
        if(i==0)continue;
        vec4 tap=texture2D(sharpFrame,st+stepUV*float(i));
        // The depth gate keeps the foreground car and guardrails from
        // drawing long trails into the road behind them.
        float a=1.-smoothstep(span,3.*span,abs(tap.w-centre.w));
        sum+=vec4(tap.rgb,1.)*(a*(1.-.11*abs(float(i))));
      }
      return mix(centre.rgb,sum.rgb/sum.w,blur);
    }
    vec3 air(vec3 rgb,float z){
      if(z>385.)return rgb;
      vec3 pos=eyeAt(st,z);
      float distanceM=length(pos);
      vec3 dir=pos/distanceM;
      float facing=max(0.,dot(dir,toKey));
      // Integrate the falloff of a low-lying aerosol layer along the
      // camera ray. The survey's distant mountains already include haze.
      float h=clamp(dot(pos,upAxis)*.006,-1.,1.);
      float density=abs(h)<.001 ? 1. : (1.-exp(-h))/h;
      float column=max(distanceM-3.,0.)*density;
      float scatter=.105*(1.-exp(-column*5.2*atmosphere.x))*(1.-smoothstep(102.,375.,distanceM));
      vec3 scattered=hazeTint+atmosphere.y*vec3(1.,.71,.46)*pow(facing,12.);
      return mix(rgb,scattered,scatter);
    }
    void main(){
      vec4 central=texture2D(sharpFrame,st);
      float blur;
      vec3 color=motionExposure(central,blur);
      if(blur<1. && detail>0.){
        // Reuse the sharpening taps to suppress one-pixel stair steps on
        // high-contrast oblique edges newly uncovered by camera motion.
        vec3 e=texture2D(sharpFrame,st+vec2(outPixel.x,0.)).rgb;
        vec3 w=texture2D(sharpFrame,st-vec2(outPixel.x,0.)).rgb;
        vec3 n=texture2D(sharpFrame,st+vec2(0.,outPixel.y)).rgb;
        vec3 s=texture2D(sharpFrame,st-vec2(0.,outPixel.y)).rgb;
        vec3 avg=(e+w+n+s)*.25;
        const vec3 k=vec3(.25,.625,.125);
        float across=min(abs(dot(e-w,k)),abs(dot(n-s,k)));
        float edge=smoothstep(.30,1.22,across/(.056+dot(avg+central.rgb,k)));
        vec3 limit=.18*min(color,avg);
        vec3 recover=clamp((central.rgb-avg)*detail,-limit,limit);
        vec3 soften=.43*(avg-central.rgb)*min(1.28,(1.+dot(central.rgb,k))/(1.+dot(avg,k)));
        color+=mix(recover,soften,edge)*(1.-blur);
      }
      color=air(color,central.w);
      if(glare>0.){
        vec3 halo=texture2D(tightBloom,st).rgb*.44+texture2D(softBloom,st).rgb*.34+texture2D(veilBloom,st).rgb*.22;
        color+=halo*glare;
      }
      vec2 film=st*2.-1.;
      color*=balance*(1.-cornerFalloff*smoothstep(.34,1.9,dot(film,film)));
      // Keep the dark end of the display curve just above crushing. The
      // gradual, luminance-only lift leaves speculars and black intact.
      color=max(color,vec3(0.));
      float luma=dot(color,vec3(.2126,.7152,.0722));
      float box=1./(1.+luma*34.);
      color*=1.+toe*box*box;
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // A fixed sub-code-value dither keeps blue-hour gradients smooth at rest.
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb+=grain/255.;
    }`;

  const v=value=>({value});
  const matrix=()=>new T.Matrix4();
  const halton=(i,b)=>{let f=1,t=0;while(i){f/=b;t+=f*(i%b);i=Math.floor(i/b);}return t;};
  const clamp=T.MathUtils.clamp;
  // The fewer scene samples per output pixel, the more offsets it takes to
  // visit every output pixel about eight times.
  function jitters(scale){
    const pattern=Array.from({length:clamp(Math.round(8/(scale*scale)),8,32)},(_,i)=>new T.Vector2(halton(i+1,2),halton(i+1,3)));
    const centroid=pattern.reduce((v,p)=>v.add(p),new T.Vector2()).multiplyScalar(1/pattern.length);
    for(const p of pattern)p.sub(centroid);
    return pattern;
  }
  // Falloff of the reconstruction kernel per squared output pixel. The mean
  // weight of the closest sample normalizes the running average.
  const falloff=3;
  function typicalWeight(scale){
    let sum=0;
    for(let i=0;i<16;i++)sum+=Math.exp(-falloff*((i+.5)/32/scale)**2);
    return (sum/16)**2;
  }
  // Shared by every material that dithers over time. It exists before the
  // first Film so scenery can bind it, and rests at one half without a resolve.
  const noisePhase=v(.5),golden=.6180339887498949;
  // Texture LOD bias that gives materials back the output grid's mip level.
  const mipBias=v(0);
  function buffer(name,depth=false,format=T.RGBAFormat){
    const target=new T.WebGLRenderTarget(1,1,{
      format,type:T.HalfFloatType,depthBuffer:depth,stencilBuffer:false,
      minFilter:depth?T.NearestFilter:T.LinearFilter,magFilter:depth?T.NearestFilter:T.LinearFilter,
      generateMipmaps:false,colorSpace:T.LinearSRGBColorSpace
    });
    target.texture.name=name;
    if(depth){
      target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
      target.depthTexture.name='View depth';
    }
    return target;
  }
  const pass=(name,fragmentShader,uniforms,toneMapped=false)=>new T.ShaderMaterial({
    name,vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,
    toneMapped,blending:T.NoBlending
  });
  class Film {
    constructor(renderer,coarse){
      this.renderer=renderer;this.noisePhase=noisePhase;noisePhase.value=.5;
      this.mipBias=mipBias;mipBias.value=0;
      // Scene pixels per output pixel along each axis, and wanted coverage
      // samples. World.setGraphics and the frame budget change them.
      this.renderScale=this.fullScale=1;this.msaa=0;this.allowContacts=true;
      this.active=renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
      this.stats={active:this.active,history:0,cuts:0,passes:0,contacts:false,shutter:0,quality:coarse?1:2,
        renderScale:1,scene:[0,0],output:[0,0],samples:0};
      if(!this.active)return;
      this.coarse=coarse;
      const gl=renderer.getContext();
      // Some GPUs silently promote 2x to 4x. Only request an advertised
      // count, on matching depth and colour formats, below the memory cap.
      this.coverage=!coarse && [gl.RGBA16F,gl.DEPTH_COMPONENT24].every(format=>
        gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)?.includes(2));
      this.size=new T.Vector2();this.pattern=jitters(1);this.tick=0;
      this.quad=new T.BufferGeometry();
      this.quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
      this.camera=new T.Camera();
      this.scene=new T.Scene();
      this.color=buffer('Scene radiance & surface ID',true);
      this.temporal=[buffer('History A'),buffer('History B')];
      this.contact=buffer('Contact visibility & eye depth',false,T.RGFormat);
      this.pyramid=[buffer('Bloom 1/4'),buffer('Bloom 1/8'),buffer('Bloom 1/16')];
      this.targets=[this.color,...this.temporal,this.contact,...this.pyramid];
      this.previous=Array.from({length:6},matrix);
      this.current=Array.from({length:6},matrix);
      this.delta=Array.from({length:6},matrix);
      this.invWorld=matrix();this.chassis=v(matrix());this.writePart=v(0);
      this.eye=new T.Vector3();this.look=new T.Quaternion();
      this.uniforms={
        pixel:v(new T.Vector2()),outPixel:v(new T.Vector2()),jitter:v(new T.Vector2()),sharpness:v(new T.Vector2()),lens:v(new T.Vector4()),zBuffer:v(this.color.depthTexture),
        sceneImage:v(this.color.texture),history:v(null),occlusion:v(this.contact.texture),
        contactSize:v(new T.Vector2()),reuse:v(0),stable:v(0),age:v(0),typical:v(1),hasContacts:v(0),phase:noisePhase,
        lastWorld:v(this.delta[0]),lastBody:v(this.delta[1]),lastWheel:v(this.delta.slice(2)),
        sunContact:v(0),toKey:v(new T.Vector3()),upAxis:v(new T.Vector3()),
        atmosphere:v(new T.Vector2()),hazeTint:v(new T.Vector3()),balance:v(new T.Vector3()),
        source:v(null),span:v(new T.Vector2()),knee:v(0),sharpFrame:v(null),
        tightBloom:v(this.pyramid[0].texture),softBloom:v(this.pyramid[1].texture),veilBloom:v(this.pyramid[2].texture),
        shutter:v(0),radiusLimit:v(0),glare:v(0),detail:v(0),cornerFalloff:v(.064),toe:v(0)
      };
      this.ambient=pass('Short range shadows',contacts,this.uniforms);
      this.resolve=pass('Temporal resolve',resolve,this.uniforms);
      this.bloom=pass('Lens diffusion',bloom,this.uniforms);
      this.finish=pass('Shutter and film',finish,this.uniforms,true);
      this.mesh=new T.Mesh(this.quad,this.resolve);
      this.mesh.frustumCulled=false;this.scene.add(this.mesh);
      this.flip=0;this.frame=0;this.pressure=0;
    }
    preserveMotion(material){
      // Scene alpha identifies the opaque surface underneath particles and
      // glass. Keep their normal RGB blend, writing coverage only to RGB.
      if(!this.active || !material.transparent || material.depthWrite)return;
      const additive=material.blending===T.AdditiveBlending;
      if(!additive && material.blending!==T.NormalBlending)return;
      material.blending=T.CustomBlending;
      material.blendSrc=material.premultipliedAlpha?T.OneFactor:T.SrcAlphaFactor;
      material.blendDst=additive?T.OneFactor:T.OneMinusSrcAlphaFactor;
      material.blendSrcAlpha=T.ZeroFactor;
      material.blendDstAlpha=T.OneFactor;
    }
    register(car){
      if(!this.active)return;
      const rotating=new Set();
      for(const wheel of car.wheels)wheel.spin.traverse(o=>{if(o.isMesh)rotating.add(o.material);});
      this.registerBody(car.group,rotating);
    }
    registerBody(root,rotating=new Set()){
      if(!this.active)return;
      const materials=new Set();
      root.traverse(mesh=>{
        if(mesh.isMesh && !mesh.material.transparent)materials.add(mesh.material);
      });
      for(const material of materials){
        // Alpha-to-coverage runs after the fragment shader. A negative
        // velocity ID would otherwise zero every covered sample on the
        // plate and badges. Keep texture alpha testing and temporal AA.
        material.alphaToCoverage=false;
        const pending=material.onBeforeCompile,prior=material.customProgramCacheKey();
        const spin=rotating.has(material);
        material.onBeforeCompile=(shader,r)=>{
          pending.call(material,shader,r);
          shader.uniforms.tagVehicle=this.writePart;
          let code='-4.';
          if(spin){
            shader.uniforms.intoChassis=this.chassis;
            shader.vertexShader='uniform mat4 intoChassis; varying float wheelTag;\n'+shader.vertexShader
              .replace('#include <project_vertex>',`#include <project_vertex>
                vec3 hub=(intoChassis*modelMatrix[3]).xyz;
                wheelTag=abs(hub.x)>.38 && abs(hub.z)>.65 ?
                  -8.-step(0.,hub.x)-2.*step(0.,hub.z) : -4.;`);
            shader.fragmentShader='varying float wheelTag;\n'+shader.fragmentShader;
            code='wheelTag';
          }
          shader.fragmentShader='uniform float tagVehicle;\n'+shader.fragmentShader
            .replace('#include <dithering_fragment>','#include <dithering_fragment>\n if(tagVehicle>.5)gl_FragColor.a='+code+';');
        };
        material.customProgramCacheKey=()=>prior+(spin?'|spinning':'|sprung');
      }
    }
    configure(graphics){
      if(!graphics || !this.active)return;
      // A GPU without sixteen samplers resolves to the low table row for its
      // materials. It could always afford native pixels and contact shadows,
      // so keep both unless the player asked for the low setting.
      const fallback=graphics.modern===false && graphics.requested!=='low';
      this.renderScale=this.fullScale=fallback?1:graphics.renderScale;
      this.msaa=graphics.msaa;this.allowContacts=fallback || !!graphics.contacts;
      this.resize();
    }
    // Frames a parked view needs to visit its subpixel pattern three times.
    get settleFrames(){return this.active?this.pattern.length*3:0;}
    resize(){
      if(!this.active || !this.targets)return;
      const size=this.renderer.getDrawingBufferSize(this.size),w=size.x,h=size.y,u=this.uniforms,s=this.stats;
      if(this.temporal[0].width!==w || this.temporal[0].height!==h){
        for(const rt of this.temporal)rt.setSize(w,h);
        u.outPixel.value.set(1/w,1/h);
        this.pyramid.forEach((rt,i)=>rt.setSize(Math.ceil(w/(4<<i)),Math.ceil(h/(4<<i))));
        this.frame=0;
      }
      // The history knows nothing about the scene grid, so a new render scale
      // replaces two targets and the picture carries on.
      const scale=clamp(this.renderScale,.25,1),sw=Math.max(1,Math.round(w*scale)),sh=Math.max(1,Math.round(h*scale));
      const samples=this.coverage && this.msaa>0 && this.renderScale>=this.fullScale-.002 && sw*sh<=2650000 && s.quality===2 &&
        this.renderer.getPixelRatio()>=.99 ? 2 : 0;
      mipBias.value=Math.log2(scale);s.renderScale=scale;s.scene=[sw,sh];s.output=[w,h];
      // Either size can change while the other rounds to the same number.
      u.sharpness.value.set(falloff*(w/sw)**2,falloff*(h/sh)**2);
      u.typical.value=typicalWeight(scale);
      this.pattern=jitters(scale);
      if(this.color.width===sw && this.color.height===sh && this.color.samples===samples)return;
      if(this.color.samples!==samples){this.color.samples=samples;this.color.dispose();}
      s.samples=samples;
      this.color.setSize(sw,sh);
      this.contact.setSize(Math.ceil(sw/2),Math.ceil(sh/2));
      u.contactSize.value.set(this.contact.width,this.contact.height);
      u.pixel.value.set(1/sw,1/sh);
    }
    warm(){
      if(!this.active)return;
      const r=this.renderer,prev=r.getRenderTarget();
      try{
        for(const stage of [this.resolve,this.bloom,this.ambient,this.finish]){
          if(stage===this.ambient && this.coarse)continue;
          this.mesh.material=stage;r.setRenderTarget(stage===this.finish?null:this.temporal[0]);
          r.compile(this.scene,this.camera);
        }
      }finally{r.setRenderTarget(prev);}
    }
    dispose(){
      if(!this.targets)return;
      for(const rt of this.targets)rt.dispose();
      for(const m of [this.resolve,this.ambient,this.bloom,this.finish])m.dispose();
      this.quad.dispose();
      this.active=false;this.targets=null;noisePhase.value=.5;mipBias.value=0;
    }
    draw(material,target){
      this.mesh.material=material;
      this.renderer.setRenderTarget(target);
      this.renderer.render(this.scene,this.camera);
      this.stats.passes++;
    }

    motionMatrices(camera,car,cut){
      const {current,previous,delta}=this;
      current[0].multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      current[1].multiplyMatrices(current[0],car.body.matrixWorld);
      for(const wheel of car.wheels){
        const i=2+(wheel.steers?0:2)+(wheel.side>0?1:0);
        current[i].multiplyMatrices(current[0],wheel.spin.matrixWorld);
      }
      for(let i=0;i<current.length;i++){
        if(cut)delta[i].identity();
        else delta[i].multiplyMatrices(previous[i],this.invWorld.copy(current[i]).invert());
        previous[i].copy(current[i]);
      }
    }
    setLight(world,camera){
      const u=this.uniforms,fuji=world.course.mapId==='fuji',night=world.course.night;
      u.toKey.value.copy(world.sun.userData.shadowFrame.light).transformDirection(camera.matrixWorldInverse);
      u.upAxis.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
      u.sunContact.value=night?.15:.29;
      if(night && !fuji){
        u.toe.value=1.46;
        u.atmosphere.value.set(.0016,0);u.hazeTint.value.set(.017,.032,.055);
        u.balance.value.set(1.17,1.18,1.19);u.glare.value=.112;
      }else if(night){
        u.toe.value=.62;
        u.atmosphere.value.set(.00112,.18);u.hazeTint.value.set(.18,.19,.253);
        u.balance.value.set(1.03,1.015,1.04);u.glare.value=.086;
      }else if(fuji){
        u.toe.value=.36;
        u.atmosphere.value.set(.00085,.31);u.hazeTint.value.set(.37,.405,.445);
        u.balance.value.set(1.014,.997,.975);u.glare.value=.046;
      }else{
        u.toe.value=.42;
        u.atmosphere.value.set(.00126,.39);u.hazeTint.value.set(.23,.285,.347);
        u.balance.value.set(1.02,1.,.993);u.glare.value=.054;
      }
    }
    render(world,camera,dt,speed,cut,inMotion){
      const r=this.renderer;
      if(!this.active){r.render(world.scene,camera);return;}
      const u=this.uniforms,p=camera.projectionMatrix.elements,s=this.stats,q=s.quality;
      cut=cut || !this.frame || dt>.105 || dt<=0 ||
        this.eye.distanceToSquared(camera.position)>9 || Math.abs(this.look.dot(camera.quaternion))<.993;
      const steady=!inMotion && !cut && this.eye.distanceToSquared(camera.position)<1e-10 &&
        Math.abs(this.look.dot(camera.quaternion))>.99999999;
      this.eye.copy(camera.position);this.look.copy(camera.quaternion);
      // A view that comes to rest keeps a few frames' worth of trust in what
      // it has, then averages until three whole patterns are in.
      this.steadyFrames=steady?Math.min(this.steadyFrames?this.steadyFrames+1:Math.min(this.frame,6),this.settleFrames):0;
      if(cut){this.frame=0;s.cuts++;}
      s.passes=0;s.history=this.frame;
      const j=this.pattern[this.frame%this.pattern.length];
      noisePhase.value=(.5+ ++this.tick*golden)%1;
      const oldX=p[8],oldY=p[9],prev=r.getRenderTarget(),clear=r.autoClear,auto=r.info.autoReset;
      const lastExposure=r.toneMappingExposure;
      u.lens.value.set(1/p[0],1/p[5],p[10]*.5-.5,p[14]*.5);
      world.rig.updateWorldMatrix(true,false);
      this.chassis.value.copy(world.rig.matrixWorld).invert();
      u.jitter.value.copy(j);
      p[8]=oldX-2*j.x/this.color.width;p[9]=oldY-2*j.y/this.color.height;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      try{
        try{
          r.setRenderTarget(this.color);this.writePart.value=1;
          world.visibility?.beforeMain(camera,cut);
          r.render(world.scene,camera);
        }finally{
          world.visibility?.afterMain();
          this.writePart.value=0;
          p[8]=oldX;p[9]=oldY;
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        }
        world.visibility?.measure(camera,this.color.depthTexture);
        this.motionMatrices(camera,world.car,cut);
        this.setLight(world,camera);
        r.info.autoReset=false;r.autoClear=false;
        s.contacts=q===2 && this.allowContacts;u.hasContacts.value=s.contacts?1:0;
        if(s.contacts)this.draw(this.ambient,this.contact);
        const output=this.temporal[this.flip];
        u.history.value=this.temporal[1-this.flip].texture;
        u.reuse.value=cut?0:1;
        // An unmoving showroom lens can converge the whole pattern exactly.
        u.stable.value=this.steadyFrames>0?1:0;
        u.age.value=this.steadyFrames||this.frame;
        this.draw(this.resolve,output);
        u.sharpFrame.value=output.texture;
        this.flip=1-this.flip;
        u.knee.value=world.course.night?.34:1.02;
        let source=output;
        if(q>0){
          for(let i=0;i<3;i++){
            const spread=i===0?1.1:1.45;
            u.span.value.set(spread/source.width,spread/source.height);
            u.source.value=source.texture;
            this.draw(this.bloom,this.pyramid[i]);source=this.pyramid[i];
            u.knee.value=0;
          }
        }else u.glare.value=0;
        // A short real-time shutter. At 60 Hz it is 0.34 frame long. Shorten
        // it at low speed and cap displacement on long frames and camera cuts.
        u.shutter.value=(!cut && inMotion && !world.reducedMotion && world.motionBlur!==false && q>0)?
          Math.min(.47,.0057/Math.max(dt,.001))*T.MathUtils.smoothstep(speed,4,18):0;
        s.shutter=u.shutter.value;
        u.radiusLimit.value=Math.min(25,this.size.y*(q===1?.012:.018));
        // Resampling the history in motion, and fewer scene pixels, both cost a
        // little crispness. Return it at the end, outside the feedback loop.
        u.detail.value=q===0?0:.23+1.1*(1-s.renderScale)+(inMotion?.12*T.MathUtils.smoothstep(speed,2,12):0);
        this.draw(this.finish,prev);
        this.frame++;
      }finally{
        r.info.autoReset=auto;r.autoClear=clear;r.toneMappingExposure=lastExposure;
        r.setRenderTarget(prev);
      }
    }
    // Render scale goes first, then the contact pass, then with the canvas
    // already small the bloom and shutter.
    budget(dt,scaledDown,sceneDown=true){
      if(!this.active)return;
      this.pressure=clamp(this.pressure+(dt>.027?dt:dt<.019?-dt*.32:0),0,3);
      const top=this.coarse?1:2;
      const quality=this.stats.quality;
      if(this.pressure>1.3 && quality>0 && (quality===2?sceneDown:scaledDown)){
        this.stats.quality--;this.pressure=.75;
      }else if(this.pressure===0 && quality<top){
        this.stats.quality++;this.pressure=.85;
      }
    }
  }
  Film.noisePhase=noisePhase;Film.mipBias=mipBias;
  window.TougeFilm=Film;
})();
