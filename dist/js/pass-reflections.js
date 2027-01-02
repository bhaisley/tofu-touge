(() => {
  'use strict';
  const T = THREE;
  function layout(length) {
    const count = Math.ceil(length / 34) + 1, columns = 10;
    return {count, columns, rows: Math.ceil(count / columns), size: 128, border: 2, spacing: length / (count - 1)};
  }

  // Six cosine-weighted hemispheres per station describe bounced light from
  // the road, forest and sky. Decode a thumbnail once, outside the frame loop.
  function diffuseProbes(image, grid, gain) {
    const tile=24, canvas=document.createElement('canvas');
    canvas.width=grid.columns*tile;canvas.height=grid.rows*tile;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,image.width,image.height/2,0,0,canvas.width,canvas.height);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const decode=Array.from({length:256},(_,x)=> (2**(x/255*4.087463)-1)/gain),samples=[],weights=new Float32Array(6);
    const size=grid.size,border=grid.border;
    for(let j=0;j<384;j++) {
      const y=1-2*(j+.5)/384,r=Math.sqrt(1-y*y),phi=j*2.39996323;
      const x=Math.cos(phi)*r,z=Math.sin(phi)*r,inv=1/(Math.abs(x)+Math.abs(y)+Math.abs(z));
      let u=x*inv,v=y*inv;
      if(z<0){const a=u;u=(1-Math.abs(v))*(a<0?-1:1);v=(1-Math.abs(a))*(v<0?-1:1);}
      const coord=k=>Math.min(tile-1,Math.floor(tile*(border+.5+(.5+.5*k)*(size-2*border-1))/size));
      const lobes=[x,-x,y,-y,z,-z].map(n=>Math.max(0,n));
      lobes.forEach((n,i)=>{weights[i]+=n;});
      samples.push({offset:4*(coord(u)+canvas.width*coord(v)),lobes});
    }
    const result=new Float32Array(grid.count*18);
    for(let k=0;k<grid.count;k++) {
      const base=4*tile*((k%grid.columns)+Math.floor(k/grid.columns)*canvas.width);
      for(const {offset,lobes} of samples)for(let axis=0;axis<6;axis++){
        if(!lobes[axis])continue;
        const w=lobes[axis]/weights[axis],start=k*18+3*axis;
        for(let c=0;c<3;c++)result[start+c]+=w*decode[pixels[base+offset+c]];
      }
    }
    return result;
  }

  // A traffic mirror or a puddle resolves little of the wheel castings and
  // closely spaced body seams.
  // Collapse sub-texel triangles into a second index on the same vertices:
  // all original normals, paint, UVs, lamp materials and suspension still apply.
  function* passIndex(geometry, tire) {
    const p=geometry.attributes.position.array,n=geometry.attributes.normal.array;
    const uv=geometry.attributes.uv.array,index=geometry.index.array;
    const cells=new Map(),vertices=new index.constructor(p.length/3);
    const cell=.022;
    for(let i=0;i<vertices.length;i++){
      if((i&8191)===8191)yield;
      const j=3*i,ax=Math.abs(n[j]),ay=Math.abs(n[j+1]),az=Math.abs(n[j+2]);
      const axis=ax>ay && ax>az?0:ay>az?1:2;
      // Keep opposite faces of thin sheets and the wrapping tire UV seam.
      const face=axis*2+(n[j+axis]<0?1:0)+(tire && uv[2*i]>.96?6:0);
      const x=Math.round(p[j]/cell)+256,y=Math.round(p[j+1]/cell)+256,z=Math.round(p[j+2]/cell)+256;
      const key=((x*512+y)*512+z)*12+face;
      const existing=cells.get(key);
      if(existing===undefined){cells.set(key,i);vertices[i]=i;}else vertices[i]=existing;
    }
    const result=new index.constructor(index.length);
    let count=0;
    for(let j=0;j<index.length;j+=3){
      if(j && j%49152===0)yield;
      const a=vertices[index[j]],b=vertices[index[j+1]],c=vertices[index[j+2]];
      if(a!==b && a!==c && b!==c){result[count++]=a;result[count++]=b;result[count++]=c;}
    }
    return count<index.length*.85?new T.BufferAttribute(result.slice(0,count),1):null;
  }

  // The sun's depth texels cover 5 to 8 cm and hold no normals, so its index
  // can weld harder, across panel edges too. Each vertex keeps the side it
  // faces: a pipe or a spoiler blade narrower than a cell stays a solid.
  function* shadowIndex(geometry) {
    const p=geometry.attributes.position.array,n=geometry.attributes.normal.array,index=geometry.index.array;
    const cells=new Map(),vertices=new Uint32Array(p.length/3),cell=.032;
    for(let i=0;i<vertices.length;i++){
      if((i&8191)===8191)yield;
      const j=3*i,ax=Math.abs(n[j]),ay=Math.abs(n[j+1]),az=Math.abs(n[j+2]);
      const axis=ax>ay && ax>az?0:ay>az?1:2;
      const x=Math.round(p[j]/cell)+256,y=Math.round(p[j+1]/cell)+256,z=Math.round(p[j+2]/cell)+256;
      const key=((x*512+y)*512+z)*6+axis*2+(n[j+axis]<0?1:0);
      const existing=cells.get(key);
      if(existing===undefined){cells.set(key,i);vertices[i]=i;}else vertices[i]=existing;
    }
    const result=new index.constructor(index.length),seen=new Set();
    let count=0;
    for(let j=0;j<index.length;j+=3){
      if(j && j%24576===0)yield;
      const i=index[j],k=index[j+1],l=index[j+2];
      let a=vertices[i],b=vertices[k],c=vertices[l];
      if(a===b || a===c || b===c)continue;
      // The depth pass culls by winding. A sliver that folds over while its
      // corners move must still face the way its panel does.
      if(a!==i || b!==k || c!==l){
        const ux=p[3*b]-p[3*a],uy=p[3*b+1]-p[3*a+1],uz=p[3*b+2]-p[3*a+2];
        const vx=p[3*c]-p[3*a],vy=p[3*c+1]-p[3*a+1],vz=p[3*c+2]-p[3*a+2];
        const facing=(uy*vz-uz*vy)*(n[3*i]+n[3*k]+n[3*l])+(uz*vx-ux*vz)*(n[3*i+1]+n[3*k+1]+n[3*l+1])+
          (ux*vy-uy*vx)*(n[3*i+2]+n[3*k+2]+n[3*l+2]);
        if(facing<0){const t=b;b=c;c=t;}
      }
      // Several original triangles can land on the same three vertices.
      while(a>b || a>c){const t=a;a=b;b=c;c=t;}
      const key=(a*vertices.length+b)*vertices.length+c;
      if(seen.has(key))continue;
      seen.add(key);
      result[count++]=a;result[count++]=b;result[count++]=c;
    }
    return count<index.length*.85?new T.BufferAttribute(result.slice(0,count),1):null;
  }

  function* installSteps(car,course,atlas={}) {
    const meshes=[],reflected=[],indices=new Map();
    car.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const g=mesh.geometry,a=g.attributes;
      const defaults=T.Object3D.prototype;
      if(mesh.onBeforeRender!==defaults.onBeforeRender || mesh.onAfterRender!==defaults.onAfterRender ||
         mesh.onBeforeShadow!==defaults.onBeforeShadow || mesh.onAfterShadow!==defaults.onAfterShadow)return;
      if(g.index?.count>=3600 && !g.groups.length && a.position?.array && a.normal?.array && a.uv?.array)
        meshes.push(mesh);
    });
    for(const mesh of meshes){
      const geometry=mesh.geometry,original=geometry.index;
      if(!indices.has(geometry)){
        const reduced=yield* passIndex(geometry,mesh.name==='tire'),depth=yield* shadowIndex(geometry);
        let light=null;
        if(reduced){
          // The mirrors run the same programs as the main view. A second
          // geometry over the same attribute table (occlusion arrives later)
          // owns its vertex array, so neither pass respecifies the other's.
          if(!geometry.boundingSphere)geometry.computeBoundingSphere();
          light=new T.BufferGeometry();light.attributes=geometry.attributes;light.setIndex(reduced);
          light.boundingSphere=geometry.boundingSphere;light.boundingBox=geometry.boundingBox;
          light.drawRange=geometry.drawRange;
        }
        indices.set(geometry,{light,depth:depth||reduced});
      }
      const {light,depth}=indices.get(geometry);
      // World swaps these before a reflection builds its render list.
      if(light)reflected.push({mesh,full:geometry,light});
      if(!depth)continue;
      // Three calls the per-object hooks immediately around each depth draw,
      // whose programs the color passes never share. Wheel geometries return
      // to their exact index for picking, close-ups and authoring tools.
      mesh.onBeforeShadow=()=>geometry.setIndex(depth);
      mesh.onAfterShadow=()=>{if(geometry.index!==original)geometry.setIndex(original);};
    }
    return Object.assign(installLighting(car,course,atlas),{reflected});
  }
  function install(car,course) {
    const build=installSteps(car,course);
    let step=build.next();
    while(!step.done)step=build.next();
    return step.value;
  }
  install.steps=installSteps;

  // Local probes contain the actual ridge, branches, rail and verge at each station.
  // Capture is done when authoring the pass. Driving only interpolates two neighbours.
  function installLighting(car, course, atlas) {
    const grid = layout(course.length);
    // Hold one GPU atlas per mountain, even after selecting all six cars.
    // Direction changes switch real captures, including lit windows, signs,
    // the moon, the blue-hour terrain and the opposite roadside fixtures.
    atlas.layers ||= [];
    atlas.radiance ||= {value:null};
    atlas.gain ||= {value:1};
    function stage(night){
      const key=night?1:0;
      let layer=atlas.layers[key];
      if(!layer){
        const file=course.mapId+(night?'-night':'')+'-reflections.webp';
        const url=window.TougeArtURLs?.[file]||'assets/art/'+file+'?v=0.8.0';
        const gain=night?6:1;
        layer=atlas.layers[key]={gain};
        layer.ready=new Promise(resolve=>{
          layer.texture=new T.TextureLoader().load(url,map=>{
            layer.bounce=diffuseProbes(map.image,grid,gain);
            resolve();
          },undefined,()=>resolve());
        });
        const map=layer.texture;
        map.name=file;map.flipY=false;map.colorSpace=T.NoColorSpace;
        map.generateMipmaps=false;map.minFilter=T.LinearFilter;
      }
      if(atlas.live!==layer){
        atlas.live?.texture.dispose();
        atlas.live=layer;
        atlas.gain.value=1/layer.gain;
        atlas.radiance.value=layer.texture;
      }
    }
    const uniforms = {
      passRadiance:atlas.radiance, passLoaded:{value:0},passBlend:{value:0},radianceScale:atlas.gain,
      passCenter: {value: new T.Vector3()},
      passTiles: {value: [new T.Vector2(), new T.Vector2()]},
      passDiffuseLight:{value:Array.from({length:6},()=>new T.Vector3())},
      parkedProbe:{value:0},parkedCenter:{value:new T.Vector3()}
    };
    const fragment = `
      uniform sampler2D passRadiance;
      uniform float passLoaded, passBlend, parkedProbe, radianceScale;
      uniform vec3 parkedCenter, passDiffuseLight[6];
      uniform vec3 passCenter;
      uniform vec2 passTiles[2];
      varying vec3 passPosition;
      vec2 passOct(vec3 r) {
        r /= dot(abs(r), vec3(1.));
        vec2 side = vec2(r.x < 0. ? -1. : 1., r.y < 0. ? -1. : 1.);
        return .5 + .5 * (r.z < 0. ? (1. - abs(r.yx)) * side : r.xy);
      }
      // Both exposures see one direction. Otherwise, two separate 30 m
      // spheres would split a zenith reflection by 69 degrees at mid-span.
      vec2 passDirection(vec3 ray) {
        vec3 offset = (passPosition-passCenter)*(1.-smoothstep(.12,.56,ray.y));
        float rd = dot(offset, ray);
        float hit = max(1., -rd + sqrt(max(1., rd * rd + 30. * 30. - dot(offset, offset))));
        vec2 uv = passOct(offset + ray * hit);
        return (${grid.border}.5 + uv * ${grid.size - 2 * grid.border - 1}.) / ${grid.size}.;
      }
      vec3 passSample(vec2 direction, vec2 tile, float roughness) {
        vec2 uv=(tile+direction)/vec2(${grid.columns}., ${2 * grid.rows}.);
        vec3 sharp = texture2D(passRadiance, uv).rgb;
        vec3 wide = texture2D(passRadiance, uv + vec2(0.,.5)).rgb;
        // Blend the two widths in linear radiance, never in log space.
        // The second lobe was integrated against a GGX distribution offline.
        float blur=smoothstep(.06,.38,roughness);
        return (mix(exp2(sharp*4.087463),exp2(wide*4.087463),blur)-1.)*radianceScale;
      }
      vec3 passLocalReflection(vec3 ray,float roughness) {
        vec2 direction=passDirection(ray);
        vec3 a = passSample(direction, passTiles[0], roughness);
        vec3 b = passSample(direction, passTiles[1], roughness);
        return mix(a,b,passBlend);
      }
      vec3 passReflection(vec3 ray,float roughness,vec3 distant) {
        if(passLoaded < .5 || parkedProbe>.5 || roughness>=.73) return distant;
        return mix(passLocalReflection(ray,roughness),distant,smoothstep(.38,.73,roughness));
      }
      vec3 passIrradiance(vec3 n,vec3 sky) {
        if(passLoaded<.5 || parkedProbe>.5)return sky;
        vec3 w=n*n;
        vec3 local=w.x*(n.x>=0.?passDiffuseLight[0]:passDiffuseLight[1])
          +w.y*(n.y>=0.?passDiffuseLight[2]:passDiffuseLight[3])
          +w.z*(n.z>=0.?passDiffuseLight[4]:passDiffuseLight[5]);
        return mix(sky,local,.81);
      }`;
    const materials = new Set();
    car.traverse(mesh => {
      if (mesh.isMesh && mesh.material.isMeshStandardMaterial) materials.add(mesh.material);
    });
    for (const material of materials) {
      const prepare = material.onBeforeCompile.bind(material);
      const priorKey = material.customProgramCacheKey();
      material.onBeforeCompile = (shader,renderer) => {
        prepare(shader,renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = 'varying vec3 passPosition;\n' + shader.vertexShader
          .replace('#include <project_vertex>', '#include <project_vertex>\n passPosition = (modelMatrix * vec4(transformed,1.)).xyz;');
        let environment = T.ShaderChunk.envmap_physical_pars_fragment.replace('return PI * envMapColor.rgb * envMapIntensity;',
          'return PI * passIrradiance(worldNormal, envMapColor.rgb) * envMapIntensity;');
        if(material.userData.routeReflections)environment=environment
          .replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', `
            // Smooth driving surfaces are lit entirely by the local captures.
            if(passLoaded>.5 && parkedProbe<.5 && roughness<=.38)
              return passLocalReflection(reflectVec,roughness)*envMapIntensity;
            if(parkedProbe>.5){
              vec3 delta=passPosition-parkedCenter;
              float h=dot(delta,reflectVec);
              reflectVec=normalize(delta+reflectVec*(-h+sqrt(max(1.,h*h+400.-dot(delta,delta)))));
            }
            vec4 envMapColor=textureCubeUV(envMap,reflectVec,roughness);`)
          .replace('return envMapColor.rgb * envMapIntensity;',
            'return passReflection(reflectVec, roughness, envMapColor.rgb) * envMapIntensity;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\n' + fragment)
          .replace('#include <envmap_physical_pars_fragment>', environment);
      };
      material.customProgramCacheKey = () => priorKey + (material.userData.routeReflections?'/route-reflections':'/route-bounce');
    }
    let previous = -1;
    let parkedTexture=null;
    function setParked(texture,center){
      if(texture===parkedTexture)return;
      parkedTexture=texture;uniforms.parkedProbe.value=texture?1:0;
      if(center)uniforms.parkedCenter.value.copy(center);
      for(const material of materials){material.envMap=texture;material.needsUpdate=true;}
    }
    function update(station) {
      const bounce=atlas.live?.bounce;
      uniforms.passLoaded.value=bounce?1:0;
      const f = T.MathUtils.clamp(station / grid.spacing, 0, grid.count - 1);
      const first = Math.min(grid.count - 2, Math.floor(f));
      uniforms.passBlend.value = T.MathUtils.smoothstep(f - first, 0, 1);
      if(bounce){
        const t=uniforms.passBlend.value;
        uniforms.passDiffuseLight.value.forEach((v,axis)=>{
          const j=first*18+axis*3;
          v.set(T.MathUtils.lerp(bounce[j],bounce[j+18],t),T.MathUtils.lerp(bounce[j+1],bounce[j+19],t),
            T.MathUtils.lerp(bounce[j+2],bounce[j+20],t));
        });
      }
      const center=course.sample(station);
      uniforms.passCenter.value.set(center.x,center.y+1.3,center.z);
      if (previous === first) return;
      previous = first;
      for (let i = 0; i < 2; i++) {
        const k = first + i;
        uniforms.passTiles.value[i].set(k % grid.columns, Math.floor(k / grid.columns));
      }
    }
    function setNight(value){
      stage(value);
      setParked(null);
    }
    return {setParked,setNight,update,whenReady:()=>atlas.live?.ready};
  }

  // A parked car can afford a higher-resolution capture at its actual glass
  // height. Reuse the filtered cube for every orbit angle and subsequent visit.
  function captureParked(world,center){
    const {renderer,scene,sky,rig,wetRoad}=world,shadow=renderer.shadowMap;
    if(!TougeLighting.canFilterHDR(renderer))return null;
    // Resolve fine branches and the skyline on the parked glass at close zoom.
    // Driving uses the pass atlas. Only the walkaround allocates this capture.
    const size=innerWidth<760?128:renderer.domElement.width>=1350&&renderer.capabilities.maxTextureSize>=2048?512:256;
    const cube=new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,minFilter:T.LinearFilter});
    const eye=new T.CubeCamera(.15,2350,cube),filter=new T.PMREMGenerator(renderer);
    const target=renderer.getRenderTarget(),skyAt=sky.position.clone(),sun=sky.material.uniforms.radiance;
    const oldAuto=shadow.autoUpdate,oldWet=wetRoad.uniforms.wetReady.value,oldSun=sun.value;
    const visible=world.groundPatches.map(p=>p.mesh.visible),rigVisible=rig.visible;
    const hiddenBody=[];
    try{
      eye.position.copy(center);sky.position.copy(center);sun.value=1;
      if(world.course.night){
        // The body must be absent from its own capture, but its headlamps
        // still illuminate the tarmac and foliage reflected in the glass.
        rig.traverse(obj=>{if(obj.isMesh && obj.visible){hiddenBody.push(obj);obj.visible=false;}});
      }else rig.visible=false;
      world.groundPatches.forEach(p=>{p.mesh.visible=false;});wetRoad.uniforms.wetReady.value=0;
      shadow.autoUpdate=false;shadow.needsUpdate=true;
      eye.update(renderer,scene);
      return filter.fromCubemap(cube.texture);
    }finally{
      rig.visible=rigVisible;for(const mesh of hiddenBody)mesh.visible=true;
      world.groundPatches.forEach((p,i)=>{p.mesh.visible=visible[i];});
      sun.value=oldSun;sky.position.copy(skyAt);wetRoad.uniforms.wetReady.value=oldWet;
      renderer.setRenderTarget(target);shadow.autoUpdate=oldAuto;shadow.needsUpdate=true;cube.dispose();filter.dispose();
    }
  }
  // One rear-facing camera feeds both convex door mirrors and the flat
  // interior glass. No extra scene render in chase, bonnet or the garage.
  class RearView {
    constructor(){
      this.eye=new T.PerspectiveCamera(2*T.MathUtils.radToDeg(Math.atan(.3)),3,.18,2350);
      this.eye.userData.tougeReflectionPass=true;
      this.eye.userData.tougeMirrorProbe=true;
      this.aim=new T.Vector3();this.sphere=new T.Sphere();
      this.frustum=new T.Frustum();this.matrix=new T.Matrix4();
      this.previousInverse=new T.Matrix4();this.lastPos=new T.Vector3();
      this.last=-Infinity;this.frames=0;
    }
    dispose(){this.target?.dispose();}
    update(world,cockpit,cut,busy){
      const {renderer,car,camera,film,sky,wetRoad,elapsed}=world;
      const pane=world.mirrors;
      if(!pane)return false;
      const state=pane.material.userData.rearView;
      state.rearLive.value=0;
      if(!cockpit || renderer.getRenderTarget() || film.stats.quality===0 || wetRoad.useSmallTarget)return false;
      camera.updateMatrixWorld();
      this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      let seen=false;
      for(const lens of pane.userData.panes){
        if(this.frustum.intersectsSphere(this.sphere.copy(lens).applyMatrix4(car.body.matrixWorld))){
          seen=true;break;
        }
      }
      if(!seen)return false;
      const eye=this.eye;
      car.body.localToWorld(eye.position.set(0,car.driver.position.y+1.1,2.40));
      car.body.localToWorld(this.aim.set(0,car.driver.position.y+.34,12.4));
      eye.lookAt(this.aim);eye.updateMatrixWorld(true);
      const small=film.coarse || film.stats.quality<2 || world.scale<.83;
      const dist2=this.lastPos.distanceToSquared(eye.position);
      const stale=cut || elapsed-this.last>.45 || dist2>16;
      const interval=dist2<.0025?.25:small?.092:.049;
      const redraw=stale || (!busy && elapsed-this.last>=interval);
      if(redraw){
        if(!this.target){
          const h=small?80:144;
          this.target=new T.WebGLRenderTarget(3*h,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,
            type:TougeLighting.canFilterHDR(renderer)?T.HalfFloatType:T.UnsignedByteType});
          this.target.texture.colorSpace=T.LinearSRGBColorSpace;
          this.target.texture.name='Road behind';
        }
        const shadow=renderer.shadowMap,auto=shadow.autoUpdate,dirty=shadow.needsUpdate;
        const wet=wetRoad.uniforms.wetReady,ready=wet.value;
        try{
          // Keep the rig lights in the scene so this is the same shader
          // set as the forward view. The lens starts behind the bumper.
          shadow.autoUpdate=false;shadow.needsUpdate=false;wet.value=0;
          sky.position.copy(eye.position);pane.material.visible=false;
          renderer.setRenderTarget(this.target);renderer.render(world.scene,eye);
        }finally{
          renderer.setRenderTarget(null);pane.material.visible=true;
          sky.position.copy(camera.position);wet.value=ready;
          shadow.autoUpdate=auto;shadow.needsUpdate=dirty;
        }
        this.last=elapsed;this.frames++;
        this.lastPos.copy(eye.position);this.previousInverse.copy(eye.matrixWorldInverse);
      }
      state.rearTurn.value.setFromMatrix4(this.matrix.multiplyMatrices(this.previousInverse,eye.matrixWorld));
      state.roadBehind.value=this.target.texture;
      state.rearLive.value=1;
      return redraw;
    }
  }
  window.TougePassReflections = {layout, install, captureParked, RearView};
})();
