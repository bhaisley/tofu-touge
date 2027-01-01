// Shared, scale-aware surface detail. Maps carry tangent XY plus roughness
// in B. A single mip-filtered lookup serves base coat and clear resin.
(() => {
  'use strict';
  const T=THREE,library=new Map();
  function detail(name) {
    if(library.has(name))return library.get(name);
    const file=name+'-detail.webp';
    const map=new T.TextureLoader().load(window.TougeArtURLs?.[file]||'assets/art/'+file);
    map.name=name+' · tangent XY / roughness';
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.colorSpace=T.NoColorSpace;map.anisotropy=4;
    library.set(name,map);
    return map;
  }
  // Where the finish is applied to a batched shell or fastener instead of
  // a UV island, a continuous bias-cut projection prevents panel seams.
  function surface(m,name,relief,variation,scale=0,emission=1) {
    if(m.userData.tougeSurface || !m.isMeshStandardMaterial || m.normalMap)return m;
    m.userData.tougeSurface=name;
    const ownRoughness=!!m.roughnessMap;
    m.normalMap=detail(name);
    if(!ownRoughness)m.roughnessMap=m.normalMap;
    // Keep moulded lettering, cast grain and authored tyre tread relief
    // under the new high-frequency material layer.
    m.normalScale.setScalar(relief);
    const prepare=m.onBeforeCompile,prior=m.customProgramCacheKey();
    const profile={value:new T.Vector3(variation,scale,emission)};
    m.onBeforeCompile=(s,renderer)=>{
      prepare.call(m,s,renderer);
      s.uniforms.microSurface=profile;
      s.vertexShader='uniform vec3 microSurface;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
        if(microSurface.y>0.){
          vNormalMapUv=vec2(dot(position,vec3(.763,.096,.639)),
                            dot(position,vec3(-.373,.868,.316)))*microSurface.y;
        }else vNormalMapUv=uv*(-microSurface.y);`);
      s.fragmentShader='uniform vec3 microSurface;\n'+s.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          vec3 micro=texture2D(normalMap,vNormalMapUv).rgb;
          ${ownRoughness?'#include <roughnessmap_fragment>':'float roughnessFactor=roughness;'}
          roughnessFactor=clamp(roughnessFactor*(1.+(micro.b-.5)*microSurface.x),.025,1.);`)
        .replace('#include <normal_fragment_maps>',`
          vec2 slopeXY=(micro.rg*2.-1.)*normalScale;
          normal=normalize(tbn*vec3(slopeXY,sqrt(max(.01,1.-dot(slopeXY,slopeXY)))));
          #ifdef USE_BUMPMAP
            normal=perturbNormalArb(-vViewPosition,normal,dHdxy_fwd(),faceDirection);
          #endif`)
        .replace('#include <clearcoat_normal_fragment_maps>',`
          #ifdef USE_CLEARCOAT
            clearcoatNormal=normalize(mix(clearcoatNormal,normal,.61));
          #endif`)
        .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
          #ifdef USE_CLEARCOAT
            float resin=1.+(micro.b-.5)*microSurface.x*.55;
            material.clearcoatRoughness=clamp(material.clearcoatRoughness*resin,.0525,1.);
          #endif`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance*=microSurface.z;`);
    };
    m.customProgramCacheKey=()=>prior+(ownRoughness?'|micro-layer':'|micro');
    return m;
  }

  // Actual coordinates of each car's recessed number plate and rear clusters,
  // in metres in the sprung chassis. Soft local lighting on nearby panels
  // avoids adding six moving point lights to every forest fragment.
  // plate centre Y, Z, tail X, Y, Z, half-length of the lit bar
  const clusters={
    neo86:[.670,2.095,.71,.749,2.08,.122],
    ae86:[.569,2.051,.481,.597,2.045,.114],
    fd3s:[.300,2.090,.562,.698,1.986,.088],
    fc3s:[.587,2.075,.502,.599,2.057,.101],
    gc8:[.378,2.103,.576,.744,2.074,.146],
    bnr32:[.380,2.228,.566,.647,2.160,.130]
  };
  function panelLight(material,lamps,marks){
    const prepare=material.onBeforeCompile,prior=material.customProgramCacheKey();
    material.onBeforeCompile=(s,renderer)=>{
      prepare.call(material,s,renderer);
      Object.assign(s.uniforms,lamps);
      const pos='varying vec3 panelPosition;\n';
      s.vertexShader=pos+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n panelPosition=position;');
      s.fragmentShader=pos+'uniform vec4 cluster; uniform vec2 platePos,lampPower;\n'+s.fragmentShader
        .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          if(panelPosition.z>1.65){
            vec3 t=panelPosition;
            t.x=abs(t.x);
            vec3 e=vec3(0.);
            if(lampPower.x>.5 && t.x<.34){
              // Two small bulbs recessed in the lip, aimed down the plate.
              vec3 a=vec3(t.x-.095,platePos.x+.102-t.y,platePos.y+.032-t.z);
              float fall=smoothstep(-.005,.03,a.y)*(1.-smoothstep(.178,.243,a.y));
              float flux=.0064/(.005+dot(a,a));
              a.x+=.19;
              flux+=.0064/(.005+dot(a,a));
              e=vec3(.54,.53,.49)*flux*fall*(1.-smoothstep(.178,.34,t.x));
            }
            ${marks?'':`
              vec3 r=t-cluster.xyz;
              r.x=max(abs(r.x)-cluster.w,0.);
              float tail=.005/(.005+dot(r,r));
              e+=vec3(1.,.016,.006)*lampPower.y*tail*tail;`}
            reflectedLight.indirectDiffuse+=material.diffuseColor*e;
          }`);
    };
    material.customProgramCacheKey=()=>prior+(marks?'|reg-light':'|lamp-bounce');
  }

  function coachwork(car,id) {
    const [y,z,xLamp,yLamp,zLamp,width]=clusters[id];
    const lamps={platePos:{value:new T.Vector2(y,z)},cluster:{value:new T.Vector4(xLamp,yLamp,zLamp,width)},
      lampPower:{value:new T.Vector2(0,0)}};
    car.updateLightSpill=(night,brake)=>{
      lamps.lampPower.value.set(night?1:0,(night?.146:.007)+.39*brake);
    };
    const seen=new Set();
    car.group.traverse(mesh=>{
      const m=mesh.material,key=mesh.name;
      if(!mesh.isMesh || !m.isMeshStandardMaterial || seen.has(m))return;
      seen.add(m);
      // The NEO86's wraparound LEDs already have a four-point light guide.
      if(key==='marks' || (id!=='neo86' && /^(paint|satin|blackTrim|trim)$/.test(key)))
        panelLight(m,lamps,key==='marks');
      if(m.userData.rearView){surface(m,'lacquer',.001,.09,3.4);return;}
      if(m.userData.lacquer){
        const mica=id==='bnr32' || id==='gc8';
        // A lightly metallic base below a dielectric, untinted clear film.
        m.metalness=Math.min(m.metalness,mica?.22:.09);
        m.clearcoatRoughness=T.MathUtils.clamp(m.clearcoatRoughness,.062,.118);
        m.roughness=Math.max(m.roughness,mica?.26:.205);
        surface(m,'lacquer',mica?.024:.016,.63,5.9);
      }else if(/tail|head|^brake$|stopLamp|reverseLens|markerLens|amber|fog/i.test(key)){
        // Radiance goes into the HDR pass. Brake modulation is still driven
        // by the original simulation, never by screen brightness.
        const gain=/tail|^brake$|stopLamp/i.test(key)?2.7:/head/i.test(key)?1.72:1.31;
        const round=key==='tail'&&(id==='fc3s'||id==='bnr32');
        const fluted=key==='head'||key==='markerLens'||key==='amber'||key==='reverseLens'||key==='tail';
        if(round)surface(m,'fresnel',.27,.71,-1,gain);
        else if(fluted && ['fd3s','fc3s','gc8','bnr32'].includes(id))
          surface(m,'fluted',key==='head'?.43:.18,.78,-1,gain);
        else surface(m,'lacquer',.012,.38,8,gain);
      }else if(/glass|lens|optic|cover/i.test(key)){
        surface(m,'lacquer',.003,.20,2.4);
      }else if(/tire|rubber|sidewall/i.test(key)){
        m.roughness=Math.min(m.roughness,.775);
        surface(m,'compound',.215,.55,6.8);
      }else if(/wheel|rim|brakeSteel|metal|chrome|caliper|^cap$/i.test(key)){
        m.envMapIntensity=Math.max(m.envMapIntensity,/wheel|rim/.test(key)?1.28:1.08);
        surface(m,'cast',key==='chrome'?.016:.064,.56,5.8);
      }else if(/cloth|interior|seat/i.test(key)){
        surface(m,'weave',.195,.43,8.25);
      }else if(/satin|marks/i.test(key)){
        surface(m,'lacquer',.035,.54,4.7);
      }else surface(m,'compound',.106,.47,6.);
    });
  }
  // UV layout of the four road engineering finishes is measured in metres.
  const engineering={
    steel:['roadside-zinc',.15,.68,-1/.77],concrete:['roadside-concrete',.55,.38,-1/1.32],
    timber:['roadside-cedar',.43,.44,-1/1.48],tile:['roadside-ceramic',.17,.76,-1/.91],
    farSteel:['cast',.076,.55,2.2],hardware:['cast',.09,.51,3],
    signs:['lacquer',.041,.47,3.45],pane:['lacquer',.005,.19,1.8],
    solid:['compound',.115,.3,1.9]
  };
  function roadside(materials){
    for(const [key,profile] of Object.entries(engineering))surface(materials[key],...profile);
  }
  const organic={
    wood:['haruna-bark',.58,.44,-1],plant:['haruna-understory',.38,.34,-1],
    thicket:['haruna-thickets',.36,.34,-1],bough:['haruna-boughs',.39,.45,-1],
    grass:['haruna-grasses',.28,.40,-1],blades:['compound',.065,.32,4]
  };
  function canopy(material,kind){
    return surface(material,...organic[kind]);
  }
  function releaseMaps(){for(const map of library.values())map.dispose();}
  window.TougeFinish={releaseMaps,surface,coachwork,roadside,canopy};
})();
