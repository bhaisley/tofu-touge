// What each scanned surface looks like on these two mountains: tint, moisture,
// growth and wear. TougeSurfaces decides where texels come from; this file
// decides what they mean. Patterns here are analytic and need no texture.
(() => {
  'use strict';
  const T=THREE,build=(...a)=>TougeSurfaces.material(...a);

  function terrain(surfaces,sky,extra={}){
    const fuji=!!sky.userData.fuji,names=['panorama','ready','night','moonlight','skyOrigin',...(fuji?['lakeMap','lakeTime']:[])];
    const uniforms=Object.fromEntries(names.map(n=>[n,sky.material.uniforms[n]]));
    return build(surfaces,'terrain',{
      name:fuji?'Mikuni hillside':'Haruna hillside',key:fuji?'Mikuni':'Haruna',vertexColors:true,uniforms,pars:sky.userData.horizonSource,...extra,
      color:`
        if(sLayer==4){
          // Water leaves dark runs down the face; lichen settles on the crowns.
          float seep=noiseD(vec2(passLand.x+passLand.z,passLand.y*.16)*1.3).x;
          diffuseColor.rgb=scan.albedo*vec3(.95,.96,.93)*vColor*mix(.74,1.16,smoothstep(.2,.75,seep))*mix(.78,1.2,scan.height);
        }else if(sLayer==5){
          float straw=smoothstep(.25,.82,1.-landColony.x+.28*(landColony.y-.52));
          // Tussocks: light catches their crowns and the ground between stays dark.
          vec3 tuft=noiseD(passLand.xz*2.3+3.),blade=noiseD(mat2(.8,-.6,.6,.8)*passLand.xz*7.1);
          float clump=octave(2.3,sMetre),fine=octave(7.1,sMetre)*.6;
          float field=clamp(.60+.52*noiseD(passLand.xz*.19+11.).x+.56*clump*(tuft.x-.5)+.56*fine*(blade.x-.5)+.28*smoothstep(.3,.7,landColony.y),.5,1.52);
          straw=clamp(straw+.9*clump*(tuft.x-.55)+.5*fine*(blade.x-.5),0.,1.);
          scan.slope-=clump*tuft.yz*.20+fine*mat2(.8,.6,-.6,.8)*blade.yz*.16;
          diffuseColor.rgb=scan.albedo*mix(vec3(.74,1.12,.83),vec3(1.03,.97,.78),straw)*mix(.82,1.14,landColony.y)*field${fuji?'*vec3(1.03,.93,.77)':''};
          diffuseColor.rgb*=meadowTint(vColor,1.)*mix(.82,1.22,scan.height);
        }else diffuseColor.rgb=scan.albedo*vColor*mix(.82,1.2,scan.height);`,
      roughness:fuji?'max(.82,scan.rough)':'max(.3,scan.rough)',relief:'.95',
      after:{
        ...(fuji?{'#include <lights_fragment_end>':`#include <lights_fragment_end>
          // Dry susuki and volcanic soil scatter the grazing sun.
          reflectedLight.directSpecular*=.18;reflectedLight.indirectSpecular*=.26;`}:{}),
        '#include <fog_fragment>':`#include <fog_fragment>
          float rangeM=length(passLand-cameraPosition);
          float atmosphericBlend=max(passRim,.50*smoothstep(225.,520.,rangeM));
          ${fuji?'atmosphericBlend=max(atmosphericBlend,mikuniHaze(rangeM));':''}
          if(atmosphericBlend>.001){
            vec3 distant=horizonColor(normalize(passLand-cameraPosition));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(distant,1.)).rgb,atmosphericBlend);
          }`
      }
    });
  }

  function shoulder(surfaces){
    return build(surfaces,'shoulder',{
      name:'Compacted aggregate and soil',vertexColors:true,envMapIntensity:.52,
      color:`
        vec3 ground=scan.albedo*mix(.78,1.2,scan.height);sCavity=mix(1.,sCavity,.62);
        if(sLayer==5)ground*=mix(.82,1.14,landColony.y)*meadowTint(vergeTint,1.)*vec3(.88,1.05,.8);
        else ground*=sLayer==2?vergeTint:vColor*1.45;
        // Run-off darkens the low line between the tarmac and the bank.
        float damp=smoothstep(.34,.7,noiseD(vergeRoad*vec2(.9,.16)+3.).x)*(1.-smoothstep(5.,7.2,abs(vergeRoad.x)));
        diffuseColor.rgb=ground*mix(1.,.62,damp*(1.-.5*scan.height));`,
      roughness:'mix(scan.rough,.42,damp*(1.-scan.height)*.8)'
    });
  }

  function pavement(surfaces,wet,shader){
    return build(surfaces,'road',{
      name:'Rain-darkened aggregate and road paint',envMapIntensity:.72,uniforms:wet,pars:shader.uniforms+`
        // Distance to a wandering contour, from the noise's exact gradient:
        // a crack of constant width at any magnification.
        float crackLine(vec2 p,float frequency,float width,out vec2 away){
          vec3 n=noiseD(p*frequency);vec2 g=n.yz*frequency;float slope=max(length(g),.02*frequency);
          away=g/slope*sign(n.x-.5);
          float d=abs(n.x-.5)/slope,w=max(width,sMetre);
          return (1.-smoothstep(w*.35,w,d))*min(1.,width/w);
        }`,
      color:`diffuseColor.rgb=scan.albedo;float stoneHeight=scan.height,crack=0.;
        if(surfMarch.z>.5){
          // Bitumen and crushed stone below the eight-thousand-pixel scan.
          if(sMetre<.0032&&surfMarch.w>.5){
            float near=octave(96.,sMetre);vec4 chip=aggregate(roadMetres*96.);
            // Crushed stone is graded: some chips stand proud, others are
            // buried in binder and leave only the bitumen between them.
            float size=mix(.12,.60,chip.w*chip.w*.6+chip.w*.4),proud=smoothstep(.15,.6,chip.w);
            float stone=(1.-smoothstep(size*.55,size,chip.x))*proud,tint=fract(chip.w*17.3);
            diffuseColor.rgb*=mix(1.,mix(.84,.86+.44*tint,stone),near*.7);
            scan.slope-=chip.yz*smoothstep(size*.3,size*.75,chip.x)*(1.-smoothstep(size*.8,size*1.2,chip.x))*proud*.34*near;
            stoneHeight=clamp(stoneHeight+(stone-.4)*.30*near,0.,1.);
          }
          // Frost cracks wander across the lane where the base has settled.
          if(sMetre<.03){
            vec2 away,also;vec2 warp=roadMetres+vec2(noiseD(roadMetres*2.3).x,noiseD(roadMetres*2.1+9.).x)*.34;
            float aged=smoothstep(.56,.74,noiseD(roadMetres*vec2(.21,.083)+4.).x);
            if(aged>.01){
              crack=crackLine(warp,.47,.0052,away);float branch=crackLine(warp+17.,1.31,.0032,also)*smoothstep(.45,.7,noiseD(roadMetres*.7).x);
              away=branch>crack?also:away;crack=max(crack,branch)*aged*(1.-smoothstep(.016,.03,sMetre));
              scan.slope+=away*crack*.5;stoneHeight*=1.-.8*crack;sCavity*=1.-.6*crack;
            }
          }
        }
        ${shader.surface('vec3 stoneData=vec3(clamp(scan.slope,-1.,1.)*.5+.5,scan.rough);',`
          // Water finds its level: it joins between the stones first, and the
          // tallest aggregate stands out of the film at the edge of a puddle.
          float level=pool*1.5+water*.16;
          pool=clamp(pool*.45+.62*smoothstep(-.10,.16,level-stoneHeight*.82)*smoothstep(0.,.3,pool),0.,1.);
          film=clamp(.042+water*.30*mix(1.25,.72,stoneHeight)+pool*.68+crack*.2,0.,1.);
          diffuseColor.rgb*=1.-.62*crack*(1.-pool);
          // A wet film hides the smallest shadows along with the texture.
          sCavity=mix(sCavity,1.,pool*.8);`)}`,
      roughness:'1.0',relief:'.9*microRelief',
      after:{'float roughnessFactor=clamp(1.0,.05,1.);':shader.roughness,'#include <opaque_fragment>':shader.mirror}
    });
  }

  function masonry(surfaces){
    return build(surfaces,'masonry',{
      name:'Mossy retaining stone',vertexColors:true,side:T.DoubleSide,
      color:`
        // Rain washes lime down the face and feeds moss in the joints.
        float run=noiseD(vec2(wallUV.x*6.1,wallUV.y*.8)).x*.6+noiseD(vec2(wallUV.x*17.,wallUV.y*1.7+4.)).x*.4;
        float growth=smoothstep(.42,.8,noiseD(wallUV*1.9+8.).x*.7+noiseD(wallUV*7.3).x*.3+(scan.height-.5)*.35);
        float lime=smoothstep(.62,.86,run)*(1.-growth);
        diffuseColor.rgb=scan.albedo*mix(.94,1.3,smoothstep(.25,.7,run));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,.98,.52)+vec3(.003,.006,.001),growth*.62);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.335,.30),lime*.16)*vColor*1.18;`,
      roughness:'mix(scan.rough*.94,.97,growth*.6)',relief:'1.'
    });
  }

  function structure(surfaces,uvMetres=1,tint=1){
    const m=build(surfaces,'structure',{
      name:'Weathered concrete and cut stone',vertexColors:true,side:T.DoubleSide,key:String(tint),uniforms:{uvMetres:{value:uvMetres}},
      color:`
        // Soot and algae collect under ledges; the crowns weather pale.
        float stain=noiseD(vec2(castWorld.x+castWorld.z,castWorld.y*.24)*2.7).x*.6+noiseD(castUV*6.3).x*.4;
        float algae=smoothstep(.52,.78,noiseD(castWorld.xz*.9+castWorld.y*.7).x*.72+noiseD(castUV*9.).x*.28)*smoothstep(-.4,.4,castUp.y);
        vec3 body=scan.albedo*vec3(2.02,2.22,3.0)*mix(.70,1.12,smoothstep(.22,.68,stain))*mix(.8,1.08,scan.height);
        diffuseColor.rgb=mix(body,body*vec3(.68,.78,.52),algae*.36)*vColor*${tint.toFixed(3)};`,
      roughness:'scan.rough*.98'
    });
    m.userData.uvMetres=uvMetres;return m;
  }

  function rock(surfaces){
    return build(surfaces,'rock',{
      name:'Fractured volcanic rock',vertexColors:true,envMapIntensity:.55,
      color:`
        vec3 up=normalize(rockUp);
        // Andesite weathers in bands; lichen and moss take the faces that hold water.
        float band=noiseD(vec2(rockWorld.y*2.6+noiseD(rockWorld.xz*.7).x*1.8,dot(rockWorld.xz,vec2(.13,.09)))).x;
        float patchy=noiseD(rockUV*4.7).x*.55+noiseD(rockUV*17.3+5.).x*.3+noiseD(rockUV*61.).x*.15*octave(61./2.7,sMetre)+.075*(1.-octave(61./2.7,sMetre));
        float lichen=smoothstep(.55,.68,patchy)*smoothstep(-.1,.5,up.y);
        float moss=smoothstep(.45,.72,noiseD(rockWorld.xz*1.1+2.).x*.7+up.y*.34+(.5-scan.height)*.3);
        diffuseColor.rgb=scan.albedo*mix(vec3(.74,.75,.77),vec3(1.14,1.08,1.),band)*mix(.74,1.2,scan.height);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.44,.35),lichen*.34);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.10,.028)*(.6+.9*scan.height),moss*.72)*vColor*1.1;`,
      roughness:'mix(scan.rough,.95,max(moss,lichen*.5))*.97'
    });
  }
  window.TougeGround={structure,terrain,shoulder,pavement,masonry,rock};
})();
