/* 1983 Toyota Sprinter Trueno GT-APEX liftback. Metres, nose toward -Z. */
(() => {
  'use strict';

  const {GeometryBatch,box,rod,tube,texture,laminatedGlass,staged}=window.TougeCarGeometry;
  const TAU = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const minus = (a, b) => a.map((v, i) => v - b[i]);
  const plus = (a, b) => a.map((v, i) => v + b[i]);
  const scale = (v, k) => v.map(x => x * k);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = v => scale(v, 1 / (Math.hypot(...v) || 1));
  const quadUV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const right = [1, 0, 0], up = [0, 1, 0];
  const down = [0, -1, 0], rear = [0, 0, 1], front = [0, 0, -1];
  const white = 0xf0f0e8, graphite = 0x25272a, rubber = 0x15181a;
  // Toyota/JAF A-5275. Overhangs of .835 / .970 m meet the bumper faces.
  const frontAxle = -1.269, rearAxle = 1.131, tireRadius = .2888;
  const frontTrack = 1.355 / 2, rearTrack = 1.345 / 2;
  const hatchFoot=1.906;

  function sample(stations, z) {
    for (let i = 1; i < stations.length; i++) {
      const [last, now] = [stations[i - 1], stations[i]];
      if (z <= now[0]) return mix(last[1], now[1], clamp((z - last[0]) / (now[0] - last[0]), 0, 1));
    }
    return stations[stations.length - 1][1];
  }

  const atlasWidth = 1024, atlasHeight = 512;
  const areas = {
    plate: [8, 8, 342, 168], door: [6, 194, 1012, 119],
    tailBadge: [385, 8, 606, 90], apex: [390, 106, 594, 64], noseBadge: [10, 348, 448, 98],
    maker:[486,347,212,62],dash:[712,333,306,153]
  };
  function atlasUV(name) {
    const [x, y, w, h] = areas[name];
    return quadUV.map(([a, v]) => [(x + a * w) / atlasWidth, 1 - (y + (1 - v) * h) / atlasHeight]);
  }
  function decals() {
    return texture(atlasWidth, atlasHeight, ctx => {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const [x, y, w, h] = areas.plate;
      ctx.fillStyle = '#e9eddd'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#a8aea3'; ctx.lineWidth = 5;
      ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
      ctx.fillStyle = '#244739';
      ctx.font = 'bold 40px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
      ctx.fillText('群馬 55', x + w * 0.5, y + 37);
      ctx.font = 'bold 33px "Hiragino Kaku Gothic ProN",sans-serif';
      ctx.fillText('お', x + 30, y + 108);
      ctx.font = 'bold 78px "Arial Narrow","Helvetica Neue",sans-serif';
      ctx.fillText('13-954', x + 196, y + 113, 260);
      for (const bx of [x + 27, x + w - 27]) {
        ctx.fillStyle = '#7e857c'; ctx.beginPath(); ctx.arc(bx, y + 18, 6, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d6dbcf'; ctx.fillRect(bx - 3, y + 16, 6, 2);
      }
      const japanese = '"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP",sans-serif';
      ctx.fillStyle = '#1b1c1d'; ctx.textAlign = 'left';
      ctx.font = '900 90px ' + japanese;
      const main = '藤原とうふ店';
      const mainWidth = ctx.measureText(main).width;
      ctx.save(); ctx.translate(12, 257); ctx.scale(1.19, 1);
      ctx.fillText(main, 0, 0);
      ctx.font = 'bold 60px ' + japanese;
      ctx.fillText('（自家用）', mainWidth + 5, 2);
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#171b1c';
      ctx.font = 'italic 700 67px "Arial Narrow",Arial,sans-serif';
      ctx.fillText('TRUENO', 688, 57, 555);
      ctx.textAlign='left'; ctx.font='italic bold 52px Arial,sans-serif';
      ctx.fillText('APEX',398,142);ctx.font='bold 28px Arial,sans-serif';ctx.fillText('TWIN CAM 16',559,148);
      ctx.textAlign='center';ctx.fillStyle = '#e1ded2'; ctx.font = 'bold 77px "Arial Narrow",Arial,sans-serif';
      ctx.fillText('TRUENO', 231, 396, 395);
      ctx.font='bold 42px "Arial Narrow",Arial,sans-serif';ctx.fillText('TOYOTA',592,378,196);
      // Silk-screened analogue instruments in the right-hand binnacle.
      ctx.fillStyle='#17191b';ctx.fillRect(712,333,306,153);ctx.lineCap='round';
      for(const [cx,scale] of [[785,8],[938,180]]){
        const cy=411,r=55;
        for(let i=0;i<=40;i++){
          const a=(.78+1.45*i/40)*Math.PI;
          ctx.strokeStyle=i>33&&scale===8?'#de674e':'#e9e2cd';
          ctx.lineWidth=i%5?1.25:2.5;const length=i%5?4:8;
          ctx.beginPath();ctx.moveTo(cx+r*Math.cos(a),cy+r*Math.sin(a));
          ctx.lineTo(cx+(r-length)*Math.cos(a),cy+(r-length)*Math.sin(a));ctx.stroke();
          if(i%5===0){ctx.fillStyle=ctx.strokeStyle;ctx.font='10px Arial';ctx.fillText(String(Math.round(i*scale/40)),cx+(r-14)*Math.cos(a),cy+(r-14)*Math.sin(a));}
        }
        ctx.strokeStyle='#e57847';ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx-33,cy+21);ctx.stroke();
        ctx.fillStyle='#a2a298';ctx.beginPath();ctx.arc(cx,cy,3.4,0,TAU);ctx.fill();
      }
    });
  }

  function heatedHatch() {
    return texture(512, 256, (ctx, w, h) => {
      ctx.strokeStyle = 'rgba(153,99,66,.83)'; ctx.lineWidth = .49;
      for (let i = 0; i < 12; i++) {
        const sy = 31 + i * 18;
        ctx.beginPath(); ctx.moveTo(14, sy); ctx.quadraticCurveTo(w / 2, sy + 1.4, w - 14, sy); ctx.stroke();
      }
      ctx.lineWidth = 1.05;
      for (const sx of [14, w-14]) { ctx.beginPath(); ctx.moveTo(sx,31); ctx.lineTo(sx,229); ctx.stroke(); }
    });
  }

  function sealedBeam() {
    return texture(384,224,(ctx,w,h)=>{
      const reflector=ctx.createRadialGradient(w*.5,h*.51,3,w*.5,h*.51,w*.69);
      reflector.addColorStop(0,'#e1ddcd');reflector.addColorStop(1,'#686965');
      ctx.fillStyle=reflector;ctx.fillRect(0,0,w,h);
      for(let y=4;y<h-4;y+=8){
        ctx.fillStyle='rgba(122,120,101,.29)';ctx.fillRect(0,y,w,2.7);
        ctx.fillStyle='rgba(255,243,213,.22)';ctx.fillRect(0,y+3,w,1.3);
      }
      for(let x=2;x<w;x+=12){
        ctx.fillStyle='rgba(80,81,81,.21)';ctx.fillRect(x,4,2,h-8);
      }
      // The domed sealed beam has a bright filament and pressed spreading
      // flutes. The reflector can still be read around the filament at night.
      const vane=13;
      for(let i=0;i<29;i++){
        const x=i*vane,fringe=ctx.createLinearGradient(x,0,x+vane,0);
        fringe.addColorStop(0,'rgba(42,45,46,.49)');fringe.addColorStop(.30,'rgba(255,255,241,.02)');
        fringe.addColorStop(.73,'rgba(255,255,241,.32)');fringe.addColorStop(1,'rgba(39,40,41,.16)');
        ctx.fillStyle=fringe;const y=20+10*Math.cos(i*.43);ctx.fillRect(x,y,vane,h-y-15);
      }
      ctx.save();ctx.translate(w*.5,h*.51);ctx.scale(1,.72);
      const core=ctx.createRadialGradient(0,0,2,0,0,w*.28);
      core.addColorStop(0,'#fffdef');core.addColorStop(.15,'#fff7db');
      core.addColorStop(.39,'rgba(252,240,192,.55)');core.addColorStop(1,'rgba(250,236,193,0)');
      ctx.fillStyle=core;ctx.fillRect(-w*.29,-w*.29,w*.58,w*.58);ctx.restore();
      ctx.strokeStyle='rgba(36,39,40,.77)';ctx.lineWidth=7;ctx.strokeRect(4,4,w-8,h-8);
      ctx.strokeStyle='rgba(247,245,225,.65)';ctx.lineWidth=2;ctx.strokeRect(11,10,w-22,h-20);
      const shade = ctx.createLinearGradient(0, 0, 0, h);
      shade.addColorStop(0, 'rgba(0,0,0,0.46)'); shade.addColorStop(0.15, 'rgba(0,0,0,0)');
      shade.addColorStop(0.82, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
    });
  }

  // Silvered bowl seen through pressed glass. Broad facets pick up the
  // darker horizon, with much finer vertical prisms in front. The separate
  // sealed-beam map still drives the warm filament when the lights are on.
  function reflectorGlass(sealed){
    return texture(384,224,(ctx,w,h)=>{
      const gradient=(x0,y0,x1,y1,stops)=>{
        const g=ctx.createLinearGradient(x0,y0,x1,y1);
        for(const [t,color] of stops)g.addColorStop(t,color);
        return g;
      };
      ctx.fillStyle='#d1d8db';ctx.fillRect(0,0,w,h);
      const segments=sealed?12:17;
      for(let i=0;i<segments;i++){
        const x=i*w/segments,step=w/segments,lean=(i+.5)/segments-.5;
        const horizon=.45+.087*Math.cos(6*lean)+.045*Math.sin(i*4.3);
        ctx.fillStyle=gradient(x,0,x+step*lean*.64,h,[
          [0,'#454f58'],[.07,'#dfe7eb'],[.17,'#fffefa'],[.26,'#b4c2cb'],
          [horizon-.095,i%3?'#e7eeee':'#a0a8aa'],[horizon-.04,'#68747b'],
          [horizon,'#45484b'],[horizon+.035,'#a6b6bf'],[horizon+.10,'#fcfefb'],
          [.738,'#c5cdd5'],[.85,'#fffefa'],[1,'#797f82']
        ]);
        ctx.fillRect(x,0,step+1,h);
        ctx.fillStyle='rgba(251,253,255,.54)';ctx.fillRect(x+step*.14,0,2,h);
        ctx.fillStyle='rgba(48,60,65,.34)';ctx.fillRect(x+step*.92,0,2,h);
      }
      ctx.save();ctx.translate(w*.5,h*.52);
      const r=sealed?35:24,cap=ctx.createRadialGradient(-r*.28,-r*.29,1,0,0,r);
      for(const [p,col] of [[0,'#fffdf2'],[.27,'#dcddda'],[.6,'#9ba2a7'],[.84,'#555c62'],[.91,'#e5ebee'],[1,'#707678']])cap.addColorStop(p,col);
      ctx.fillStyle=cap;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
      ctx.strokeStyle='rgba(232,239,239,.48)';ctx.lineWidth=3;
      for(let i=0;i<4;i++){
        ctx.beginPath();ctx.ellipse(0,0,48+i*21,39+i*14,0,0,TAU);ctx.stroke();
      }
      ctx.restore();
      if(sealed){
        ctx.save();ctx.translate(w*.5,h*.52);
        for(let i=0;i<32;i++){
          ctx.rotate(TAU/32);
          const b=.22+.12*Math.cos(i*4.4);
          ctx.fillStyle=(i%2?'rgba(8,14,23,':'rgba(247,252,255,')+b+')';
          ctx.beginPath();ctx.moveTo(34,0);ctx.lineTo(171,0);ctx.lineTo(176,20);ctx.lineTo(37,4);ctx.fill();
        }
        ctx.restore();
        for(const y of [0,.24,.5,.76]){
          ctx.fillStyle=gradient(0,y*h,0,(y+.24)*h,[[0,'#2537479c'],[.15,'#ffffff43'],[.89,'#ffffff05'],[1,'#12182098']]);
          ctx.fillRect(0,y*h,w,.24*h);
        }
      }
      const pitch=sealed?9:13;
      for(let x=0;x<w;x+=pitch){
        ctx.fillStyle=gradient(x,0,x+pitch,0,[[0,'rgba(45,56,66,.61)'],[.31,'rgba(115,137,147,.10)'],
          [.56,'rgba(253,254,255,.22)'],[.81,'rgba(255,255,255,.63)'],[1,'rgba(37,48,57,.43)']]);
        ctx.fillRect(x,0,pitch,h);
      }
      for(let y=0;y<h;y+=sealed?10:21){
        ctx.fillStyle='rgba(23,35,39,.20)';ctx.fillRect(0,y,w,1.5);
        ctx.fillStyle='rgba(252,254,254,.41)';ctx.fillRect(0,y+2,w,1);
      }
    });
  }

  // Pressed prismatic glass in the combination lamps. The separate filament
  // image controls illumination inside the lens when braking or reversing.
  function combinationLens(filament=false) {
    return texture(256,160,(ctx,w,h)=>{
      const bowl=filament?ctx.createRadialGradient(w*.47,h*.59,2,w*.47,h*.59,w*.6):
        ctx.createLinearGradient(0,0,w*.14,h);
      for(const [stop,lit,unlit] of [[0,'#fffaed','#b9b9b2'],[.18,'#ffe9cf','#c9c6ba'],
        [.42,'#d9b4aa','#90918e'],[.58,'#9d8281','#5c605f'],[.85,'#48363d','#999a91'],[1,'#1c1820','#595c5c']])
        bowl.addColorStop(stop,filament?lit:unlit);
      ctx.fillStyle=bowl;ctx.fillRect(0,0,w,h);
      if(!filament)for(let i=0;i<9;i++){
        const x=(i+.15)*w/9;
        ctx.beginPath();ctx.moveTo(x,h*.42);ctx.lineTo(x+w*.083,h*.45);
        ctx.lineTo(x+w*.057,h*.87);ctx.lineTo(x+w*.021,h*.89);ctx.closePath();
        ctx.fillStyle=i%3?'rgba(232,231,217,.16)':'rgba(30,31,30,.16)';ctx.fill();
      }
      for(let row=0;row<h;row+=6)for(let col=-3;col<w;col+=7){
        const x=col+(row%12?3:0);
        ctx.fillStyle='rgba(32,33,34,.25)';ctx.fillRect(x,row,1.6,5);
        ctx.fillStyle='rgba(255,249,231,.30)';ctx.fillRect(x+2,row+1,3.5,1.2);
      }
      for(let y=0;y<h;y+=12){
        const flute=ctx.createLinearGradient(0,y,0,y+12);
        flute.addColorStop(0,'rgba(5,5,6,.34)');flute.addColorStop(.34,'rgba(15,15,15,.02)');
        flute.addColorStop(.8,'rgba(255,251,232,.18)');flute.addColorStop(1,'rgba(255,251,232,.04)');
        ctx.fillStyle=flute;ctx.fillRect(0,y,w,12);
      }
    });
  }

  // Clear moulded acrylic over the early lamps. Fine flutes and a soft bulb
  // glow. The saturated colour belongs to the plastic, not to the print.
  function mouldedLens(ribs,bulb=0){
    return texture(256,160,(ctx,w,h)=>{
      const g=ctx.createLinearGradient(0,0,0,h);
      for(const [t,c] of [[0,'#c9c9c9'],[.14,'#ffffff'],[.52,'#e4e4e4'],[1,'#b0b0b0']])g.addColorStop(t,c);
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      if(bulb){
        const core=ctx.createRadialGradient(w*.5,h*.5,4,w*.5,h*.5,w*.46);
        core.addColorStop(0,'rgba(255,255,255,'+bulb+')');core.addColorStop(1,'rgba(90,90,90,.18)');
        ctx.fillStyle=core;ctx.fillRect(0,0,w,h);
      }
      for(let i=0;i<ribs;i++){
        const x=i*w/ribs;
        ctx.fillStyle='rgba(40,40,40,.085)';ctx.fillRect(x,0,w/ribs*.3,h);
        ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(x+w/ribs*.45,0,w/ribs*.3,h);
      }
      const edge=ctx.createLinearGradient(0,0,w,0);
      for(const [t,c] of [[0,'rgba(0,0,0,.30)'],[.05,'rgba(0,0,0,0)'],[.95,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.30)']])edge.addColorStop(t,c);
      ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
    });
  }

  Object.assign(window.TougeCarGeometry,{heatedHatch,sealedBeam,reflectorGlass,combinationLens,buildDriver,tireCompound,turnedSection:turn});

  // The tyre wraps once around the axle. Shallow blocks and moulded sidewall
  // type share one texture, with actual channels in the tread silhouette.
  function tireCompound(size='185/60 R14',blocks=56) {
    const map=texture(1536,256,(ctx,w,h)=>{
      const shade=ctx.createLinearGradient(0,0,0,h);
      for(const [v,c] of [[0,'#252729'],[.17,'#2b2d2e'],[.25,'#333537'],[.75,'#333537'],[.83,'#2b2d2e'],[1,'#252729']])
        shade.addColorStop(v,c);
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
      const groove=points=>{
        for(const [shift,color] of [[1.1,'#474949'],[0,'#181a1c']]){
          ctx.beginPath();
          points.forEach(([x,y],i)=>i?ctx.lineTo(x+shift,y):ctx.moveTo(x+shift,y));
          ctx.lineWidth=2.3;ctx.strokeStyle=color;ctx.stroke();
        }
      };
      const pitch=w/blocks;
      for(let i=-1;i<=blocks;i++){
        const x=i*pitch+Math.sin(i*TAU/4)*pitch*.074;
        for(const sign of [-1,1]){
          const y=k=>h*(.5+sign*k);
          groove([[x-5,y(.325)],[x,y(.298)],[x+6,y(.245)],[x+7,y(.16)]]);
          groove([[x+8,y(.14)],[x+10,y(.107)],[x+17,y(.028)]]);
        }
      }
      for(const y of [.831,.848,.951,.965]){
        ctx.fillStyle='#1d1f20';ctx.fillRect(0,h*y,w,1.6);
        ctx.fillStyle='#393b3d';ctx.fillRect(0,h*y+1.4,w,.9);
      }
      ctx.textAlign='center';ctx.textBaseline='middle';
      for(const [u,text,px] of [[.50,size,16],[.07,'RADIAL',18],[.89,'TUBELESS',10],
        [.31,'ROTATION   ›',9],[.71,'STEEL BELTED',10]]){
        ctx.font='italic bold '+px+'px Arial,sans-serif';
        ctx.fillStyle='#181a1b';ctx.fillText(text,w*u+1,h*.902+1);
        ctx.fillStyle='#3f4141';ctx.fillText(text,w*u,h*.902);
      }
    });
    map.wrapS=THREE.RepeatWrapping;
    map.anisotropy=4;
    return new THREE.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.0023,roughness:.77});
  }

  function materials() {
    const surface = (roughness, metalness, extra = {}) => new THREE.MeshStandardMaterial({
      vertexColors: true, roughness, metalness, ...extra
    });
    const head=sealedBeam(),silver=reflectorGlass(true),signal=mouldedLens(18),filament=combinationLens(true);
    const atlasFile='ae86-markings.webp';
    const marks=new THREE.TextureLoader().load(window.TougeArtURLs?.[atlasFile]||'assets/art/'+atlasFile);
    marks.colorSpace=THREE.SRGBColorSpace;marks.anisotropy=8;
    const cockpit=cabinMap();
    const m={
      instruments:surface(.56,.02,{map:cockpit,emissiveMap:cockpit,emissive:0xfff0da,emissiveIntensity:.27}),
      clothInsert:surface(.89,.005,{map:cockpit}),
      needles:surface(.41,.04,{emissive:0xff5414,emissiveIntensity:.17}),
      paint: new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.235,metalness:.035,ior:1.53,
        clearcoat:.94,clearcoatRoughness:.066,envMapIntensity:1.10}),
      trim:surface(.61,.02),cloth:surface(.93,.005),vinyl:surface(.42,.025),metal:surface(.31,.73),rim:surface(.33,.55),brakeSteel:surface(.46,.65),
      blackTrim:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.43,clearcoat:.30,clearcoatRoughness:.30}),
      tire:tireCompound(),glass:laminatedGlass(0x304045,.315),
      sideGlass:laminatedGlass(0x1b2224,.63),hatchGlass:laminatedGlass(0x151c1e,.74,heatedHatch()),
      marks: surface(0.54, 0.03, {
        map:marks, alphaTest: 0.28, alphaToCoverage: true,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
      }),
      tail:new THREE.MeshPhysicalMaterial({vertexColors:true,map:signal,color:0xa92823,roughness:.24,
        clearcoat:1,clearcoatRoughness:.095,emissiveMap:filament,emissive:0xff2314,emissiveIntensity:.09}),
      lens:new THREE.MeshPhysicalMaterial({vertexColors:true,map:signal,roughness:.20,clearcoat:1,clearcoatRoughness:.08}),
      reverseLens:surface(.24,.10,{map:signal,emissiveMap:filament,emissive:0xffe0ab,emissiveIntensity:0}),
      fog:surface(.16,.10,{map:mouldedLens(14,.75),emissiveMap:head,emissive:0xffae24,emissiveIntensity:.05}),
      head:surface(.14,.20,{map:silver,emissiveMap:head,emissive:0xffedd2,emissiveIntensity:1.43})
    };
    for(const key of ['paint','blackTrim','metal','rim','glass','sideGlass','hatchGlass','lens','tail','reverseLens','fog','head'])m[key].userData.routeReflections=true;
    m.mirrors=TougeCarGeometry.mirrorGlass();
    m.paint.userData.lacquer=true;
    return m;
  }

  // Body stations are dimensions on the bare stamping. The black arch lip
  // swells out to 1.610 / 1.625 m on the front and rear axle planes.
  const widthRows=[[-1.98,.740],[-1.80,.780],[frontAxle,.791],[-.775,.795],[.05,.795],
    [.69,.797],[rearAxle,.798],[1.64,.794],[1.83,.783],[1.98,.750]];
  const windFoot=-.775,windHead=-.167;
  const heights=[[-1.98,.632],[-1.945,.651],[-1.87,.675],[-1.61,.724],[frontAxle,.768],
    [-.98,.803],[windFoot,.819],[-.5,.816],[0,.816],[.58,.819],[1.20,.823],
    [1.58,.829],[1.78,.838],[hatchFoot,.846],[1.95,.8515],[1.98,.8525]];
  function bodyCurve(rows) {
    // A monotone cubic maintains the tangent through the crest of each wing.
    const slopes=rows.slice(1).map(([z,y],i)=>(y-rows[i][1])/(z-rows[i][0]));
    const m=rows.map((_,i)=>{
      const a=slopes[Math.max(0,i-1)],b=slopes[Math.min(i,slopes.length-1)];
      return a*b>0?2*a*b/(a+b):0;
    });
    return z=>{
      let i=1;
      while(i<rows.length-1 && z>rows[i][0])i++;
      const [start,a]=rows[i-1],[end,c]=rows[i],span=end-start,t=clamp((z-start)/span,0,1);
      return mix(a,c,t*t*(3-2*t))+span*t*(1-t)*((1-t)*m[i-1]-t*m[i]);
    };
  }
  const deck=bodyCurve(heights),width=bodyCurve(widthRows);
  // The moulded lip is a slim band laid on the stock arch, not a bolt-on flare.
  const archR=.325,archH=.327,archBand=.045,rocker=.177;
  const gap=0x1b1d1e,bonnetCorner=.694;
  const trimLow=.412,trimMid=.457,trimHigh=.508;
  const lampStart=-1.98,lampEnd=-1.641;
  const lampEdge=(z,outside)=>mix(outside?.688:.392,outside?.698:.405,
    clamp((z-lampStart)/(lampEnd-lampStart),0,1));
  const smooth=THREE.MathUtils.smoothstep;
  const lowerSide=bodyCurve([[rocker,.049],[.254,.035],[.335,.018],[.393,.011],
    [trimLow,.009],[trimMid,.008],[trimHigh,.006],[.536,.005],[.562,0]]);
  function sideAt(s,z,y,lift=0) {
    const h=deck(z),t=clamp((y-.562)/(h-.562),0,1);
    const top=.013*t+.013*t*t+.022*(1-Math.sqrt(Math.max(0,1-t**6)));
    return [s*(width(z)-top-lowerSide(y)+lift),y,z];
  }
  const pressLine=z=>z<lampEnd?lampEdge(z,false):mix(lampEdge(lampEnd,false),.642,clamp((z-lampEnd)/(windFoot-lampEnd),0,1));
  const pressColumns=[...Array.from({length:12},(_,i)=>i*.068),.816,.86,.883,.905,.927,.95,1];
  function hoodAt(z,x,lift=0) {
    const fraction=Math.abs(x)/(width(z)-.048);
    const bonnet=smooth(z,lampStart-.01,-1.80)*(1-smooth(z,-.98,windFoot-.02));
    // Two pressed lines converge on the grille. The panel between them stands
    // proud, and the mesh columns follow the press so the highlight stays clean.
    const swage=.0075*bonnet*(1-smooth(Math.abs(x)/pressLine(z),.86,.95));
    return [x,deck(z)+.016*Math.max(0,1-fraction*fraction)+swage+lift,z];
  }

  // One stamping carries the wheel surround, black lip and folded return.
  // The liner closes behind the rim even at lock, where the far wheel and
  // road used to be visible through the centre of the arch.
  function wheelhouse(b,s,axle) {
    const outer=axle===frontAxle?.805:.8125;
    // Rear tubs close just inboard of the tyre, ahead of the cabin trim.
    const inner=axle===frontAxle?.424:.562;
    const ring=(a,dr,y=tireRadius+(archH+dr)*Math.sin(a))=>{
      const z=axle-(archR+dr)*Math.cos(a),p=sideAt(s,z,y);
      const bulge=outer-.046*(1-smooth(y,.13,.575))-.012*(1-Math.sin(a));
      const shoulder=1-smooth(dr,.010,archBand);
      p[0]=mix(p[0],s*(bulge-.003*(1-smooth(dr,0,.007))),shoulder);
      return p;
    };
    const roll=[0,.003,.008,.016,.026,.036,archBand];
    const outward=u=>[s,.45*Math.sin(Math.PI*u),-.45*Math.cos(Math.PI*u)];
    b.patch('blackTrim',36,roll.length-1,(u,v)=>ring(u*Math.PI,roll[Math.round(v*(roll.length-1))]),outward,0x232529);
    b.patch('trim',36,1,(u,v)=>{
      const p=ring(u*Math.PI,0);p[0]=mix(p[0],s*inner,v);return p;
    },u=>[0,-Math.sin(Math.PI*u),Math.cos(Math.PI*u)],rubber);
    for(const a of [0,Math.PI]){
      b.patch('blackTrim',roll.length-1,4,(u,v)=>ring(a,roll[Math.round(u*(roll.length-1))],mix(rocker,tireRadius,v)),[s,0,0],0x202224);
      b.patch('trim',1,4,(u,v)=>{
        const p=ring(a,0,mix(rocker,tireRadius,v));p[0]=mix(p[0],s*inner,u);return p;
      },[0,0,Math.cos(a)],rubber);
    }
    b.patch('trim',36,1,(u,v)=>{
      const p=ring(u*Math.PI,0);return [s*inner,mix(.149,p[1],v),p[2]];
    },[s,0,0],0x1b1c1e);
    // Small hanging rubber guards extend the trailing edge of each flare.
    const guard=(u,v)=>[s*mix(.555,.779-.011*v,u),mix(.150+.006*u*u,.301,v),
      axle+archR+.001+.008*(1-v)**2+.006*(1-u)**2];
    b.patch('trim',4,3,guard,rear,0x24262a);
    b.patch('trim',4,3,(u,v)=>plus(guard(u,v),[0,0,-.003]),front,0x222326);
  }

  // Share the top edge of the fenders with the foot of the glasshouse.
  // A second strip extending inwards here would cut through the door trim.
  const sillKnots=[[windFoot,deck(windFoot)],[-.719,.844],[.466,.850],
    [.601,.851],[1.516,.867],[hatchFoot,deck(hatchFoot)]];
  function shell(b) {
    const zs=new Set([lampStart,-1.963,-1.945,-1.925,-1.90,-1.87,-1.79,-1.75,-1.715,-1.685,-1.663,-1.650,lampEnd,-1.83,-1.58,-.67,.57,1.63,1.83,1.95,1.98,...sillKnots.map(p=>p[0])]);
    const axles=[frontAxle,rearAxle];
    const rz=archR+archBand,ry=archH+archBand;
    for(const axle of axles){
      for(let i=0;i<=36;i++)zs.add(axle-rz*Math.cos(i*Math.PI/36));
      // Extend the cut vertically below the hub on both sides of the opening.
      for(const sign of [-1,1])zs.add(axle+sign*(rz+.0001));
    }
    for(let i=0;i<=26;i++)zs.add(mix(-1.98,1.98,i/26));
    const spans=[...zs].sort((a,c)=>a-c);
    const levels=z=>{
      const h=deck(z);
      const d=Math.min(...axles.map(a=>Math.abs(a-z)))/rz;
      const sill=rocker+.077*smooth(z,1.514,1.835)+.043*(1-smooth(z,-1.98,-1.651));
      const cut=d<=1.000001?tireRadius+ry*Math.sqrt(Math.max(0,1-d*d)):sill;
      const rail=[Math.min(rocker,sill),.205,.248,.267,.335,.393,trimLow,trimMid,trimHigh,.536,.562];
      for(const t of [.25,.52,.74,.87,.947,.984,1])rail.push(mix(.562,h,t));
      return rail.map(y=>Math.max(y,cut));
    };
    const sections=spans.map(levels);
    // The arch cut adds sections a hair apart. Skip those on the upper panels,
    // where such thin strips would break the reflection.
    const deckRows=(a,c)=>spans.filter(z=>z>=a&&z<=c).reduce((list,z)=>{
      if(!list.length||z-list.at(-1)>(list.length<2?.006:.002))list.push(z);
      else if(z===c)list[list.length-1]=z;
      return list;
    },[]);
    for(const s of [-1,1]){
      // Normalise each band against the uncut flank. A clipped fender edge
      // must not pull the highlights below it up into a point.
      const normals=sections.map((row,i)=>row.map(y=>{
        const z=spans[i],dy=minus(sideAt(s,z,y+.00025),sideAt(s,z,y-.00025));
        const edge=(dz)=>sideAt(s,z+dz,y+deck(z+dz)-deck(z));
        return unit(scale(cross(dy,minus(edge(.001),edge(-.001))),s));
      }));
      for(let i=1;i<spans.length;i++){
        const a=spans[i-1],c=spans[i],l=sections[i-1],r=sections[i];
        for(let j=0;j<l.length-1;j++){
          if(l[j]===l[j+1] && r[j]===r[j+1])continue;
          const mat=j<1?'trim':(j<6||j===7?'blackTrim':'paint');
          const color=mat==='paint'?white:j===7?0x181a1b:graphite;
          const ids=[[i-1,j],[i,j],[i,j+1],[i-1,j+1]];
          b.face(mat,ids.map(([k,h])=>sideAt(s,spans[k],sections[k][h])),[s,0,0],color,
            quadUV,ids.map(([k,h])=>normals[k][h]));
        }
        if(l[0]<tireRadius&&r[0]<tireRadius)
          b.face('trim',[sideAt(s,a,l[0]),sideAt(s,c,r[0]),[s*.416,r[0]-.007,c],[s*.416,l[0]-.007,a]],down,rubber);
      }
      for(const axle of axles)wheelhouse(b,s,axle);
      const band=(z0,z1,n,from,to)=>{
        const rows=deckRows(z0,z1);
        b.patch('paint',n,rows.length-1,(u,v)=>{
          const z=rows[Math.round(v*(rows.length-1))];
          return hoodAt(z,s*mix(from(z),to(z),u));
        },up,white);
      };
      const shoulder=z=>width(z)-.048;
      // Leave an opening for each moving headlamp lid. Every edge lands on
      // the same section as the bonnet and the fixed outboard wing.
      band(lampStart,lampEnd,3,z=>lampEdge(z,true),shoulder);
      band(lampEnd,windFoot,8,pressLine,shoulder);
      // The bonnet is full width behind the lids, then steps in to a tongue
      // between them. Its gap runs along the crown of each front wing.
      const seam=[];
      for(let i=0;i<=8;i++)seam.push(hoodAt(lampEnd,s*mix(lampEdge(lampEnd,false),lampEdge(lampEnd,true),i/8),.0014));
      for(let i=1;i<=24;i++){
        const z=mix(lampEnd,windFoot-.020,i/24);seam.push(hoodAt(z,s*mix(lampEdge(lampEnd,true),bonnetCorner,i/24),.0014));
      }
      tube(b,'trim',seam,.0025,gap,5);
      bodyFittings(b,s);
    }
    for(const [stops,to] of [[[lampStart,lampEnd,windFoot],pressLine],[[hatchFoot,1.98],z=>width(z)-.048]]){
      // Share every section with the wings. Uneven rows would open slits beside the pressing.
      const half=pressColumns.length-1,rows=[...new Set(stops.slice(1).flatMap((z,i)=>deckRows(stops[i],z)))];
      b.patch('paint',2*half,rows.length-1,(u,v)=>{
        const z=rows[Math.round(v*(rows.length-1))],i=Math.round(u*2*half)-half;
        return hoodAt(z,Math.sign(i)*pressColumns[Math.abs(i)]*to(z));
      },up,white);
    }
    // A narrow centre tunnel stays clear of steered front tyres.
    box(b,'trim',[0,.225,-.182],[.83,.119,3.40],0x202126);
    box(b,'trim',[0,.231,.03],[1.372,.101,1.554],0x222426);
    box(b,'trim',[0,.486,1.745],[1.34,.412,.442],0x26282a);
    const cowl=[];
    for(let i=0;i<=28;i++)cowl.push(hoodAt(windFoot-.020,mix(-bonnetCorner,bonnetCorner,i/28),.0016));
    tube(b,'trim',cowl,.0027,gap,5);
    for(const side of [-1,1]){
      for(let i=0;i<23;i++){
        const x=side*(.095+i*.019);
        b.face('trim',[hoodAt(windFoot-.017,x-.003,.0017),hoodAt(windFoot-.017,x+.003,.0017),
          hoodAt(windFoot-.003,x+.005,.0017),hoodAt(windFoot-.003,x-.001,.0017)],up,0x454841);
      }
      box(b,'trim',hoodAt(-.940,side*.36,.002),[.013,.007,.018],0x333638);
    }
    return spans;
  }

  // A rounded opening in the local plane of a panel. Pack the samples
  // into the four corners so each straight run only needs a single span.
  function insetPanel(b,finish,w,h,r,at,outward,color,cols=4,rows=2) {
    const middle=finish==='head'?9:finish==='fog'?6:3;
    const span=2*cols+middle;
    const sample=(u,v)=>{
      const i=Math.min(u,1-u)*span;
      if(i>=cols)return [((u*span-cols)/middle-.5)*(w-2*r),(v-.5)*h];
      const a=i*Math.PI/(2*cols);
      return [(u<.5?-1:1)*(.5*w-r+r*Math.cos(a)),(v-.5)*(h-2*r+2*r*Math.sin(a))];
    };
    b.patch(finish,span,rows,(u,v)=>at(...sample(u,v)),outward,color,
      (u,v)=>{const [x,y]=sample(u,v);return [.5+x/w,.5+y/h];});
  }

  function bodyFittings(b,s) {
    const face=[s,0,0];
    const beltEnds=[[-1.981,frontAxle,-1],[frontAxle,rearAxle,0],[rearAxle,1.830,1]];
    for(const [start,end,k] of beltEnds){
      // The rubber rubbing strip ends against the actual circular edge.
      const edge=y=>Math.sqrt(Math.max(0,1-((y-tireRadius)/(archH+archBand))**2))*(archR+archBand);
      const moulding=[[trimMid,0],[trimMid+.004,.005],[trimMid+.013,.008],[trimHigh-.012,.008],
        [trimHigh-.004,.005],[trimHigh,0]];
      b.patch('blackTrim',k?7:20,moulding.length-1,(u,v)=>{
        const [y,d]=moulding[Math.round(v*(moulding.length-1))];
        const z=mix(start+(k===-1?0:edge(y)),end-(k===1?0:edge(y)),u);
        return sideAt(s,z,y,.0011+d);
      },face,0x202225);
    }
    const seam=[[-.747,deck(-.747)],[-.752,.766],[-.768,.661],[-.779,.553],[-.776,.403],
      [-.754,.300],[-.725,.248],[-.691,.239],[.503,.239],[.550,.252],[.571,.303],
      [.591,.417],[.592,.581],[.577,.688],[.546,.774],[.522,deck(.522)]];
    const points=[];
    for(let i=1;i<seam.length;i++){
      const [z0,y0]=seam[i-1],[z1,y1]=seam[i];
      const n=i===1||i===seam.length-1?10:Math.max(3,Math.ceil(Math.abs(y1-y0)/.013),Math.ceil(Math.abs(z1-z0)/.118));
      for(let j=i>1?1:0;j<=n;j++){
        const t=i===1?(j/n)**2:i===seam.length-1?1-(1-j/n)**2:j/n,y=mix(y0,y1,t);
        const band=smooth(y,trimMid-.005,trimMid+.006)*(1-smooth(y,trimHigh-.006,trimHigh+.005));
        points.push(sideAt(s,mix(z0,z1,t),y,.0019+.009*band));
      }
    }
    tube(b,'trim',points,.0025,gap,5);
    // Return the shut line across the top of the door to the moving frame.
    for(const [z,dest,h] of [[-.747,windFoot,.819],[.522,.517,.850]]){
      const p=sideAt(s,z,deck(z),.0019),q=cabinSide(s,dest,h,.002);
      tube(b,'trim',[p,q],.0025,gap,5);
    }
    const slot=(x,y,d)=>sideAt(s,.394+x,.737+y,d);
    insetPanel(b,'paint',.144,.034,.013,(x,y)=>slot(x,y-.022,.0014),face,0xb3b4ae);
    insetPanel(b,'trim',.160,.042,.010,(x,y)=>slot(x,y,.004),face,0x181a1d);
    insetPanel(b,'blackTrim',.153,.034,.008,(x,y)=>slot(x,y,.005+.004*Math.cos(Math.PI*y/.034)),face,0x26292b);
    insetPanel(b,'trim',.118,.024,.004,(x,y)=>slot(x,y,.0092),face,0x16191b);
    insetPanel(b,'blackTrim',.113,.017,.003,(x,y)=>slot(x,y+.002,.0107+.003*Math.cos(Math.PI*y/.017)),face,0x303133);
    for(const [mat,r,d,color] of [['trim',.015,.004,0x383a39],['metal',.013,.008,0x9b9c93],['trim',.008,.009,0x353739]]){
      rod(b,mat,sideAt(s,.458,.670),sideAt(s,.458,.670,d),r,color,12);
    }
    // The raised lettering lives in the stripe behind the trailing door edge.
    const stamp=atlasUV('tailBadge');
    b.face('marks',[[1,0],[-1,0],[-1,1],[1,1]].map(([q,v])=>
      sideAt(s,.700+s*q*.074,.422+.024*v,.0021)),face,0xffffff,stamp);
    if(s<0)return;
    const doorUV=atlasUV('door');
    b.patch('marks',12,5,(u,v)=>sideAt(1,mix(.275,-.686,u),mix(.566,.709,v),.0022),
      right,0xffffff,(u,v)=>[mix(doorUV[0][0],doorUV[1][0],u),mix(doorUV[0][1],doorUV[3][1],v)]);
    // Pressed rectangular filler flap in the right rear quarter.
    const flap=[];
    for(const [z,y,offset] of [[1.735,.690,0],[1.607,.690,1],[1.607,.578,2],[1.735,.578,3]]){
      for(let i=0;i<=5;i++){
        const a=(offset+i/5)*Math.PI/2,h=y+.012*Math.sin(a),x=z+.012*Math.cos(a);
        flap.push(sideAt(s,x,h,.0020));
      }
    }
    // Carry extra points down the upright edges, across the curved quarter.
    const outline=[...flap,flap[0]].flatMap((p,i,all)=>{
      const q=all[i+1],n=q?Math.ceil(Math.abs(q[1]-p[1])/.02):1;
      return Array.from({length:Math.max(1,n)},(_,k)=>k?sideAt(s,mix(p[2],q[2],k/n),mix(p[1],q[1],k/n),.0020):p);
    });
    tube(b,'trim',outline,.0020,gap,5);
  }

  function cabinSide(s, z, y, lift = 0) {
    const railAt=h=>mix(.747,.606,clamp((h-.819)/.467,0,1));
    const taper=THREE.MathUtils.smoothstep(z,1.04,hatchFoot);
    const end=width(hatchFoot)-.048-railAt(deck(hatchFoot));
    return [s*(railAt(y)+taper*end+lift),y,z];
  }
  function panePoint(isRear, u, v) {
    const curved = 1 - u * u;
    const crown=curved*Math.sin(v*Math.PI);
    if(isRear){
      // The three-door hatch runs down to a short fold above the lamp panel.
      // Its bottom row and the top of the quarters are the same stamping.
      const foot=hoodAt(hatchFoot,u*(width(hatchFoot)-.048));
      return [mix(foot[0],u*.606,v),mix(foot[1],1.286+curved*.035,v)+.006*crown,
        mix(hatchFoot,.664,v)+.014*crown];
    }
    // A shallow rake in side elevation, with the slight transverse crown
    // of the cowl and the folded steel header retained at either end.
    return [u*mix(.747,.606,v),mix(.819,1.286,v)+curved*mix(.016,.021,v)+.0035*crown,
      mix(windFoot,windHead,v)-.007*crown];
  }
  function roofPanel(u,v){
    // The narrow, almost flat pressed panel rises just behind the header.
    // It ends at the existing three-door hatch without moving the hinge.
    const drop=v<.426?.028*(1-v/.426)**3:.014*((v-.426)/.574)**2;
    const flange=Math.sin(v*Math.PI)*.017*u*u*(1+.55*u*u);
    return [u*.606,1.286+(1-u*u)*(.049-drop+flange),mix(windHead,.664,v)];
  }
  function glazedOpening(b,back) {
    // One curved stamping carries the opening, rolled rubber and glass. Share
    // their boundary vertices so thin reflections hold together from the chase.
    const facing=[0,1,back?1:-1],across=back?44:40,along=back?16:14;
    const width=back?.948:.949,sill=back?.033:.040,head=back?.960:.947;
    const acrossPane=q=>q*(1+(back?.32:.407)*(1-q*q));
    const outer=opening(1,0,1,0),seal=opening(width,sill,head,1);
    const glass=opening(width-(back?.016:.023),sill+(back?.013:.030),head-(back?.015:.025),.86);
    function opening(halfWidth,bottom,top,radius){
      return (u,v)=>{
        const edge=clamp((Math.abs(u)-.90)/.10,0,1);
        const corner=radius*(1-Math.sqrt(Math.max(0,1-edge*edge)));
        const toe=back?.028:.029,header=.026;
        return panePoint(back,u*halfWidth,mix(bottom+toe*corner,top-header*corner,v));
      };
    }
    function border(from,to,finish,color,bead){
      const edges=[t=>[acrossPane(2*t-1),0],t=>[acrossPane(2*t-1),1],t=>[-1,t],t=>[1,t]];
      for(let i=0;i<edges.length;i++){
        b.windowFrame(finish,i<2?across:along,bead?4:2,(t,v)=>{
          const [u,h]=edges[i](t),a=from(u,h),c=to(u,h);
          const lip=bead*Math.sin(Math.PI*v);
          return [mix(a[0],c[0],v),mix(a[1],c[1],v)+lip,mix(a[2],c[2],v)+lip*(back?.45:-.8)];
        },facing,color);
      }
    }
    border(outer,seal,'paint',white,0);
    border(seal,glass,'trim',0x232629,.004);
    b.patch(back?'hatchGlass':'glass',across,along,(u,v)=>glass(acrossPane(2*u-1),v),facing,0xffffff,
      (u,v)=>[(acrossPane(2*u-1)+1)*.5,v]);
  }
  // Pad the corners of each opening in its own side projection. The painted
  // landing, weatherstrip, glass run and tinted pane meet on the same loop.
  function quarterLight(b,s,points) {
    const count=points.length,center=[0,0];
    for(const [z,y] of points){center[0]+=z/count;center[1]+=y/count;}
    const point=(i)=>points[(i+count)%count];
    function corners(i,inset) {
      const p=point(i),before=unit(minus(point(i-1),p)),after=unit(minus(point(i+1),p));
      const mid=unit(plus(before,after)),dot=mid[0]*before[0]+mid[1]*before[1];
      const c=plus(p,scale(mid,inset/Math.sqrt(Math.max(.005,1-dot*dot))));
      const end=(v,j)=>plus(c,scale(v,Math.min(.048,Math.hypot(...minus(point(j),p))*.33)));
      return [end(before,i-1),c,end(after,i+1)];
    }
    function loop(inset,rounded) {
      const samples=[],controls=points.map((_,i)=>corners(i,inset));
      for(let i=0;i<count;i++){
        const [a,c,d]=controls[i],next=controls[(i+1)%count][0];
        for(let j=0;j<=4;j++){
          const t=j/4;
          samples.push(a.map((x,k)=>rounded?(1-t)**2*x+2*t*(1-t)*c[k]+t*t*d[k]:t<.5?mix(x,c[k],2*t):mix(c[k],d[k],2*t-1)));
        }
        const n=Math.ceil(Math.hypot(...minus(point(i+1),point(i)))/.115);
        for(let j=1;j<n;j++)samples.push(d.map((x,k)=>mix(x,next[k],j/n)));
      }
      samples.push(samples[0]);return samples;
    }
    const sash=count===4?.007:.002; // the drop glass sits in a heavier black frame
    const sections=[loop(0,false),loop(.003,true),loop(.013+sash,true),loop(.021+sash,true)];
    const lifts=[0,.004,.006,-.002],n=sections[0].length-1;
    for(let k=0;k<3;k++){
      const sample=(u,v)=>{
        const i=Math.round(u*n),a=sections[k][i],d=sections[k+1][i];
        return cabinSide(s,mix(a[0],d[0],v),mix(a[1],d[1],v),mix(lifts[k],lifts[k+1],v));
      };
      b.windowFrame(['paint','trim','blackTrim'][k],n,1,sample,[s,0,0],[white,0x1d2021,0x2a2d2e][k]);
    }
    // The rear quarter's headliner welt covers the joint between the
    // straight roof rail and the curved top of the fixed light.
    if(count===5){
      const backing=loop(-.004,false);
      b.patch('cloth',n,1,(u,v)=>{
        const i=Math.round(u*n),[z,y]=(v?sections[2]:backing)[i];
        return cabinSide(s,z,y,-.005);
      },[-s,0,0],0x2b2328);
    }
    const pane=([z,y])=>cabinSide(s,z,y,-.002);
    const normal=([z,y])=>{
      const dy=minus(pane([z,y+.001]),pane([z,y-.001])),dz=minus(pane([z+.001,y]),pane([z-.001,y]));
      return unit(scale(cross(dy,dz),s));
    };
    for(let i=0;i<n;i++){
      const tri=[center,sections[3][i],sections[3][i+1]];
      b.face('sideGlass',tri.map(pane),[s,0,0],0xffffff,quadUV,tri.map(normal));
    }
  }

  function glazing(b,spans) {
    glazedOpening(b,false);glazedOpening(b,true);
    for(const s of [-1,1]){
      const plane=(finish,points,color,inset=0)=>{
        const p=points.map(([z,y])=>cabinSide(s,z,y,inset));
        b.face(finish,p,[s,0,0],color);
        if(finish==='paint')b.face('trim',p,[-s,0,0],0x373637);
      };
      const [a,q0,q1,w0,w1,end]=sillKnots,f=[windHead,1.286],t=[.664,1.286];
      const q2=[.399,1.258],q3=[-.144,1.254];
      const tip=[1.553,.936],w2=[.696,1.230],w3=[.474,1.257];
      plane('paint',[a,f,q3,q0],white);
      const aboveDoor=[q2[0],f[1]],aboveQuarter=[w3[0],f[1]];
      plane('paint',[f,aboveDoor,q2,q3],white);
      plane('paint',[aboveDoor,aboveQuarter,w3,q2],white);
      plane('paint',[aboveQuarter,t,w2,w3],white);
      // A painted door frame divides the moving pane from the fixed light.
      plane('paint',[q1,w0,w3,q2],white);
      const pillar=[[.517,.850],[.481,.992],[.454,1.118],[.429,1.257],[.422,1.285]];
      tube(b,'trim',pillar.map(([z,y])=>cabinSide(s,z,y,.0017)),.0018,0x37393b,5);
      for(const [v0,v1,lo,hi] of [[0,.148,w1,tip],[.148,1,tip,w2]]){
        b.windowFrame('paint',5,v0?13:3,(u,v)=>{
          const h=mix(v0,v1,v),z=mix(lo[0],hi[0],v),y=mix(lo[1],hi[1],v);
          const edge=cabinSide(s,z,y),rail=panePoint(true,s,h);
          const p=edge.map((value,i)=>mix(value,rail[i],u));
          p[0]+=s*.005*Math.sin(Math.PI*u)*Math.sin(Math.PI*h);
          return p;
        },[s,.45,.20],white);
      }
      for(let i=1;i<sillKnots.length;i++){
        const a=sillKnots[i-1],c=sillKnots[i],jamb=c===end;
        const rows=spans.filter(z=>z>=a[0]&&z<=c[0]),n=rows.length-1;
        b.windowFrame('paint',n,2,(t,v)=>{
          const z=rows[Math.round(t*n)],u=(z-a[0])/(c[0]-a[0]);
          const y=mix(a[1],c[1],u),p=cabinSide(s,z,y);
          // Match the straight bottom row of the hatch pillar exactly.
          // Resampling the side taper here opens a slit at the quarter tip.
          if(jamb)p[0]=mix(cabinSide(s,...w1)[0],panePoint(true,s,0)[0],u);
          const lower=sideAt(s,z,deck(z));
          return p.map((x,k)=>mix(lower[k],x,v));
        },[s,.2,0],white);
      }
      quarterLight(b,s,[q0,q1,q2,q3]);quarterLight(b,s,[w0,w1,tip,w2,w3]);
      const rail=[[windFoot,.822],[windHead-.013,1.267],[windHead+.010,1.278],[.420,1.278],[.662,1.278]];
      tube(b,'trim',rail.map(([z,y])=>cabinSide(s,z,y,.002)),.0048,0x272b2e,6);
      tube(b,'metal',rail.map(([z,y])=>cabinSide(s,z,y,.004)),.0026,0x8c908e,5);
      // Dark belt moulding and a thin overhanging rain visor.
      tube(b,'blackTrim',[[-.708,.847],[.463,.853]].map(([z,y])=>cabinSide(s,z,y,.004)),.006,0x222428,6);
      // Stainless rain visor, fastened just outside the frame. It
      // widens at the bend, then runs parallel to the drop glass.
      const visor=[[-.553,.961,.006],[-.288,1.146,.017],[-.191,1.213,.029],
        [-.165,1.230,.031],[-.141,1.242,.030],[-.120,1.248,.029],
        [-.087,1.250,.028],[.285,1.252,.025],[.359,1.252,.021],[.381,1.247,.012]];
      const shade=(u,v)=>{
        const [z,y,r]=visor[Math.round((visor.length-1)*u)];
        const turn=1-smooth(z,-.192,-.094);
        return cabinSide(s,z+.47*turn*r*v,y-r*v*(1-.24*turn),.009+r*(1.1*v-.43*v*v));
      };
      b.patch('metal',visor.length-1,4,shade,[s,.44,0],0x6c706f);
      for(const v of [0,1])tube(b,'blackTrim',visor.map((_,i)=>shade(i/(visor.length-1),v)),
        v?.0021:.0032,v?0x434645:0x242528,6);
      plane('trim',[[-.706,.849],[-.553,.850],[-.547,.957]],rubber,.007);
      // The folding foot fills the triangular sail behind the front seal.
      const foot=(u,v)=>{
        const z=mix(-.687,-.562,u)+v*.048*(1-u);
        const y=.857+(.029+.050*u)*v;
        return cabinSide(s,z,y,.011+(.041+.019*u)*Math.sin(Math.PI*v)*Math.sin(Math.PI*u));
      };
      b.patch('blackTrim',9,6,foot,[s,.2,-.2],0x282b2f);
      rod(b,'trim',cabinSide(s,-.608,.887,.018),[s*.816,.897,-.628],.029,graphite,10,.024);
      // The die-cast shell narrows toward the nose. Its rolled rim leaves a
      // black reveal around the lightly convex, rear-facing mirror.
      const mirrorRing=(angle,size,z)=>{
        const c=Math.cos(angle),h=Math.sin(angle);
        const x=Math.sign(c)*Math.abs(c)**.46,y=Math.sign(h)*Math.abs(h)**.48;
        return [s*(.866+size*(.085*x+.003*y)),.911+size*(.046*y-.004*x),
          z+size*(.016*x-.005*y)];
      };
      const rings=[[0,-.680],[.79,-.677],[.89,-.673],[.92,-.669],[.93,-.665],
        [.955,-.664],[1,-.657],[1,-.600],[.96,-.590]];
      for(let i=1;i<rings.length;i++){
        const [sa,za]=rings[i-1],[sb,zb]=rings[i];
        b.patch('blackTrim',24,1,(u,v)=>mirrorRing(u*TAU,mix(sa,sb,v),mix(za,zb,v)),
          (u,v)=>!v&&i===1?front:[s*Math.cos(u*TAU),Math.sin(u*TAU),i<6?-1:0],
          i<4?0x393c3f:i===4?0x16191c:0x2a2d31);
      }
      tube(b,'trim',Array.from({length:29},(_,i)=>mirrorRing(i*TAU/28,.928,-.665)),.0018,0x171b1c,5);
      b.patch('trim',32,2,(u,v)=>mirrorRing(u*TAU,mix(.96,.83,v),-.590-.003*v),rear,0x202225);
      b.patch('mirrors',24,3,(u,v)=>mirrorRing(u*TAU,.83*v,-.593+.002*(1-v*v)),rear,0xc2c8cb);
    }
    b.patch('paint',32,20,(u,v)=>roofPanel(2*u-1,v),up,white);
    // Small rear-screen washer nozzle just above the liftback seal.
    const jet=panePoint(true,0,.989);
    box(b,'blackTrim',jet,[.026,.010,.018],0x24282c,.25);
    rod(b,'trim',jet,plus(jet,[0,.006,.011]),.006,0x16191c,7,.004);
    for(const s of [-1,1]){
      // The painted rain channel has a fine dark insert below its rolled lip.
      b.patch('paint',20,5,(u,v)=>{
        const q=roofPanel(s*(.971+.029*v),u);
        q[1]+=.001+.0033*Math.sin(v*Math.PI);
        return q;
      },up,white);
      tube(b,'trim',Array.from({length:17},(_,i)=>{
        const p=roofPanel(s*.995,i/16);
        p[1]+=.0008;return p;
      }),.0029,0x2a2f30,6);
    }
    // On the Japanese three-door the motor is left of the hatch lock.
    // The long blade parks to the right, parallel to the lower heater wire.
    TougeCarGeometry.parkedWipers(b,(q,t)=>panePoint(true,q,t),
      [[-.375,.070,.798,.065,.072]],'blackTrim');
    TougeCarGeometry.parkedWipers(b,(q,t)=>panePoint(false,q,t),
      [[.747,.119,.779,.086,.124],[-.057,-.728,-.076,.125,.092]],'blackTrim');
  }

  function cushion(b,cx,rows,color) {
    const signed=(x,p)=>Math.sign(x)*Math.abs(x)**p;
    b.patch('cloth',20,rows.length-1,(u,v)=>{
      const a=TAU*u,k=v*(rows.length-1),i=Math.min(Math.floor(k),rows.length-2);
      const [y,w,d,z]=rows[i].map((n,j)=>mix(n,rows[i+1][j],k-i));
      return [cx+w*signed(Math.cos(a),.68),y,z+d*signed(Math.sin(a),.66)];
    },u=>[Math.cos(TAU*u),0,Math.sin(TAU*u)],color);
  }

  // The early burgundy cabin with the period GT-V analogue meter conversion.
  // A single non-updating atlas serves the silkscreen, radio, heater and trim.
  // The needles are real pivots. Moving them never uploads a texture.
  const dialX=.345,dialY=.825,dialZ=-.528,dialTilt=-.18;
  const wheelCenter=[dialX,.821,-.322],wheelTilt=-.355,wheelRadius=.176;
  const cabinView={eye:[0,1.108,.203],target:[.026,.719,-.530],fov:67};
  const plum=0x552d34,oxblood=0x74363b;
  const dashBrown=0x402d2d,ebony=0x241f20,umber=0x563637,welt=0xb67970;
  const dialAngle=t=>(.774+1.452*t)*Math.PI;
  const panelInk={
    fascia:[8,8,1008,344],heater:[8,365,558,142],tuner:[8,521,558,153],
    clock:[8,690,171,55],badge:[190,690,308,55],shift:[8,760,166,166],
    horn:[190,762,280,67],belt:[190,850,288,62],hazard:[490,763,64,70],
    fabric:[588,373,428,640],air:[8,942,554,72]
  };
  function panelUV(id){
    const [x,y,w,h]=panelInk[id];
    return quadUV.map(([u,v])=>[(x+u*w)/1024,1-(y+(1-v)*h)/1024]);
  }
  function cabinMap(){
    return texture(1024,1024,c=>{
      c.textAlign='center';c.textBaseline='middle';
      const ivory='#fff1d7',brick='#f25b39',amber='#ff9e48',mint='#b2eece';
      const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
      const text=(word,x,y,px,color=ivory,w=1000)=>{
        c.fillStyle=color;c.font='600 '+px+'px Arial,sans-serif';
        c.fillText(word,x,y,w);
      };
      function arc(x,y,r,k,color,a=0,b=TAU){
        c.beginPath();c.arc(x,y,r,a,b);
        c.strokeStyle=color;c.lineWidth=k;c.stroke();
      }
      const line=(x,y,a,b,k,color)=>{
        c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=k;c.stroke();
      };
      const tick=(x,y,a,r0,r1,k,color)=>line(x+r0*Math.cos(a),y+r0*Math.sin(a),
        x+r1*Math.cos(a),y+r1*Math.sin(a),k,color);
      fill(0,0,1024,1024,'#131316');
      for(const tach of [false,true]){
        const cx=tach?682:342,cy=180,n=tach?8:9;
        const shade=c.createRadialGradient(cx,cy,2,cx,cy,154);
        shade.addColorStop(0,'#353337');shade.addColorStop(.72,'#212126');shade.addColorStop(1,'#100f11');
        fill(cx-156,cy-156,312,312,shade);
        arc(cx,cy,150,7,'#08080a');arc(cx,cy,145,2,'#898b85');
        if(tach)arc(cx,cy,128,17,brick,dialAngle(.95),dialAngle(1));
        for(let i=0;i<=n*10;i++){
          const a=dialAngle(i/(n*10)),k=i%10===0?0:i%5===0?1:2;
          const color=tach && i>=76?'#ff8d6f':ivory;
          tick(cx,cy,a,[111,117,124][k],137,[5,3,2.3][k],color);
          if(!k)text(String(tach?i/10:i*2),cx+92*Math.cos(a),cy+92*Math.sin(a),tach?29:22,color,44);
        }
        if(!tach){
          function odo(y,digits){
            fill(cx-65,y-13,130,26,'#0a090a');
            for(let i=0;i<digits.length;i++){
              const x=cx+(i-(digits.length-1)*.5)*20;
              const white=i===digits.length-1;
              fill(x-9,y-11,18,22,white?'#c6c4bf':'#1d1d1d');
              text(digits[i],x,y+1,17,white?'#131314':'#d8d7cf');
            }
          }
          odo(133,'086412');odo(263,'1793');text('km/h',cx,225,19);
        }else{
          text('x1000r/min',cx,213,18);text('TWIN CAM 16',cx,254,16,amber);
          text('4A-G',cx,274,14,'#cac1ac');
        }
      }
      for(const [x,y,label,a,b,t] of [[102,112,'FUEL','E','F',.66],[102,256,'TEMP','C','H',.47],
        [922,112,'OIL','L','H',.51],[922,256,'VOLT','8','16',.74]]){
        const angle=v=>Math.PI*(1.19+.62*v);
        arc(x,y,63,2,'#b7b6ac',angle(0),angle(1));
        for(let i=0;i<5;i++)tick(x,y,angle(i/4),51,63,4,i===4?brick:ivory);
        tick(x,y,angle(t),-7,60,5,amber);
        text(a,x-67,y-25,18);text(b,x+67,y-25,18);text(label,x,y+11,16);
      }
      text('◀  ▶',512,60,29,'#3c8555');text('P',512,255,21,'#723831');
      arc(512,254,16,2,'#723831');text('TRUENO',512,323,14,'#a89f90');
      // Early automatic climate-control sliders, cassette deck and green VFD.
      fill(8,365,558,142,'#232426');
      for(let i=0;i<6;i++){
        const x=49+69*i;fill(x-32,375,64,36,'#444343');
        text(['AUTO','FACE','B/L','HEAT','DEF','A/C'][i],x,394,15,ivory,56);
      }
      text('FRESH',489,395,17);text('TEMP',72,434,17);text('FAN',425,434,17);
      for(let i=0;i<3;i++)text(String(20+i*5),150+94*i,435,16);
      fill(105,455,265,11,'#090b0d');fill(105,450,132,5,'#32a3ea');fill(237,450,133,5,'#f55535');
      fill(391,455,151,11,'#090a0b');text('LO        HI',466,485,18);text('AIR CONDITIONER',207,488,13,'#cac5bb');
      fill(8,521,558,153,'#202225');text('TOYOTA',61,541,17);
      fill(131,532,255,24,'#0c0f11');text('AUTO REVERSE',257,565,12);
      fill(412,534,134,35,'#10181a');text('FM   80.6',478,552,22,mint);
      for(let j=0;j<6;j++){
        const x=133+42*j;fill(x-16,593,38,38,'#45484b');text(String(j+1),x+3,615,18);
      }
      text('VOL',60,649,15);text('TUNE',503,649,15);
      text('AM    FM    TAPE',302,649,15);text('►  II  ◄◄  ►►',408,609,15);
      fill(8,690,171,55,'#152022');text(' 4:36',90,718,44,mint);
      text('TWIN CAM 16',344,720,39,'#d4cdc0');
      fill(490,763,64,70,'#97171b');text('△',522,795,45);
      fill(190,762,280,67,'#31282a');text('TOYOTA',330,798,48);
      fill(190,850,288,62,'#87444b');text('A P E X',334,882,44,'#ede9e1');
      line(40,843,142,843,6,ivory);
      for(let i=0;i<3;i++){
        const x=40+51*i;line(x,817,x,869,6,ivory);
        text(String(2*i+1),x,799,27);text(i===2?'R':String(2*i+2),x,890,27);
      }
      for(let i=0;i<42;i++)fill(9+13*i,943,8,69,'#080809');
      // A low-contrast rib woven into the seat and door insert. Wide bands
      // survive minification through a closed side window.
      fill(580,366,444,658,'#b24f56');
      for(let y=368;y<1024;y+=4){
        const n=(y-368)%32;
        fill(580,y,444,2,n===0?'#71333b':n===4?'#d47c70':'#8d3841');
      }
      for(let x=583;x<1024;x+=5)fill(x,368,1,656,'#9c444b');
    });
  }

  function printPanel(b,id,points,out=rear){
    // Only the backlit controls emit light. The horn, shifter and badges
    // use the same atlas on the non-emissive textile finish.
    const lit=['fascia','clock','heater','tuner','hazard'].includes(id);
    b.face(lit?'instruments':'clothInsert',points,out,0xffffff,panelUV(id));
  }
  // Sweep a transverse profile along x. Adjacent rows hold (y,z). Control
  // vertices at rolled edges produce the radiused lips on the padded dash.
  function crossSection(b,mat,x0,x1,profile,color){
    for(let i=1;i<profile.length;i++){
      const [y,z]=profile[i-1],[h,w]=profile[i];
      b.face(mat,[[x0,y,z],[x1,y,z],[x1,h,w],[x0,h,w]],[0,z-w,h-y],color);
    }
    for(const x of [x0,x1]){
      const p=profile.map(([y,z])=>[x,y,z]);
      b.face(mat,p,[x===x0?-1:1,0,0],color);
    }
  }
  function stitchedBelt(b,points,w,color,face=rear){
    for(let j=1;j<points.length;j++){
      const a=points[j-1],d=points[j],n=scale(unit(cross(minus(d,a),face)),w*.5);
      b.face('cloth',[plus(a,n),plus(d,n),minus(d,n),minus(a,n)],face,color);
    }
  }


  // Radiused edges on the padded vinyl parts facing the passenger. Keep
  // the broad face flat and roll just its outside edge into the sides.
  function padded(b,mat,c,d,color,r,tilt=0){
    const [w,h,l]=d.map(n=>n/2),cs=Math.cos(tilt),sn=Math.sin(tilt),edge=Math.min(l*.42,r*.61);
    const rot=(x,y,z)=>[x,y*cs-z*sn,y*sn+z*cs];
    const sections=[[r,-l],[r,l-edge],[r-.29*edge,l-.29*edge],[r-edge,l]];
    const rounded=(u,v)=>{
      const i=Math.round(u*12)%12,side=Math.floor(i/3);
      const a=(side+(i%3)*.5)*Math.PI/2,[k,z]=sections[Math.round(3*v)];
      return plus(c,rot((side===0||side===3?w-r:r-w)+Math.cos(a)*k,
        (side<2?h-r:r-h)+Math.sin(a)*k,z));
    };
    b.patch(mat,12,3,rounded,(u,v)=>minus(rounded(u,v),c),color);
    for(const v of [0,1])b.face(mat,Array.from({length:12},(_,i)=>rounded(i/12,v)),rot(0,0,v?1:-1),color);
  }

  function dashboard(b){
    const matte=0x272428;
    // A two-piece moulding with a seam above the glove compartment, a
    // sloping lower bolster, a narrow defroster grille and four real vents.
    crossSection(b,'trim',-.703,.703,[
      [.401,-.740],[.480,-.512],[.656,-.461],[.699,-.467],[.738,-.508],[.767,-.757]
    ],oxblood);
    for(const [lo,hi] of [[-.710,.144],[.553,.710]])crossSection(b,'vinyl',lo,hi,[
      [.666,-.727],[.696,-.469],[.713,-.452],[.782,-.456],[.794,-.460],[.806,-.468],
      [.816,-.486],[.835,-.601],[.834,-.676],[.816,-.781],[.788,-.786]
    ],dashBrown);
    crossSection(b,'vinyl',.144,.553,[
      [.684,-.722],[.695,-.465],[.716,-.450],[.738,-.451],[.747,-.465],
      [.749,-.548],[.745,-.607],[.829,-.680],[.816,-.781],[.788,-.786]
    ],dashBrown);
    b.patch('trim',24,1,(u,v)=>{
      const q=2*u-1,p=panePoint(false,q,.027);
      return [q*.714,mix(.830-.018*q*q,p[1]-.006,v),mix(-.681,p[2]+.011,v)];
    },[0,1,1],0x292427);
    for(const x of [-.354,.354]){
      printPanel(b,'air',[[x-.183,.836,-.670],[x+.183,.836,-.670],
        [x+.183,.838,-.642],[x-.183,.838,-.642]],up);
      box(b,'trim',[x,.687,-.463],[.680,.012,.012],ebony);
    }
    const vent=(cx,width,z,y)=>{
      padded(b,'vinyl',[cx,y,z],[width+.013,.067,.023],0x170f12,.006);
      box(b,'trim',[cx,y,z+.011],[width,.055,.005],0x0e1012);
      for(let i=-2;i<=2;i++)
        box(b,'trim',[cx,y+i*.010,z+.015],[width-.004,.0023,.012],0x454041,-.25);
      box(b,'trim',[cx,y,z+.017],[.006,.048,.008],matte);
      box(b,'trim',[cx,y,z+.021],[.016,.008,.009],0x6f6761);
    };
    for(const k of [-1,1]){
      vent(.631*k,.089,-.442,.746);
      vent(.060*k,.091,-.422,.761);
    }
    // The glovebox is set below the brown dash with a curved finger pull.
    padded(b,'trim',[-.355,.592,-.467],[.425,.169,.056],ebony,.012,-.205);
    padded(b,'trim',[-.355,.592,-.456],[.417,.162,.046],oxblood,.010,-.205);
    padded(b,'vinyl',[-.355,.636,-.417],[.081,.024,.014],ebony,.005);
    box(b,'trim',[-.355,.639,-.409],[.070,.008,.006],0x8e564b);
    rod(b,'metal',[-.281,.636,-.429],[-.281,.636,-.423],.009,0xadaaa2,12);
    box(b,'trim',[-.281,.635,-.422],[.008,.002,.002],rubber);
    const printed=(id,cx,y,z,w,h,tilt=0)=>printPanel(b,id,quadUV.map(([u,v])=>[
      cx+w*(u-.5),y+h*(v-.5),z+h*tilt*(v-.5)
    ]));
    box(b,'trim',[-.205,.752,-.445],[.120,.041,.024],rubber);
    printed('clock',-.214,.752,-.432,.081,.028);
    for(const x of [-.163,-.155])rod(b,'vinyl',[x,.746,-.435],[x,.746,-.428],.0033,graphite);
    box(b,'trim',[-.413,.745,-.450],[.149,.032,.018],0x252323);
    printed('badge',-.413,.745,-.439,.139,.024);
    // Centre stack with projecting climate sliders and tuning knobs.
    crossSection(b,'trim',-.128,.128,[
      [.374,-.469],[.386,-.306],[.470,-.368],[.700,-.418],[.796,-.435],[.807,-.460],[.780,-.610]
    ],plum);
    padded(b,'trim',[0,.581,-.386],[.215,.247,.029],0x21191b,.007,-.208);
    const faceZ=y=>-.367-(y-.581)*.212;
    printed('heater',0,.652,faceZ(.652),.199,.049,-.212);
    printed('tuner',0,.575,faceZ(.575),.201,.053,-.212);
    for(const x of [-.022,.064])
      box(b,'vinyl',[x,.645,faceZ(.645)+.005],[.012,.010,.015],0xaba298,-.21);
    for(const x of [-.084,.078]){
      const z=faceZ(.568);
      rod(b,'metal',[x,.568,z-.003],[x,.569,z+.003],.013,0x9c978f,16);
      rod(b,'vinyl',[x,.569,z+.003],[x,.571,z+.016],.012,matte,16);
      box(b,'trim',[x,.578,z+.017],[.0017,.004,.0015],white);
    }
    box(b,'trim',[0,.617,faceZ(.617)],[.205,.006,.005],0x675f5c,-.2);
    box(b,'vinyl',[-.02,.508,-.349],[.153,.047,.038],0x362829,-.205);
    box(b,'trim',[-.02,.516,-.327],[.096,.009,.012],0x161214,-.2);
    rod(b,'metal',[.079,.511,-.372],[.079,.515,-.336],.015,0x8c8a85,14);
    rod(b,'vinyl',[.079,.515,-.336],[.079,.518,-.328],.0115,0x211b1d,14);
    box(b,'trim',[0,.758,-.411],[.022,.051,.022],0x18161a);
    printed('hazard',0,.766,-.398,.017,.019);
    // Driver side knee roll, tunnel and recessed pedals.
    padded(b,'trim',[.343,.579,-.472],[.402,.167,.093],plum,.012,-.17);
    for(const [x,y,h,w,z] of [[.226,.373,.059,.053,-.572],[.353,.371,.059,.065,-.563],[.468,.364,.110,.041,-.592]]){
      rod(b,'metal',[x,.509,-.704],[x,y,z-.011],.007,0x454347,6);
      box(b,'trim',[x,y,z],[w,h,.013],0x282327,-.47);
      for(let i=-2;i<=2;i++)box(b,'trim',[x,y+h*i*.16,z+.008-h*i*.08],[w-.009,.002,.002],0x484145,-.47);
    }
    // Four pads step up to the meter brow. Its dark underside shields the
    // instruments, leaving room above the steering column for the dials.
    const p=(x,y,d=0)=>[dialX+x,dialY+y,dialZ+Math.tan(dialTilt)*y+d];
    box(b,'vinyl',[dialX,.818,-.572],[.393,.141,.081],ebony,dialTilt);
    const lens=quadUV.map(([u,v])=>p(.364*(u-.5),.124*(v-.5)));
    printPanel(b,'fascia',lens);
    const section=[[-.218,-.080],[-.210,.065],[-.202,.082],[-.189,.094],[-.159,.098],[.159,.098],
      [.189,.094],[.202,.082],[.210,.065],[.218,-.080]];
    for(let i=1;i<section.length;i++){
      const a=section[i-1],d=section[i];
      const cowl=(q,t,r)=>{
        const x=mix(a[0],d[0],q),y=mix(a[1],d[1],q),lip=.061+.004*(1-(x/.22)**2);
        return [dialX+x*(1-.064*r)*(1-.17*t),dialY+y-.120*t-.011*r,
          dialZ+mix(lip,-.183,t)+.003*r];
      };
      const n=unit([a[1]-d[1],d[0]-a[0],0]);
      b.patch('vinyl',1,4,(u,v)=>cowl(u,v*v,0),n,dashBrown);
      b.patch('trim',1,1,(u,v)=>cowl(u,0,v),rear,0x343032);
      b.patch('trim',1,1,(u,v)=>cowl(u,v*.48,1),scale(n,-1),0x201e1f);
    }
    // Layered annular bezels around the two main instruments.
    for(const side of [-1,1]){
      const x=side*.06139;
      b.patch('trim',44,2,(u,v)=>{
        const r=.0527+v*.004;
        return p(x+r*Math.cos(u*TAU),r*Math.sin(u*TAU),.001+.003*Math.sin(Math.PI*v));
      },rear,0x4b4640);
    }
    const col=wheelCenter;
    rod(b,'trim',[dialX,.719,-.530],plus(col,[0,-.022,-.043]),.050,ebony,20,.040);
    rod(b,'trim',plus(col,[0,-.024,-.058]),col,.030,0x15161a,20,.034);
    for(const side of [-1,1]){
      const a=[dialX+.037*side,.779,-.411],d=[dialX+.126*side,.802,-.394];
      rod(b,'vinyl',a,d,.008,ebony,8,.006);
      rod(b,'vinyl',d,plus(d,[side*.044,.005,.005]),.011,matte,12,.015);
      rod(b,'trim',plus(d,[side*.027,.003,.003]),plus(d,[side*.031,.004,.004]),.014,0x88827a);
    }
  }

  function meterNeedles(materials,body){
    const pivots=[];
    for(const side of [-1,1]){
      const b=new GeometryBatch(materials);
      b.face('needles',[[-.011,-.0015,0],[.048,-.00085,0],[.048,.00085,0],[-.011,.0015,0]],rear,0xff632b);
      rod(b,'needles',[0,0,0],[0,0,.004],.0051,0x171719,14);
      const meter=b.build(side<0?'Speedometer':'Tachometer');
      meter.position.set(dialX+side*.06139,dialY,dialZ+.004);
      meter.rotation.x=dialTilt;
      body.add(meter);pivots.push(meter);
    }
    return (speed,rpm)=>{
      pivots[0].rotation.z=-dialAngle(clamp(Math.abs(speed)/50,0,1));
      pivots[1].rotation.z=-dialAngle(clamp(rpm/8000,0,1));
    };
  }


  function steeringWheel(materials,body){
    const b=new GeometryBatch(materials);
    const grip=(u,v,r=0)=>{
      const a=TAU*u,c=TAU*v,thumb=.0035*Math.max(0,Math.cos(2*a))**12;
      const span=wheelRadius+(.0145+thumb+r)*Math.cos(c)-thumb;
      return [span*Math.cos(a),span*Math.sin(a),(.0155+r)*Math.sin(c)];
    };
    b.patch('vinyl',72,12,grip,(u,v)=>[Math.cos(u*TAU)*Math.cos(v*TAU),
      Math.sin(u*TAU)*Math.cos(v*TAU),Math.sin(v*TAU)],0x292225);
    // Parting seam of the wrapped rim, tangent to the visible inner bevel.
    b.patch('vinyl',72,1,(u,v)=>grip(u,.333+v*.014,.0006),rear,0x503733);
    for(const a of [0,Math.PI,Math.PI*1.5]){
      const cs=Math.cos(a),sn=Math.sin(a),bottom=sn<-.5;
      const at=(u,v,d=0)=>{
        const span=mix(.033,.162,u),w=(v-.5)*mix(.057,bottom?.038:.036,u);
        return [cs*span-sn*w,sn*span+cs*w-(bottom?0:.008),-.019+.019*u+d];
      };
      b.patch('vinyl',5,6,(u,v)=>at(u,v,.010*Math.sin(Math.PI*v)),rear,ebony);
      b.patch('vinyl',3,2,(u,v)=>at(u,v,-.007),front,ebony);
      for(const k of [0,1])b.patch('vinyl',3,1,(u,v)=>at(u,k,-.007*v),
        [-sn*(k-.5),cs*(k-.5),0],ebony);
      if(!bottom)b.patch('vinyl',2,5,(u,v)=>at(.46+u*.26,.21+.57*v,.013*Math.sin(Math.PI*(.21+.57*v))),
        rear,0x51403d);
    }
    // A shallow tapered horn pad with a recessed TOYOTA mark.
    const rounded=t=>Math.sign(t)*Math.abs(t)**.55;
    const pad=(u,v)=>{
      const x=rounded(Math.cos(u*TAU)),y=rounded(Math.sin(u*TAU)),a=Math.PI*v;
      return [(.076+.004*y)*x*Math.sin(a),-.009+.045*y*Math.sin(a),-.011+.026*Math.cos(a)];
    };
    b.patch('vinyl',28,10,pad,(u,v)=>[Math.cos(u*TAU)*Math.sin(v*Math.PI),
      Math.sin(u*TAU)*Math.sin(v*Math.PI),Math.cos(v*Math.PI)],0x352a2a);
    printPanel(b,'horn',quadUV.map(([u,v])=>[(u-.5)*.085,-.008+(v-.5)*.020,.0176-.0006*(1-v)]));
    const wheel=b.build('Three-spoke leather wheel');
    wheel.position.fromArray(wheelCenter);wheel.rotation.x=wheelTilt;body.add(wheel);
    return wheel;
  }

  function consoleTrim(b){
    // Transmission tunnel, stitched gaiter and the five-speed floor lever.
    crossSection(b,'cloth',-.131,.131,[
      [.276,.590],[.327,.597],[.353,.559],[.416,-.190],[.520,-.643],[.280,-.785]
    ],plum);
    crossSection(b,'trim',-.108,.108,[
      [.313,.409],[.411,.354],[.443,.274],[.457,-.208],[.488,-.389],[.390,-.448]
    ],umber);
    box(b,'vinyl',[0,.461,-.196],[.203,.023,.189],ebony,.064);
    box(b,'trim',[0,.474,-.196],[.171,.010,.169],0x655250,.064);
    const folds=[[0,.075],[.011,.072],[.018,.046],[.029,.060],[.037,.055],[.041,.038],[.052,.043],
      [.061,.034],[.086,.018],[.105,.016]];
    const signed=x=>Math.sign(x)*Math.abs(x)**.62;
    function gaiter(u,v){
      const a=u*TAU,[h,r]=folds[Math.round(v*(folds.length-1))],rip=.006*Math.sin(3*a+v*6)*Math.sin(Math.PI*v);
      return [(r+rip)*signed(Math.cos(a)),.469+h+.007*Math.sin(a*2+.74)*Math.sin(v*Math.PI),
        -.195+.030*v+(r+.4*rip)*signed(Math.sin(a))];
    }
    b.patch('vinyl',20,folds.length-1,gaiter,u=>[Math.cos(u*TAU),.57,Math.sin(u*TAU)],0x302529);
    for(const a of [.14,.65])tube(b,'vinyl',folds.map((_,i)=>gaiter(a,i/(folds.length-1))),.0012,welt,4);
    rod(b,'metal',[0,.563,-.165],[0,.615,-.154],.009,0xaca5a5,12);
    const knob=[[.590,.013],[.608,.022],[.631,.029],[.646,.026],[.651,.019],[.652,.001]];
    b.patch('vinyl',20,knob.length-1,(u,v)=>{
      const [y,r]=knob[Math.round(v*(knob.length-1))];
      return [r*Math.cos(TAU*u),y,-.155+r*Math.sin(TAU*u)];
    },u=>[Math.cos(u*TAU),.12,Math.sin(u*TAU)],0x282327);
    printPanel(b,'shift',quadUV.map(([u,v])=>[(u-.5)*.029,.6525,-.155-(v-.5)*.029]),up);
    // Independent handbrake with stitched boot, push button and centre box.
    const pivot=[.059,.454,.161],grip=[.062,.527,-.054];
    rod(b,'vinyl',pivot,[.060,.484,.074],.035,plum,10,.016);
    rod(b,'metal',[.060,.484,.074],grip,.011,0x454248,9);
    rod(b,'vinyl',[.061,.49,.053],grip,.015,0x2e2225,12,.017);
    rod(b,'metal',grip,plus(grip,[0,.002,-.012]),.008,0xad9c92,12);
    box(b,'trim',[-.039,.451,.041],[.102,.013,.203],ebony);
    box(b,'vinyl',[-.039,.458,.041],[.087,.004,.189],0x171416);
    box(b,'trim',[0,.456,.266],[.182,.104,.195],plum);
    padded(b,'vinyl',[0,.516,.263],[.193,.200,.041],0x5a3135,.015,-Math.PI/2);
    box(b,'trim',[0,.503,.160],[.059,.013,.016],ebony);
  }


  function seating(b){
    const [x,y,w,h]=panelInk.fabric;
    const check=(u,v)=>[(x+u*w)/1024,1-(y+(1-v)*h)/1024];
    // Joined face, bolsters, return, back and crown. The same edge samples
    // are used on the cloth and on the piping, even at close inspection.
    function bucket(cx,vertical){
      const rows=vertical?6:5,steps=rows*3;
      const depth=vertical?.103:.107,dir=vertical?front:up;
      const rearDir=scale(dir,-1);
      const half=t=>vertical?.145-.022*t+.006*Math.sin(t*Math.PI):mix(.154,.139,t);
      const at=(x,t,d)=>vertical
        ?[cx+x,.463+.446*t,.039+.112*t-d]
        :[cx+x,.463+.026*(1-t)**3+d,-.353+.400*t];
      const face=(u,t)=>{
        const q=2*u-1,wave=(1-Math.cos(t*rows*TAU))*(1-q*q);
        return at(q*half(t),t,.008*q*q+.003*wave);
      };
      const back=(u,t)=>at((2*u-1)*half(t),t,-depth);
      const ring=[[0,.008],[.009,.014],[.024,.040],[.040,.048],[.055,.033],
        [.063,.004],[.063,-.052],[.055,-.084],[.028,-depth],[0,-depth]];
      const bolster=(side,u,t)=>{
        const [x,d]=ring[Math.round((ring.length-1)*u)],wave=Math.sin(t*Math.PI);
        const dx=half(t)+x*(.84+.16*wave);
        return at(side*dx,t,d>.008?.008+(d-.008)*(.26+.93*wave):d);
      };
      b.patch('clothInsert',8,steps,face,dir,0xffffff,check);
      b.patch('cloth',1,steps,back,rearDir,plum);
      for(const s of [-1,1]){
        const edge=(u,t)=>bolster(s,u,t);
        const normal=u=>{
          const i=Math.round(u*(ring.length-1));
          const a=ring[Math.max(0,i-1)],c=ring[Math.min(ring.length-1,i+1)];
          return plus([s*(a[1]-c[1]),0,0],scale(dir,c[0]-a[0]));
        };
        b.patch('cloth',ring.length-1,steps,edge,normal,oxblood);
        tube(b,'cloth',Array.from({length:13},(_,i)=>edge(0,i/12)),.0015,welt,4);
      }
      // Crown at the upper seat seam, nose at the front of the squab.
      // Closed underneath as well so the cloth never floats over its shell.
      for(const t of [0,1]){
        const n=vertical?(t?up:down):(t?rear:front);
        const pad=vertical&&t?[[0,1,1],[.040,.934,.94],[.072,.840,.84],
          [.089,.715,.59],[.096,.553,.28],[.099,.17,0]]:
          [[0,1,1],[.021,.993,.87],[.032,.940,.51],[.035,.72,0]];
        function cap(p,v){
          const [h,r,thick]=pad[Math.round(v*(pad.length-1))],base=at(0,t,-depth*.48);
          const q=plus(p,scale(n,h));
          q[0]=cx+(p[0]-cx)*r;
          if(vertical)q[2]=mix(base[2],p[2],thick)+n[1]*h*.17;
          else q[1]=mix(base[1],p[1],thick);
          return q;
        }
        for(const [cols,panel] of [[8,face],[1,back],[9,(u,v)=>bolster(-1,u,v)],[9,(u,v)=>bolster(1,u,v)]]){
          b.patch('cloth',cols,pad.length-1,(u,v)=>cap(panel(u,t),v),n,oxblood);
        }
        if(vertical&&t){
          const label=(u,v)=>{
            const p=cap(face(.5+(u-.5)*.365,1),v);
            p[2]-=.0015;return p;
          };
          const [lx,ly,lw,lh]=panelInk.belt;
          b.patch('clothInsert',4,1,(u,v)=>label(1-u,(1+v)/(pad.length-1)),front,0xffffff,
            (u,v)=>[(lx+lw*u)/1024,1-(ly+lh*(1-v))/1024]);
        }
      }
    }

    for(const s of [-1,1]){
      const cx=.345*s;
      // Steel runners, tilt lever and the separate rear belt stalk.
      for(const x of [-.156,.156])box(b,'trim',[cx+x,.344,-.073],[.047,.087,.451],ebony);
      box(b,'vinyl',[cx,.378,-.107],[.392,.083,.463],plum);
      rod(b,'metal',[cx+s*.185,.444,.072],[cx+s*.228,.444,.072],.041,rubber,16);
      rod(b,'vinyl',[cx+s*.218,.444,.072],[cx+s*.233,.444,.072],.033,plum,14);
      rod(b,'trim',[s*.169,.355,.146],[s*.119,.497,.066],.013,rubber,6);
      box(b,'vinyl',[s*.116,.497,.059],[.036,.057,.044],ebony,.24);
      box(b,'trim',[s*.117,.522,.065],[.026,.010,.032],0xad2a20,.24);
      bucket(cx,false);bucket(cx,true);
      // Padded open head restraint over two plated rods.
      const soft=x=>Math.sign(x)*Math.abs(x)**.62;
      b.patch('vinyl',28,12,(u,v)=>{
        const a=TAU*u,c=TAU*v,r=(1+Math.cos(c))*.5;
        const x=soft(Math.cos(a))*mix(.061,.124,r),h=1.091+soft(Math.sin(a))*mix(.029,.081,r);
        return [cx+x,h,.211+(h-1.091)*.18+.036*soft(Math.sin(c))];
      },(u,v)=>[Math.cos(TAU*u)*Math.cos(TAU*v),Math.sin(TAU*u)*Math.cos(TAU*v),Math.sin(TAU*v)],plum);
      for(const x of [-.069,.069]){
        rod(b,'metal',[cx+x,.980,.208],[cx+x,1.026,.206],.006,0xc8b9ab);
        rod(b,'trim',[cx+x,.976,.208],[cx+x,1.003,.207],.012,ebony);
      }
      // Front seatback storage and moulded edge.
      const pocket=(u,v)=>{
        const t=.084+.441*v;
        return [cx+(u-.5)*.300,.463+.446*t,.143+.112*t+.009*v*(1-(u*2-1)**2)];
      };
      b.patch('vinyl',6,3,pocket,rear,0x673238);
      tube(b,'cloth',Array.from({length:9},(_,i)=>pocket(i/8,1)),.0025,welt,5);
    }
    // Narrow rear squab sits between the wheel housings. The upper pads
    // spread out above the arches directly below the quarter windows.
    cushion(b,0,[[.299,.421,.181,.601],[.410,.507,.196,.625],[.493,.510,.188,.627],
      [.520,.451,.170,.639],[.528,.032,.022,.644]],oxblood);
    for(const s of [-1,1]){
      cushion(b,s*.258,[[.485,.241,.079,.807],[.557,.252,.065,.831],[.686,.268,.059,.885],
        [.844,.273,.058,.944],[.908,.269,.049,.970],[.925,.255,.043,.978],[.930,.001,.001,.979]],plum);
      const torso=(u,v)=>{
        const t=smooth(v,.14,.80),x=mix(.071,.362+.068*t,u);
        return [s*x,.530+.340*v,.731+.133*v+.003*(1-Math.cos(10*Math.PI*v))*u*(1-u)*4+.005*(2*u-1)**2];
      };
      const lap=(u,v)=>[s*mix(.071,.362,u),.533+.003*Math.cos(8*Math.PI*v),.464+.276*v];
      b.patch('clothInsert',6,15,torso,front,0xe5d4d1,check);
      b.patch('clothInsert',3,12,lap,up,0xe5d4d1,check);
      for(const edge of [0,1]){
        tube(b,'cloth',Array.from({length:11},(_,i)=>torso(edge,i/10)),.0016,welt,4);
        b.patch('cloth',4,15,(u,v)=>{
          const p=torso(edge,v),sign=edge?1:-1;
          p[0]+=s*sign*.063*u;
          p[2]-=.024*Math.sin(Math.PI*u)-.048*u*u*u;
          return p;
        },front,oxblood);
      }
      b.patch('cloth',6,4,(u,v)=>plus(torso(u,1),[0,.040*v,.082*v*v]),front,oxblood);
      b.patch('cloth',3,4,(u,v)=>plus(lap(u,0),[0,-.088*v*v,-.027*v]),[0,.6,-1],oxblood);
      for(const edge of [0,1])b.patch('cloth',3,12,(u,v)=>{
        const p=lap(edge,v);p[0]+=s*(edge?1:-1)*.064*u;p[1]-=.048*u*u;return p;
      },up,oxblood);
      box(b,'vinyl',[s*.049,.535,.689],[.034,.023,.064],ebony);
      box(b,'trim',[s*.049,.548,.681],[.025,.008,.028],0x923429);
      stitchedBelt(b,[[s*.578,1.025,1.064],[s*.498,.884,.867],[s*.446,.640,.744]],.042,ebony);
    }
    // Carpeted parcel board, split trim channels and perforated speaker grilles.
    crossSection(b,'cloth',-.647,.647,[[.650,1.852],[.779,1.854],[.811,1.783],[.862,.967],[.650,.890]],0x513a3b);
    for(const s of [-1,1]){
      const x=s*.448,z=1.239;
      const ellipse=(u,v)=>[x+.138*v*Math.cos(TAU*u),.850-.005*v*v-.007*v*Math.sin(TAU*u),
        z+.093*v*Math.sin(TAU*u)];
      b.patch('trim',24,4,ellipse,up,0x201c1d);
      for(let i=-6;i<=6;i++){
        const width=.237*Math.sqrt(1-(i/7)**2);
        box(b,'trim',[x,.852-.001*i,z+i*.012],[width,.004,.004],0x483b39,.065);
      }
      tube(b,'trim',[[x,.842,1.307],[s*.541,.837,1.432],[s*.662,.874,1.692]],.0017,0x191516,4);
    }
  }

  function doorCards(b){
    for(const s of [-1,1]){
      const inwards=[-s,0,0];
      const strip=(mat,z0,z1,rows,color)=>{
        b.patch(mat,2,rows.length-1,(u,v)=>{
          const [x,y]=rows[Math.round(v*(rows.length-1))];
          return [s*x,y,mix(z0,z1,u)];
        },inwards,color);
      };
      // Return the door cards under the painted beltline. The drip at
      // the back of the quarter slopes down into the liftback jamb.
      strip('trim',-.750,.551,[[.689,.272],[.682,.320],[.678,.414],[.681,.650],[.688,.800],[.697,.826],[.722,.835],[.733,.836]],plum);
      strip('trim',-.735,.550,[[.687,.744],[.672,.773],[.672,.811],[.685,.824],[.727,.835]],umber);
      strip('cloth',-.684,.468,[[.678,.473],[.671,.492],[.672,.717],[.682,.757]],oxblood);
      const quarter=[[.643,.264],[.631,.625],[.652,.771],[.705,.833],[.725,.841]];
      b.patch('trim',16,quarter.length-1,(u,v)=>{
        const z=mix(.508,1.774,u),[x,y]=quarter[Math.round(v*(quarter.length-1))];
        return [s*(x-.021*v*smooth(z,1.44,1.774)),y+.013*v*v*Math.sin(Math.PI*u),z];
      },inwards,plum);
      strip('cloth',.574,1.492,[[.629,.655],[.650,.774],[.682,.813]],oxblood);
      // Tubbed inner quarters arch over the rear suspension towers.
      const tub=[[.399,.294],[.394,.594],[.399,.628],[.416,.655],
        [.437,.665],[.589,.671],[.653,.694],[.669,.698]];
      strip('vinyl',.761,1.670,tub,plum);
      b.face('vinyl',[...tub.map(([x,y])=>[s*x,y,.761]),[s*.657,.296,.761]],front,plum);
      box(b,'vinyl',[s*.563,.682,.811],[.148,.017,.105],umber);
      box(b,'trim',[s*.562,.692,.810],[.087,.011,.068],ebony);
      box(b,'vinyl',[s*.562,.698,.804],[.073,.005,.047],0x573937);
      for(const [z0,z1,y] of [[-.701,.464,.783],[.606,1.518,.815]]){
        tube(b,'vinyl',[[s*.668,y,z0],[s*.668,y+.003,z1]],.003,0x9a6357,5);
      }
      // Handle escutcheon and chrome latch with a red lock indicator.
      box(b,'trim',[s*.663,.709,-.221],[.020,.058,.153],0x321e20);
      box(b,'trim',[s*.652,.709,-.221],[.006,.043,.132],0x181619);
      box(b,'metal',[s*.645,.709,-.223],[.011,.015,.092],0xb0a59e);
      box(b,'trim',[s*.643,.714,-.171],[.008,.022,.014],0xab3830);
      box(b,'trim',[s*.657,.751,-.084],[.030,.042,.085],0x392524);
      box(b,'trim',[s*.641,.751,-.084],[.006,.028,.057],ebony);
      // Z-shaped padded pull and door pocket with switching recess.
      const top=[s*.610,.717,.211],mid=[s*.613,.592,.068],low=[s*.619,.590,-.199];
      for(const [a,d] of [[top,mid],[mid,low],[top,[s*.680,.717,.211]],[low,[s*.680,.590,-.201]]])
        rod(b,'vinyl',a,d,.024,umber,8);
      box(b,'trim',[s*.631,.570,-.058],[.076,.032,.307],plum);
      box(b,'vinyl',[s*.615,.615,-.135],[.039,.009,.104],ebony);
      for(const z of [-.162,-.118])box(b,'vinyl',[s*.616,.622,z],[.027,.012,.028],0x383135,.12);
      box(b,'trim',[s*.659,.396,-.101],[.050,.090,.574],0x46252a);
      box(b,'trim',[s*.654,.440,-.101],[.026,.007,.540],0x281b20);
      // Front belts draped from the B-pillars with a buckle tongue and guide.
      box(b,'vinyl',[s*.602,1.148,.458],[.044,.048,.059],ebony);
      stitchedBelt(b,[[s*.602,1.148,.461],[s*.577,.769,.416],[s*.563,.326,.411]],.047,0x302c2e,inwards);
      box(b,'metal',[s*.570,.785,.415],[.014,.048,.048],0x807a73);
      box(b,'vinyl',[s*.560,.797,.415],[.015,.020,.047],ebony);
    }
  }


  function headlining(b){
    const sand=0xac9990,marl=0x806963;
    b.patch('cloth',16,6,(u,v)=>{
      const q=2*u-1,p=roofPanel(q,v);
      return [q*.602,p[1]-.020,mix(windHead-.014,.680,v)];
    },down,sand);
    // Return the exterior weatherstrips onto the headlining and pillars.
    for(const back of [false,true]){
      const inset=back?.944:.935,sill=back?.042:.064,top=back?.952:.932;
      const at=(r,t)=>{
        const p=panePoint(back,r,t);
        return [p[0],p[1]-.010,p[2]+(back?-.007:.007)];
      };
      for(const [from,to] of [[0,sill],[top,1]]){
        b.patch('trim',24,1,(u,v)=>at(2*u-1,mix(from,to,v)),[0,-1,back?-1:1],rubber);
      }
      for(const s of [-1,1]){
        const f=[-s,-.7,back?-1:1];
        b.patch('trim',2,12,(u,v)=>at(s*mix(inset,1,u),v),f,rubber);
        b.patch('vinyl',4,12,(u,v)=>{
          const p=at(s*mix(1,inset,u),v);
          p[0]-=s*.029*Math.sin(u*Math.PI);
          p[1]-=.009*(1-u);p[2]+=(back?-1:1)*(.028*(1-u));
          return p;
        },f,marl);
      }
    }
    for(const s of [-1,1]){
      const edge=(u,v)=>{
        const z=mix(.696,1.553,v),y=mix(1.229,.934,v);
        const p=cabinSide(s,z,y,-.009),q=panePoint(true,s,mix(1,.147,v));
        q[0]-=s*.012;q[1]-=.009;
        return p.map((n,i)=>mix(n,q[i],u));
      };
      b.patch('trim',4,12,edge,[-s,-.4,-.5],marl);
      b.face('trim',[edge(0,1),edge(1,1),[s*.690,.812,1.869],[s*.696,.829,1.496]],[-s,0,0],marl);
      b.face('trim',[[s*.683,.783,1.756],[s*.684,.845,1.767],[s*.688,.853,1.515],[s*.683,.781,1.450]],[-s,0,0],umber);
      // The belt anchor trim sits behind the painted B-pillar, inside
      // both the window rake and the turned edge of the headlining.
      const rail=[[.432,1.260],[.474,1.125],[.548,.842]];
      tube(b,'trim',rail.map(([z,y])=>cabinSide(s,z,y,-.033)),.023,0x3c3230,9);
      // Keep the headlining welt inside the folded drip rail even where
      // the pillars taper inwards. It used to pass through the outer skin.
      tube(b,'trim',[[s*.592,1.257,windHead+.015],[s*.593,1.257,.658]],.012,marl,7);
      padded(b,'cloth',[s*.321,1.261,-.100],[.412,.129,.020],sand,.016,Math.PI/2-.042);
      rod(b,'trim',[s*.106,1.260,-.154],[s*.542,1.260,-.154],.005,marl);
      box(b,'trim',[s*.116,1.261,-.154],[.023,.033,.024],marl);
    }
    // Return at the bottom of the hatch. It hides the reverse face of the
    // exterior folded deck and leaves the parcel shelf cleanly bounded.
    b.patch('vinyl',26,3,(u,v)=>{
      const x=(u-.5)*1.398,p=panePoint(true,2*u-1,.045);
      return [x,mix(.773,p[1]-.012,v),mix(1.766,p[2]-.021,v)];
    },[0,1,-1],umber);
    box(b,'trim',[0,1.273,.298],[.119,.017,.078],marl);
    box(b,'trim',[0,1.261,.298],[.084,.010,.066],0xd8c9ae);
    // Bolt the stalk to the header with a gap behind the mirror housing.
    padded(b,'vinyl',[0,1.186,-.226],[.203,.063,.028],ebony,.010);
    insetPanel(b,'mirrors',.191,.051,.006,(x,y)=>[x,1.186+y,-.208+.023*x-.033*y],rear,0x8a9296);
    box(b,'vinyl',[0,1.152,-.207],[.024,.010,.012],ebony);
    rod(b,'trim',[0,1.202,-.235],[0,1.262,-.174],.009,graphite);
    box(b,'vinyl',[0,1.265,-.162],[.082,.033,.054],ebony);
  }

  function cabin(b){
    // Floor over the chassis pan. Leave the whole volume up to the beltline
    // open for the footwells, pedals, console and front and rear seat pads.
    box(b,'cloth',[0,.285,.010],[1.373,.016,1.542],0x66323b);
    box(b,'trim',[0,.541,-.752],[1.408,.533,.057],plum);
    for(const s of [-1,1]){
      box(b,'cloth',[s*.373,.298,-.483],[.435,.009,.453],plum);
      box(b,'trim',[s*.365,.305,-.510],[.195,.007,.193],0x522c32);
      for(let j=-4;j<=4;j++)box(b,'trim',[s*.365,.309,-.510+j*.019],[.176,.004,.004],0x633139);
    }
    headlining(b);
    doorCards(b);
    dashboard(b);
    consoleTrim(b);
    seating(b);
  }


  // A period full-face shell, shoulder harness and gloves for road views.
  // Bucket seats and belt guides belong to the parked body, the worn gear
  // follows the driver when switching between inspection and driving.
  // Two-link arms, skinned into the existing suit and trim batches. The
  // wheel rotates around a raked column. At high lock the leather slides
  // through the driver's palms, keeping both hands within reach.
  function rigDriver(b,grip,arms,eye,helmetCounts){
    const driver=b.build('Driver'),T=THREE;
    const hub=new T.Vector3(dialX,grip[1],grip[2]);
    driver.userData.eye=eye;
    // Skip just the helmet indices for the eye camera. A long near clip
    // cuts through the A-pillars, especially with a wide phone viewport.
    // Keep the whole helmet in every shadow, mirror and exterior pass.
    for(const [key,count] of Object.entries(helmetCounts)){
      const part=driver.getObjectByName(key),g=part.geometry;
      part.onBeforeRender=(_r,_scene,camera)=>{
        if(camera.userData.driverEye===driver.id)g.setDrawRange(count,g.index.count-count);
      };
      part.onAfterRender=()=>g.setDrawRange(0,Infinity);
    }
    const pose=new T.Matrix4(),elbow=new T.Vector3(),wrist=new T.Vector3();
    const axis=new T.Vector3(),turnAxis=new T.Vector3(),pole=new T.Vector3();
    const q=new T.Quaternion(),v=new T.Vector3(),e=new T.Vector3();
    function rotation(matrix,pivot,delta,quaternion){
      matrix.makeRotationFromQuaternion(quaternion);
      matrix.setPosition(v.copy(pivot).applyMatrix4(matrix).negate().add(delta));
    }
    const smooth=T.MathUtils.smoothstep;
    const limbs=arms.map(({path,start,end})=>{
      const shoulder=path[1],bend=path[4],hand=path[8];
      const upper=shoulder.distanceTo(bend),lower=bend.distanceTo(hand);
      const neutral=hand.clone().sub(shoulder).normalize();
      const normal=bend.clone().sub(shoulder);
      normal.addScaledVector(neutral,-normal.dot(neutral)).normalize();
      const along=bend.clone().sub(shoulder).normalize(),fore=hand.clone().sub(bend).normalize();
      const a=new T.Matrix4(),z=new T.Matrix4();
      const parts=['cloth','trim'].map(key=>{
        const {position,normal}=driver.getObjectByName(key).geometry.attributes;
        const from=start[key],to=end[key];
        const w=new Float32Array(to-from);
        for(let i=from;i<to;i+=3){
          // Spread a bend across neighbouring rings in the sleeve. Gloves
          // and cuffs ride the wrist without distorting the fingers.
          let best=Infinity,t=8;
          if(key==='cloth')for(let j=1;j<path.length;j++){
            const p=path[j-1];
            e.subVectors(path[j],p);
            v.fromArray(position.array,i).sub(p);
            const u=clamp(v.dot(e)/e.lengthSq(),0,1),d=v.addScaledVector(e,-u).lengthSq();
            if(d<best){best=d;t=j-1+u;}
          }
          const low=smooth(t,3.1,5.5),high=smooth(t,6.1,8);
          w[i-from]=1-low;w[i-from+1]=low-high;w[i-from+2]=high;
        }
        return {from,to,w,position,normal,p:position.array.slice(from,to),n:normal.array.slice(from,to)};
      });
      return {shoulder,bend,hand,upper,lower,neutral,normal,along,fore,a,z,parts};
    });
    for(const key of ['cloth','trim']){
      const g=driver.getObjectByName(key).geometry;
      // Positions and normals move only in these two driver batches.
      g.attributes.position.setUsage(T.DynamicDrawUsage);
      g.attributes.normal.setUsage(T.DynamicDrawUsage);
      g.boundingSphere.radius+=.16;
    }
    let last=0;
    function steerDriver(wheel){
      const angle=wheel.rotation.z,lock=.97;
      const yaw=Math.abs(angle)<.52?angle:Math.sign(angle)*(.52+(lock-.52)*Math.tanh((Math.abs(angle)-.52)/(lock-.52)));
      if(yaw===last || !driver.visible)return;
      last=yaw;
      turnAxis.set(0,-Math.sin(wheel.rotation.x),Math.cos(wheel.rotation.x));
      rotation(pose,hub,hub,q.setFromAxisAngle(turnAxis,yaw));
      for(const {shoulder,bend,hand,upper,lower,neutral,normal,along,fore,a,z,parts} of limbs){
        wrist.copy(hand).applyMatrix4(pose);
        axis.subVectors(wrist,shoulder);
        const span=axis.length(),d=(upper*upper-lower*lower+span*span)/(2*span);
        axis.divideScalar(span);
        pole.copy(normal).applyQuaternion(q.setFromUnitVectors(neutral,axis));
        elbow.copy(shoulder).addScaledVector(axis,d).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-d*d)));
        rotation(a,shoulder,shoulder,q.setFromUnitVectors(along,e.subVectors(elbow,shoulder).normalize()));
        rotation(z,bend,elbow,q.setFromUnitVectors(fore,e.subVectors(wrist,elbow).normalize()));
        for(const {p,n,w,from,position,normal} of parts){
          const aa=a.elements,zz=z.elements,rr=pose.elements;
          for(let i=0;i<p.length;i+=3){
            const s=w[i],t=w[i+1],u=w[i+2];
            for(let j=0;j<3;j++){
              const x=s*aa[j]+t*zz[j]+u*rr[j],y=s*aa[j+4]+t*zz[j+4]+u*rr[j+4];
              const h=s*aa[j+8]+t*zz[j+8]+u*rr[j+8];
              position.array[from+i+j]=yaw===0?p[i+j]:x*p[i]+y*p[i+1]+h*p[i+2]+s*aa[j+12]+t*zz[j+12]+u*rr[j+12];
              normal.array[from+i+j]=yaw===0?n[i+j]:x*n[i]+y*n[i+1]+h*n[i+2];
            }
          }
        }
      }
      for(const {position,normal} of limbs[0].parts){position.needsUpdate=true;normal.needsUpdate=true;}
    }
    return {driver,steerDriver};
  }

  function buildDriver(b,{grip=[.176,.821,-.322],stripe=0xb44032,paint=0xece5d8,helmetZ=.021,eye=[dialX,1.116,helmetZ+.038],beltAnchor=[.589,1.134,.443]}={}){
    const suit=0x3c4047,cuff=0x222329,lining=0x1b191b;
    const centre=dialX,arms=[];
    const offsets=()=>({cloth:b.buffer('cloth').p.length,trim:b.buffer('trim').p.length});
    // The driver sits back against the seat. Keep the shell below the
    // stowed sun visor and clear of the head restraint behind it.
    const helmet=p=>plus(p,[0,-.011,helmetZ]);
    function section(rows,a,v){
      const i=Math.min(rows.length-2,Math.floor(v*(rows.length-1)));
      const [y,w,f,r]=rows[i].map((x,j)=>mix(x,rows[i+1][j],v*(rows.length-1)-i));
      const c=Math.cos(a);
      return [centre+w*Math.sin(a),y,-.014-c*(c>0?f:r)];
    }
    function swept(mat,rows,n,color,pose=p=>p){
      b.patch(mat,n,rows.length-1,(u,v)=>pose(section(rows,(u-.5)*TAU,v)),
        u=>[Math.sin((u-.5)*TAU),0,-Math.cos((u-.5)*TAU)],color);
    }
    // The lower edge of the visor is stepped down on the nose. The eye
    // port, its rubber seal and hinge pins all follow the same shell.
    const shell=[
      [1.016,.087,.147,.073],[1.025,.096,.150,.083],[1.048,.105,.157,.097],
      [1.088,.111,.156,.110],[1.129,.116,.139,.116],[1.160,.114,.135,.113],
      [1.187,.110,.121,.106],[1.212,.096,.102,.093],[1.235,.071,.074,.070],
      [1.248,.037,.042,.041],[1.253,.001,.001,.001]
    ];
    swept('trim',shell,24,paint,helmet);
    swept('trim',[[1.006,.064,.110,.050],[1.015,.089,.147,.075],[1.024,.098,.152,.085]],20,lining,helmet);
    const visor=(u,v,seal,d)=>{
      const k=u*2-1,a=k*(seal?1.42:1.375)*(1-.121*(2*v-1)**4);
      const low=(seal?.288:.306)+.066*Math.pow(Math.abs(k),4);
      const high=(seal?.555:.531)-.048*Math.pow(Math.abs(k),4);
      const pt=helmet(section(shell,a,mix(low,high,v)));
      return plus(pt,[Math.sin(a)*d,0,-Math.cos(a)*d]);
    };
    const normal=a=>[Math.sin(a),0,-Math.cos(a)];
    const forward=u=>normal(2.8*(u-.5));
    b.patch('trim',20,4,(u,v)=>visor(u,v,true,.004),forward,0x161517);
    b.patch('metal',20,4,(u,v)=>visor(u,v,false,.007+.003*Math.sin(v*Math.PI)),forward,0x243344);
    b.patch('trim',20,1,(u,v)=>visor(u,.825+.183*v,false,.010),forward,0x19181b);
    for(const side of [-1,1]){
      const pin=helmet([centre+.114*side,1.123,-.031]);
      rod(b,'trim',plus(pin,[-side*.004,0,0]),plus(pin,[.004*side,0,0]),.015,0x232024,12);
      rod(b,'metal',plus(pin,[side*.004,0,0]),plus(pin,[.007*side,0,0]),.008,0x908781,8);
      // Rising paint stripe just below the shield.
      b.patch('trim',12,1,(u,v)=>{
        const t=.202+.046*v-.071*Math.sin(u*Math.PI),a=side*(.45+u*(Math.PI-.45));
        return plus(helmet(section(shell,a,t)),[.004*Math.sin(a),0,-.004*Math.cos(a)]);
      },u=>normal(side*(.45+u*(Math.PI-.45))),stripe);
      for(let j=0;j<3;j++)b.patch('trim',1,1,(u,v)=>{
        const a=side*(.057+.108*j+.049*u);
        return plus(helmet(section(shell,a,.176+.046*v)),[0,0,-.0008]);
      },front,lining);
    }
    // A second, narrow character line on the brow rolls above the hinges.
    b.patch('trim',24,1,(u,v)=>{
      const a=(u-.5)*TAU;
      return plus(helmet(section(shell,a,.594+.015*v+.047*Math.cos(a))),[.002*Math.sin(a),0,-.002*Math.cos(a)]);
    },u=>normal((u-.5)*TAU),stripe);
    const helmetCounts={trim:b.buffer('trim').idx.length,metal:b.buffer('metal').idx.length};
    swept('cloth',[[.468,.123,.087,.071],[.555,.142,.099,.074],[.721,.134,.074,.099],
      [.886,.149,.084,.122],[.943,.177,.072,.115],[.975,.152,.064,.098],
      [.994,.107,.059,.077],[1.003,.050,.047,.051]],16,suit);
    swept('cloth',[[.982,.079,.064,.077],[.996,.072,.066,.070],[1.029,.059,.051,.055]],12,cuff);
    // Black webbing runs over the right shoulder into the centre buckle.
    stitchedBelt(b,[beltAnchor,[.491,.995,.063],[.475,.991,-.041],[.458,.953,-.079],
      [.368,.837,-.100],[.251,.641,-.100],[.124,.500,.047]],.048,0x181719,front);
    stitchedBelt(b,[[.371,.846,-.103],[.408,.898,-.096]],.035,0x8d3a36,front);
    tube(b,'trim',[[centre,.989,-.080],[centre,.948,-.088],[centre,.891,-.099],
      [centre,.740,-.090],[centre,.568,-.115]],.003,0x1e1c1e,4);
    box(b,'trim',[centre,.970,-.087],[.009,.019,.004],0x93908b,.205);
    for(const s of [-1,1]){
      const thigh=[centre+s*.103,.515,-.021],knee=[centre+s*.110,.521,-.321];
      const ankle=[centre+s*.101,.356,-.531];
      rod(b,'cloth',thigh,knee,.078,0x363a41,9,.063);
      rod(b,'cloth',knee,ankle,.064,0x363a41,9,.040);
      rod(b,'trim',ankle,plus(ankle,[0,.008,-.100]),.041,0x24211f);
      // Soft, continuous sleeves turn at the elbow and meet the rim at
      // nine and three. The fingers curl around the turned leather.
      const sleeve=[
        [.117,.966,.020,.019],[.139,.939,.001,.053],[.156,.903,-.024,.054],
        [.175,.798,-.088,.048],[.185,.763,-.114,.046],[.190,.757,-.137,.042],
        [.186,.789,-.195,.043],[.176,.839,-.262,.033],[.169,.851,-.288,.026]
      ];
      // Adapt the forearm to each wheel's radius, rake and offset from
      // the seat. Preserve the shoulder and soften the bend at the elbow.
      const p=i=>{
        const [x,y,z]=sleeve[i],t=Math.max(0,i-3)/5;
        return [centre+s*(x+t*(grip[0]-.175)),y+t*(grip[1]-.851),z+t*(grip[2]+.324)];
      };
      const fabric=(u,v,d=0)=>{
        const i=Math.round(v*(sleeve.length-1)),a=TAU*u;
        const f=unit(cross(minus(p(Math.min(i+1,sleeve.length-1)),p(Math.max(i-1,0))),right));
        return plus(p(i),scale(plus([Math.cos(a),0,0],scale(f,Math.sin(a))),sleeve[i][3]+d));
      };
      const start=offsets();
      b.patch('cloth',12,8,fabric,(u,v)=>minus(fabric(u,v),p(Math.round(8*v))),suit);
      tube(b,'cloth',sleeve.slice(0,8).map((_,i)=>fabric(s>0?0:.5,i/8,.0004)),.0025,stripe,5);
      rod(b,'cloth',p(7),p(8),.035,cuff,12,.030);
      rod(b,'cloth',p(7),plus(p(7),scale(minus(p(8),p(7)),.30)),.0356,lining,12,.035);
      rod(b,'cloth',p(7),plus(p(7),scale(minus(p(8),p(7)),.078)),.036,stripe,12,.036);
      const glove=(x,y,z)=>[centre+s*(grip[0]+x),grip[1]+y,grip[2]+z-y*.335];
      const rows=[[-.043,.001,.001,.006],[-.038,.020,.013,.013],[-.026,.030,.021,.013],
        [-.010,.033,.026,.015],[.011,.032,.027,.013],[.028,.029,.019,.010],
        [.037,.020,.010,.006],[.040,.001,.001,.004]];
      const palm=(u,v,d=0)=>{
        const [y,w,h,z]=rows[Math.round(v*(rows.length-1))];
        return glove(.004+(w+d)*Math.cos(u*TAU),y,z+(h+d)*Math.sin(u*TAU));
      };
      const outward=u=>[s*Math.cos(u*TAU),0,Math.sin(u*TAU)];
      b.patch('trim',16,rows.length-1,palm,outward,0x363638);
      b.patch('trim',7,4,(u,v)=>palm(.084+.25*u,(1+4*v)/7,.0012),u=>outward(.084+.25*u),0x232428);
      for(let j=0;j<4;j++){
        const y=.029-.018*j;
        const finger=[glove(.023,y,.010),glove(.023,y,-.010),glove(.012,y,-.022),
          glove(-.009,y,-.023),glove(-.021,y,-.013),glove(-.021,y,-.002)];
        tube(b,'trim',finger,.0095,0x29282a,7);
      }
      tube(b,'trim',[glove(-.011,.002,.028),glove(-.025,.016,.025),glove(-.027,.037,.015),
        glove(-.019,.049,.006)],.013,0x303034,9);
      tube(b,'trim',[glove(.022,-.018,.030),glove(.023,-.004,.037),glove(.023,.009,.034),
        glove(.020,.021,.028)],.0018,0xbdbcb4,4);
      arms.push({start,end:offsets(),path:sleeve.map((_,i)=>new THREE.Vector3(...p(i)))});
    }
    return rigDriver(b,grip,arms,eye,helmetCounts);
  }


  // The bumper skin wraps the corners in plan before it dies into the
  // side moulding. Both the grille recess and the turn signals use this
  // section for depth, including the narrow returns around the opening.
  const frontBumper=[[.190,-.092],[.198,-.087],[.206,-.090],[.250,-.083],
    [.276,-.066],[.294,-.039],[.310,-.013],[.329,-.004],[.370,0],[.379,0],
    [trimLow,0],[trimMid,0],[.481,-.002],[.495,-.009],[trimHigh,-.027]];
  const rearBumper=[[.239,-.074],[.257,-.057],[.285,-.029],[.323,-.008],
    [.362,0],[.398,0],[trimLow,-.003],[trimMid,-.004],[.466,-.011],[.475,-.022],[.480,-.043]];
  const frontDepth=bodyCurve(frontBumper),rearDepth=bodyCurve(rearBumper);
  const grilleEdge=.471;
  function bumperPoint(side,x,y,depth=0) {
    const bow=(side<0?.020:.016)*(x/.675)**2;
    const z=side<0?2.104+frontDepth(y):2.101+rearDepth(y);
    return [x,y,side*(z-bow+depth)];
  }
  function bumper(b,side) {
    const nose=side<0,profile=nose?frontBumper:rearBumper;
    const middle=nose?front:rear;
    function corner(s,y,t) {
      const p=bumperPoint(side,s*.675,y),off=nose?frontDepth(y):rearDepth(y);
      const edge=(nose?.802:.806)+.32*off;
      const v=1-t;
      return [s*(.675*v*v+edge*t*(2-t)),y,
        v*v*p[2]+2*v*t*(p[2]-side*.010)+t*t*side*(1.96+.41*off)];
    }
    function wrap(s,y,t) {
      // The moulding runs on to the wheel opening and ends beneath the arch lip.
      const over=clamp((y-tireRadius)/(archH+archBand),0,1),reach=(archR+archBand)*Math.sqrt(1-over*over)-.010;
      const a=corner(s,y,1),z=mix(a[2],nose?frontAxle-reach:rearAxle+reach,t);
      const p=sideAt(s,z,y,y>=trimMid&&y<=trimHigh?.0099:.0011);
      if(nose)p[1]-=.013*t*(1-smooth(y,.190,.280));
      p[0]=mix(a[0],p[0],smooth(t,0,1));
      return p;
    }
    const layers=nose?[0,9,10,11,14]:[0,6,7,10];
    for(let i=1;i<layers.length;i++){
      const first=layers[i-1],count=layers[i]-first;
      const y=v=>profile[first+Math.round(v*count)][0];
      const stripe=profile[first][0]===trimLow||(!nose && profile[first][0]===trimMid);
      const mat=stripe?'paint':'blackTrim',color=stripe?white:0x25272a;
      const hole=nose&&(i===2||i===3);
      if(!hole)b.patch(nose?'trim':mat,18,count,(u,v)=>bumperPoint(side,mix(-grilleEdge,grilleEdge,u),y(v)),middle,nose?graphite:color);
      for(const s of [-1,1]){
        b.patch(nose?'trim':mat,5,count,(u,v)=>bumperPoint(side,s*mix(grilleEdge,.675,u),y(v)),middle,nose?graphite:color);
        b.patch(mat,10,count,(u,v)=>corner(s,y(v),u),u=>[s*u,0,side*(1-u)],color);
        b.patch(mat,10,count,(u,v)=>wrap(s,y(v),u),[s,0,0],color);
      }
    }
    for(const [h,normal] of [[profile[0][0],down],[profile.at(-1)[0],up]]){
      const ret=(p,v)=>plus(p,[0,-normal[1]*v*.007,-side*v*.084]);
      b.patch('trim',20,1,(u,v)=>ret(bumperPoint(side,mix(-.675,.675,u),h),v),normal,rubber);
      for(const s of [-1,1]){
        b.patch('trim',10,1,(u,v)=>{
          const p=corner(s,h,u);p[2]-=side*v*.084*(1-u);p[0]-=s*v*.077*u;return p;
        },normal,rubber);
        b.patch('trim',10,1,(u,v)=>{
          const p=wrap(s,h,u);p[0]-=s*v*.077;return p;
        },normal,rubber);
      }
    }
  }

  function rearFascia(b) {
    const p=(x,y,lift=0)=>{
      const q=x/.751;
      const taper=(sideAt(1,1.98,y)[0]-.751)*q**5;
      // A small ducktail overhangs the upright hatch face.
      return [x+taper,y,1.980+(.040+.024*(.68-y)+.016*smooth(y,.795,.850))*(1-q**4)+lift];
    };
    const panel=(finish,x0,x1,y0,y1,color,lift=0,uv=quadUV)=>{
      const at=(u,v)=>p(mix(x0,x1,u),mix(y0,y1,v),lift);
      const shade=(u,v)=>[mix(uv[0][0],uv[1][0],u),mix(uv[0][1],uv[3][1],v)];
      b.patch(finish,Math.max(2,Math.ceil(Math.abs(x1-x0)/.085)),1,at,rear,color,shade);
    };
    const brow=q=>deck(1.98)+.004*(1-q*q);
    const rows=[0,.25,.52,.74,.82,.87,.91,.947,.975,1];
    b.patch('paint',36,rows.length-1,(u,v)=>{
      const q=2*u-1;
      return p(.751*q,mix(.562,brow(q),rows[Math.round(v*(rows.length-1))]));
    },rear,white);
    panel('blackTrim',-.751,.751,.430,.563,0x1f2022);
    // Rolled transverse fold above the badges. The short upper return starts
    // exactly at the last deck row and curls into the upright hatch face.
    const fold=(q,v)=>{
      const a=hoodAt(1.98,q*(width(1.98)-.048)),c=p(.751*q,brow(q));
      const mid=[mix(a[0],c[0],.72),c[1]+.0045*(1-q*q),c[2]];
      return a.map((x,i)=>(1-v)**2*x+2*v*(1-v)*mid[i]+v*v*c[i]);
    };
    b.patch('paint',40,6,(u,v)=>fold(2*u-1,v),[0,1,1],white);
    // A single black garnish continues under both lamp clusters. The outboard
    // indicator shares a rounded corner with its bezel, then returns onto
    // the quarter. Its flutes keep their spacing across the tangent.
    panel('blackTrim',-.702,.702,.465,.709,0x191b1d,.007);
    panel('blackTrim',-.702,.702,.695,.711,0x2a2d2f,.011);
    for(const side of [-1,1]){
      const lens=(mat,x0,x1,y0,y1,color,lift=.016)=>panel(mat,side*x0,side*x1,y0,y1,color,lift);
      lens('blackTrim',.244,.702,.499,.692,0x232426,.012);
      const optic=(finish,x0,x1,y0,y1,color)=>{
        b.patch(finish,8,6,(u,v)=>{
          const bulge=.0055*(1-(2*u-1)**4)*(1-(2*v-1)**4);
          return p(side*mix(x0,x1,u),mix(y0,y1,v),.017+bulge);
        },rear,color,(u,v)=>[finish==='lens'?.9*u:u,v]);
      };
      // Early three-door cluster: tall red, red over reverse, tall red, then
      // an amber indicator about as wide as the first red and its divider.
      const low=.511,high=.656;
      optic('tail',.251,.372,low,high,0xffffff);
      optic('tail',.376,.463,.591,high,0xffffff);
      optic('reverseLens',.376,.463,low,.587,0xb9bbb8);
      optic('tail',.467,.566,low,high,0xffffff);
      optic('lens',.570,.702,low,high,0xff8a1c);
      const bend=(u,y,d)=>{
        const a=p(side*.702,y,d),c=sideAt(side,1.956,y,.001+d*.66),k=1-u;
        return [k*k*a[0]+2*u*k*(c[0]-side*.010)+u*u*c[0],y,
          k*k*a[2]+2*u*k*(a[2]-.006)+u*u*c[2]];
      };
      for(const [mat,y0,y1,d,color] of [['blackTrim',.474,.709,.013,0x1f2223],
        ['lens',low,high,.017,0xff8a1c]]){
        const h=(u,v)=>{
          const q=clamp((u-.62)/.38,0,1),r=.018*(1-Math.sqrt(1-q*q));
          return mix(y0+r,y1-r,v);
        };
        b.patch(mat,8,4,(u,v)=>bend(u,mix(y0,y1,v),d+.002*Math.sin(v*Math.PI)),
          u=>[side*u,0,1-u],color,(u,v)=>[.12+.36*u,v]);
        b.patch(mat,14,4,(u,v)=>{
          const y=h(u,v);
          const z=mix(1.956,d===.013?1.887:1.899,u);
          const lift=.001+(d+.002*Math.sin(v*Math.PI))*.66;
          return sideAt(side,z,y,lift*(1-(mat==='lens'?.20:.56)*u*u));
        },[side,0,0],color,(u,v)=>[.48+.36*u,v]);
      }
      for(const y of [.499,.659])lens('blackTrim',.244,.701,y,y+.010,0x2a2d30,.019);
      // Stepped black shelf and the rolled top edge of the tail panel.
      for(const [height,reach,mat,color] of [[.486,.025,'blackTrim',0x292c2f],[.701,.013,'metal',0x525551]]){
        b.patch(mat,12,4,(u,v)=>{
          const z=reach*(1-.35*smooth(u,.8,1))+.002*Math.sin(v*Math.PI);
          return p(side*mix(.238,.700,u),height+.008*v,z);
        },rear,color);
      }
    }
    panel('marks',-.672,-.320,.738,.783,0xffffff,.0045,atlasUV('apex'));
    panel('marks',.411,.712,.737,.783,0xffffff,.0045,atlasUV('tailBadge'));
    rod(b,'metal',p(.008,.784,.002),p(.008,.784,.008),.013,0xa8a9a4,14);
    rod(b,'trim',p(.008,.784,.008),p(.008,.784,.009),.008,0x252728,12);
    panel('blackTrim',-.242,.242,.472,.700,0x202325,.014);
    panel('marks',-.074,.074,.665,.696,0xffffff,.017,atlasUV('maker'));
    panel('trim',-.170,.170,.482,.655,0x383935,.018);
    panel('marks',-.165,.165,.486,.651,0xffffff,.021,atlasUV('plate'));
    for(const side of [-1,1]){
      const globe=(x,y,d)=>p(side*(.197+x),.556+y,d);
      box(b,'blackTrim',globe(0,0,.028),[.048,.053,.028],0x1f2123);
      insetPanel(b,'blackTrim',.051,.054,.009,(x,y)=>globe(x,y,.043+.006*Math.cos(y/.054*Math.PI)),rear,0x2d3032);
      insetPanel(b,'lens',.010,.038,.004,(x,y)=>globe(x-.025,y,.045-.007*x/.010),rear,0xe3e5d6);
      for(const y of [.498,.643])rod(b,'metal',p(side*.157,y,.020),p(side*.157,y,.026),.0045,0x80857e,7);
    }
    // Follow the actual hatch skin from the hinge, around the rolled fold
    // and down to the lamp garnish. The gap stays seated through each corner.
    for(const side of [-1,1]){
      const q=.975*side,seam=[];
      for(let i=0;i<=24;i++)seam.push(plus(panePoint(true,q,1-i/24),[0,.0013,0]));
      for(const z of [1.95,1.98])seam.push(hoodAt(z,q*(width(z)-.048),.0013));
      for(let i=1;i<=6;i++)seam.push(plus(fold(q,i/6),[0,.0012,.0012]));
      for(const y of [.806,.780,.755,.731,.712])seam.push(p(q*.751,y,.0014));
      tube(b,'trim',seam,.0025,gap,6);
    }
    // Rolled stainless exhaust tip with a recessed, open bore.
    const tip=(u,r,z)=>[-.555+r*Math.cos(TAU*u),.227+r*Math.sin(TAU*u),z];
    const pipe=[[.047,1.788],[.048,1.947],[.050,2.064],[.051,2.075],[.050,2.079],[.046,2.080],[.042,2.078],[.041,2.072]];
    b.patch('metal',24,pipe.length-1,(u,v)=>tip(u,...pipe[Math.round(v*(pipe.length-1))]),
      (u,v)=>[(1-2*v)*Math.cos(TAU*u),(1-2*v)*Math.sin(TAU*u),v>.45?1:0],0xa2a5a4);
    b.patch('trim',24,2,(u,v)=>tip(u,.041*(1-Math.max(0,2*v-1)),mix(2.072,1.993,v)),rear,0x16171a);
    rod(b,'metal',[-.555,.237,1.572],[-.555,.236,1.814],.081,0x494c4b,18);
  }

  function nose(b,raised,closed) {
    const inner=lampEdge(lampStart,false),edge=lampEdge(lampStart,true);
    const bow=(x,y,proud=0)=>[x,y,-2.040+.037*(Math.abs(x)/.739)**3-proud+.12*(y-.548)];
    const ramp=(x,t)=>{
      const a=bow(x,.601),p=hoodAt(lampStart,x);
      // The sheet metal rolls down over the grille with a tight radius.
      const k=1-t,y=p[1]-.010,z=a[2]+.006;
      return [x,k*k*a[1]+2*k*t*y+t*t*p[1],k*k*a[2]+2*k*t*z+t*t*p[2]];
    };
    const press=pressColumns.length-1;
    b.patch('paint',2*press,7,(u,v)=>{
      const i=Math.round(u*2*press)-press;return ramp(Math.sign(i)*pressColumns[Math.abs(i)]*inner,v);
    },[0,1,-1],white);
    b.patch('trim',18,1,(u,v)=>bow(mix(-inner,inner,u),mix(.497,.602,v),-.024),front,0x15181b);
    // Upper intake. A bright folded rail runs in front of the recessed fins.
    for(const [y0,y1,depth,color] of [[.502,.516,.002,0x232629],[.547,.559,.009,0x707573],[.589,.601,.001,0x242629]]){
      b.patch('blackTrim',20,4,(u,v)=>bow(mix(-inner,inner,u),mix(y0,y1,v),depth+.002*Math.sin(v*Math.PI)),front,color);
      if(depth===.009)b.patch('metal',20,2,(u,v)=>bow(mix(-inner,inner,u),
        y1-.003+.003*v,depth+.001+.0005*Math.sin(Math.PI*v)),[0,.45,-1],0x969794);
      for(const y of [y0,y1]){
        b.patch('trim',20,1,(u,v)=>bow(mix(-inner,inner,u),y,mix(-.025,depth,v)),y===y0?down:up,graphite);
      }
    }
    for(let i=-4;i<=4;i++){
      const x=i*.084;
      box(b,'blackTrim',bow(x,.551,-.010),[.004,.083,.026],0x34383a);
    }

    // A deep moulded passage surrounds the lower grille. Keep the joint
    // square to the front face even where the bumper turns toward the wing.
    const low=.379,high=trimMid;
    const strip=(x,y,d)=>bumperPoint(-1,x,y,-d);
    b.patch('trim',18,1,(u,v)=>strip(mix(-grilleEdge,grilleEdge,u),mix(low,high,v),.073),front,0x121416);
    for(const y of [low,high])b.patch('trim',18,2,(u,v)=>strip(mix(-grilleEdge,grilleEdge,u),y,.074*v),
      y===low?up:down,0x303234);
    for(const s of [-1,1])b.patch('trim',2,2,(u,v)=>strip(s*grilleEdge,mix(low,high,v),.074*u),[-s,0,0],graphite);
    for(const x of [-.455,-.372,-.283,-.194,-.105,0,.105,.194,.283,.372,.455])
      box(b,'blackTrim',strip(x,.418,.038),[.005,.081,.039],0x484a4a);
    b.patch('blackTrim',18,1,(u,v)=>strip(mix(-grilleEdge,grilleEdge,u),mix(.415,.420,v),.024),front,0x353839);
    insetPanel(b,'trim',.235,.064,.004,(x,y)=>strip(x,.418+y,.012),front,0x1a1c1e);
    b.patch('marks',4,1,(u,v)=>strip(mix(.112,-.112,u),mix(.389,.447,v),.010),front,0xffffff,
      (u,v)=>{const uv=atlasUV('noseBadge');return [mix(uv[0][0],uv[1][0],u),mix(uv[0][1],uv[3][1],v)];});
    const plate=[[.165,.182,-2.087],[-.165,.182,-2.087],[-.165,.347,-2.106],[.165,.347,-2.106]];
    b.face('trim',plate.map(([x,y,z])=>[x*1.035,.2645+(y-.2645)*1.05,z+.003]),front,graphite);
    b.face('marks',plate,front,0xffffff,atlasUV('plate'));
    box(b,'trim',[0,.2645,-2.056],[.339,.161,.068],0x1c1e1f,-.115);

    for(const s of [-1,1]){
      // Return both sides of the slot to a dark inner headlamp bucket.
      // This also closes the slim gap beside a raised pod at grazing angles.
      b.patch('trim',2,2,(u,v)=>bow(s*inner,mix(.489,.602,v),mix(-.048,.001,u)),[-s,0,0],0x222529);
      b.patch('trim',2,2,(u,v)=>[s*mix(inner-.109,edge+.004,u),mix(.460,.636,v),-1.937],front,0x1d2021);
      b.patch('trim',1,3,(u,v)=>ramp(s*mix(inner-.0002,inner+.003,u),v),[0,1,-1],0x242726);
      // Amber side unit wrapping to the outermost corner of the grille.
      const rail=(x,v)=>ramp(s*x,v);
      const bumperTop=(x,y,d=0)=>bow(s*x,y,d);
      const corner=(y,d=0)=>sideAt(s,lampStart,y,d);
      // The wing tip and its lamp turn the corner on one radius.
      const turnIn=(a,c,u)=>[a[0]+(c[0]-a[0])*u+.8*u*(1-u)*(c[0]-a[0]),mix(a[1],c[1],u),mix(a[2],c[2],u)+.8*u*(1-u)*(a[2]-c[2])];
      // Meet the wing on its own rows, where the top edge turns fastest.
      const h0=deck(lampStart),turns=[0,...[.74,.87,.947,.984,1].map(t=>(mix(.562,h0,t)-.601)/(h0-.601))];
      const flare=(u,t)=>{
        const v=turns[Math.round(t*5)];
        const a=rail(edge,v),y=mix(.601,deck(lampStart),v);
        const c=corner(y);return turnIn(a,c,u);
      };
      b.patch('paint',8,5,flare,[s,.6,-.5],white);
      for(const [mat,k,j,color] of [['trim',0,0,rubber],['lens',.008,.003,0xff8f1e]]){
        b.patch(mat,8,5,(u,v)=>{
          const y=mix(trimHigh+k,.601-k,v);
          const a=bumperTop(edge,y,j),c=corner(y,.002+j+.0025*Math.sin(Math.PI*v));
          const p=turnIn(a,c,u);p[1]=y;return p;
        },[s,0,-1],color,(u,v)=>[.12+.24*u,v]);
        b.patch(mat,10,5,(u,v)=>{
          const z=mix(lampStart,-1.783-k,u),y=mix(trimHigh+k,.601-k+.005*u,v);
          return sideAt(s,z,y,.002+j+.0025*Math.sin(Math.PI*v));
        },[s,0,0],color,(u,v)=>[.08+.88*u,v]);
      }
      const center=s*.577;
      const turn=(x,y,d)=>bumperPoint(-1,center+x,.419+y,d);
      insetPanel(b,'trim',.185,.075,.011,(x,y)=>turn(x,y,.002),front,rubber);
      insetPanel(b,'lens',.166,.062,.007,(x,y)=>turn(x,y,.004+.003*(1-(y/.031)**2)),front,0xff8a1c,5,5);
      for(const q of [-1,1])rod(b,'metal',turn(q*.071,0,.005),turn(q*.071,0,.008),.0033,0x8c806d,7);
      // Bolt-on yellow driving lamps sit on the apron, with a black cast
      // rim, nickel retaining shoulder and convex fluted lens.
      const fog=(x,y,d)=>[s*.449+x,.231+y,-2.042-d+.07*y+.04*s*x];
      // Zinc-plated swivel and the two cheek screws under the bumper.
      box(b,'metal',fog(0,.066,.015),[.047,.009,.027],0x777773);
      for(const f of [-1,1]){
        box(b,'blackTrim',fog(f*.019,.061,.012),[.005,.025,.030],graphite);
        rod(b,'metal',fog(f*.020,.062,.014),fog(f*.026,.062,.014),.0054,0xb5b2a9,6);
      }
      const surround=[[.170,.109,.002],[.168,.108,.024],[.163,.101,.028],[.153,.095,.032]];
      box(b,'trim',fog(0,0,-.008),[.168,.112,.057],0x25272a);
      for(let i=0;i<surround.length;i++){
        const [w,h,d]=surround[i];
        insetPanel(b,i===2?'metal':'blackTrim',w,h,.018,(x,y)=>fog(x,y,d),front,i===2?0x878373:0x282a2b);
      }
      insetPanel(b,'fog',.148,.090,.012,(x,y)=>fog(x,y,.034+.0045*(1-(y/.045)**2)),front,0xffc21a,5,6);

      // The lid occupies a real opening in the wing. Its transverse end
      // follows the bonnet in both poses and folds over the sealed beam.
      const cover=(u,v,gap=0,lift=0)=>{
        const z=mix(lampStart+gap,lampEnd-gap,v),x=mix(lampEdge(z,false)+gap,lampEdge(z,true)-gap,u);
        return hoodAt(z,s*x,lift);
      };
      closed.patch('trim',10,20,(u,v)=>cover(u,v,0,-.0015),up,0x202326);
      closed.patch('paint',10,20,(u,v)=>cover(u,v,.0036,.0015),up,white);
      // The lid and its rolled nose are one pressing.
      closed.patch('paint',10,2,(u,v)=>{
        const a=rail(mix(inner+.0027,edge-.0003,u),1),c=cover(u,0,.0036,.0015);return a.map((x,k)=>mix(x,c[k],v));
      },up,white);
      for(const u of [0,1])tube(closed,'trim',[...Array.from({length:8},(_,i)=>plus(rail(u?edge:inner,i/8),[0,.0006,-.0006])),
        cover(u,0,0,.0012),cover(u,.05,0,.0012)],.0024,gap,5);
      closed.patch('paint',10,7,(u,v)=>rail(mix(inner+.0027,edge-.0003,u),v),[0,1,-1],white);
      closed.patch('trim',10,3,(u,v)=>bumperTop(mix(inner,edge,u),mix(.497,.601,v)),front,0x25282a);
      closed.patch('lens',10,4,(u,v)=>bumperTop(mix(inner+.006,edge-.005,u),mix(.514,.594,v),
        .003+.003*Math.sin(v*Math.PI)),front,0x878e8f);
      const beam=(x,y,d=0)=>{
        const q=x/.149;
        return [s*(.543+x),.711+y-.004*q,-1.991+.010*q+.120*y-d];
      };
      const peak=(u,v)=>{
        const x=(u-.5)*.294,a=beam(x,.095+.003*Math.sin(Math.PI*u),.021);
        const c=cover(u,1,.003,.0002);
        return [mix(a[0],c[0],v),mix(a[1],c[1],v)+.012*Math.sin(Math.PI*v),mix(a[2],c[2],v)];
      };
      raised.patch('trim',10,2,(u,v)=>beam((u-.5)*.287,mix(-.114,.094,v)),front,0x1c1f21);
      raised.patch('paint',12,8,peak,up,white);
      raised.patch('blackTrim',12,1,(u,v)=>plus(peak(u,0),[0,-.009*v,.001*v]),front,0x2a2c2e);
      raised.patch('trim',12,1,(u,v)=>{
        const p=peak(u,0),a=beam((u-.5)*.287,.090);
        return p.map((x,k)=>mix(x,a[k],v));
      },down,rubber);
      const foot=(u,t)=>{
        const a=bumperTop(mix(inner,edge,u),.505),c=beam((u-.5)*.287,-.111);
        return a.map((x,k)=>mix(x,c[k],t));
      };
      raised.patch('blackTrim',12,3,foot,front,0x202327);
      for(const u of [0,1]){
        const lateral=[s*(2*u-1),0,0];
        raised.patch('trim',9,2,(v,t)=>{
          const a=peak(u,v),c=cover(u,v,.001,-.005);
          if(!v)return a.map((x,k)=>mix(x,beam((u-.5)*.287,-.114)[k],t));
          return a.map((x,k)=>mix(x,c[k],t));
        },lateral,0x202225);
        raised.face('trim',[foot(u,0),foot(u,1),cover(u,0),cover(u,.18)],lateral,0x26282b);
        for(const v of [.20,.49]){
          const p=peak(u,v);p[1]-=.035;
          rod(raised,'metal',p,plus(p,scale(lateral,.003)),.0044,0x777975,8);
        }
      }
      raised.patch('trim',10,6,(u,v)=>cover(u,v,0,-.005),up,0x15181b);
      for(const target of [raised,closed]){
        for(const u of [0,1]){
          const line=Array.from({length:21},(_,i)=>cover(u,i/20,0,.0012));
          tube(target,'trim',line,.0024,gap,5);
        }
      }
      for(const [mat,w,h,d,color] of [['blackTrim',.265,.181,.005,0x303235],
        ['metal',.238,.162,.009,0x888d8c],['trim',.230,.154,.011,0x202326]]){
        insetPanel(raised,mat,w,h,.023,(x,y)=>beam(x,y,d),front,color);
      }
      insetPanel(raised,'head',.222,.147,.019,(x,y)=>beam(x,y,.013+.009*(1-(y/.074)**2)*(1-(x/.112)**2)),
        front,0xffffff,5,8);
    }
  }

  // Cross-section revolved around X. Traverse the bead outwards, then
  // return along the visible shelf so the casting faces the viewer.
  function turn(b,finish,profile,color,sides=48) {
    const last=profile.length-1;
    const ring=(u,v)=>{
      const [x,r]=profile[Math.round(v*last)];
      return [x,r*Math.cos(TAU*u),r*Math.sin(TAU*u)];
    };
    const outward=(u,v)=>{
      const j=Math.round(v*last),a=profile[Math.max(j-1,0)],c=profile[Math.min(j+1,last)];
      const dx=c[0]-a[0],dr=c[1]-a[1];
      return [-dr,dx*Math.cos(TAU*u),dx*Math.sin(TAU*u)];
    };
    b.patch(finish,sides,last,ring,outward,color,(u,v)=>[1-u,1-(profile[Math.round(v*last)][2]??v)]);
  }
  function rim(b) {
    // 185/60R14 on a 14 x 6 inch, four-lug graphite casting. The fasteners
    // and the dished barrel rotate around the same centre as the sidewall.
    const edge=[[-.084,.175,.000],[-.090,.204,.048],[-.0925,.233,.103],
      [-.090,.258,.153],[-.082,.276,.190],[-.067,.286,.228],[-.055,tireRadius,.263]];
    const tread=edge.slice();
    for(const x of [-.035,0,.035]){
      const t=.5+x*4.32;
      tread.push([x-.003,tireRadius,t-.013],[x-.002,tireRadius-.004,t-.009],
        [x+.002,tireRadius-.004,t+.009],[x+.003,tireRadius,t+.013]);
    }
    for(const [x,r,t] of edge.reverse())tread.push([-x,r,1-t]);
    turn(b,'tire',tread,0xffffff,56);
    turn(b,'rim',[[-.078,.159],[-.075,.176],[.079,.176],[.085,.182],[.088,.183]],0x3b3f40,56);
    // Turned outer lip, a flat step, then the dark barrel behind the spokes.
    turn(b,'rim',[[.088,.183],[.090,.181],[.089,.177],[.083,.175],[.081,.1725],[.071,.1705],[.069,.1665],[.058,.1655]],0x686c6d,56);
    turn(b,'rim',[[.058,.1655],[.050,.1635],[-.030,.158],[-.078,.159]],0x2b2e2f,56);
    turn(b,'metal',[[.088,.183],[.0905,.182],[.0907,.180],[.089,.179]],0xa9aaa5,56);
    turn(b,'brakeSteel',[[-.002,.113],[.007,.117],[.012,.115],[.012,.061],[.019,.052],[.019,.027]],0x8c8f8d);
    for(const r of [.087,.105])turn(b,'brakeSteel',[[.0124,r+.0006],[.0124,r-.00065]],0x616769);
    // A flat hub carries four countersunk nuts around a small pressed cap.
    turn(b,'rim',[[.030,.071],[.056,.073],[.0625,.071],[.0645,.068],[.0645,.030],[.0620,.028]],0x484c4d,40);
    turn(b,'rim',[[.0620,.0285],[.0735,.0270],[.0765,.0245],[.0780,.0190],[.0785,.0150]],0x2b2e30,28);
    turn(b,'metal',[[.0785,.0150],[.0795,.0140],[.0800,0]],0xb2b3ae,24);
    // Broad wedge spokes. Each face is narrowest near the hub, then fans out
    // into the rim. Drafted walls drop to a deep web behind the face.
    const face=[[.060,.0215],[.066,.0165],[.073,.0135],[.084,.0128],[.100,.0140],[.117,.0158],
      [.134,.0180],[.147,.0202],[.155,.0228],[.1605,.0272],[.1655,.0370]];
    const section=[[-1,.0065,-.034],[-1,.0030,-.016],[-1,.0006,-.0035],[-1,-.0012,-.0008],[-1,-.0035,0],
      [1,-.0035,0],[1,-.0012,-.0008],[1,.0006,-.0035],[1,.0030,-.016],[1,.0065,-.034]];
    for(let i=0;i<8;i++){
      const a=TAU*(i+.5)/8;
      const spoke=(u,v)=>{
        const [r,w]=face[Math.round(u*(face.length-1))],[side,grow,back]=section[Math.round(v*(section.length-1))];
        // Turn the flared ends around the axle so they stay inside the lip.
        const q=(r-.060)/.1055,bend=a+side*(w+grow)/r;
        const x=.0640-.011*Math.sin(Math.PI*Math.min(1,q*.80))**1.3-.004*q*q+back*(1-.45*q);
        return [x,r*Math.cos(bend),r*Math.sin(bend)];
      };
      b.patch('rim',face.length-1,section.length-1,spoke,(u,v)=>{
        const side=v<.5?-1:1,k=Math.abs(v-.5)>.25?1:0;
        return [1-k*.5,-side*k*Math.sin(a),side*k*Math.cos(a)];
      },0x505455);
    }
    for(let i=0;i<4;i++){
      const a=TAU*i/4,y=.05715*Math.cos(a),z=.05715*Math.sin(a);
      rod(b,'rim',[.055,y,z],[.0650,y,z],.0122,0x1e2021,12);
      rod(b,'metal',[.060,y,z],[.075,y,z],.0090,0xb5b5b0,6,.0084);
      rod(b,'metal',[.075,y,z],[.077,y,z],.0070,0x989d99,6,.0058);
    }
    rod(b,'rim',[.067,.0655,-.1545],[.084,.0655,-.1545],.0037,0x262928,6);
    rod(b,'metal',[.083,.0655,-.1545],[.088,.0655,-.1545],.0045,0x94958c,8);
  }

  function wheelBrake(b) {
    const anchor=(angle,r,x)=>[x,r*Math.cos(angle),r*Math.sin(angle)];
    b.patch('brakeSteel',10,4,(u,v)=>anchor(mix(2.42,3.20,u),.100+.025*v,.017+.007*Math.sin(v*Math.PI)),
      right,0x595a55);
    b.patch('brakeSteel',10,2,(u,v)=>anchor(mix(2.42,3.20,u),.125,mix(-.019,.020,v)),
      [0,-1,.30],0x51554f);
  }

  const model=window.TougeAE86={drawMarkings:decals};
  model.create=staged(function* createTrueno() {
    const finishes = materials(), fixed = new GeometryBatch(finishes);
    yield;
    const spans=shell(fixed);
    yield;
    glazing(fixed,spans);
    yield;
    cabin(fixed);
    yield;
    bumper(fixed, -1);
    bumper(fixed, 1);
    rearFascia(fixed);
    const raised=new GeometryBatch(finishes),closed=new GeometryBatch(finishes);
    nose(fixed,raised,closed);
    yield;
    const group = new THREE.Group();
    group.name = 'Toyota Sprinter Trueno AE86';
    const body = fixed.build('Bodywork');
    const wheelRim=steeringWheel(finishes,body),setMeters=meterNeedles(finishes,body);
    setMeters(0,850);
    const lampsUp=raised.build("Raised sealed-beam pods"),lampsDown=closed.build("Flush headlight covers");
    body.add(lampsUp,lampsDown);
    const {driver,steerDriver}=buildDriver(new GeometryBatch(finishes));body.add(driver);
    const suspension = new THREE.Group();
    suspension.name = 'Sprung chassis';
    suspension.rotation.order = 'ZXY';
    suspension.position.y = 0.36;
    body.position.y = -suspension.position.y;
    suspension.add(body);
    group.add(suspension);
    const wheelBatch = new GeometryBatch(finishes);
    rim(wheelBatch);
    yield;
    const wheel=wheelBatch.build('Four-lug eight-spoke wheel');
    const brakeBatch=new GeometryBatch(finishes);wheelBrake(brakeBatch);
    const caliper=brakeBatch.build('Stationary caliper');
    const wheels = [];
    for (const z of [frontAxle, rearAxle]) {
      for (const side of [-1, 1]) {
        const hub = new THREE.Group(), mirror = new THREE.Group();
        const spin=wheel.clone(),fixedBrake=caliper.clone();
        hub.name = z === frontAxle ? 'Front knuckle' : 'Rear hub';
        hub.position.set(side * (z===frontAxle?frontTrack:rearTrack), tireRadius, z);
        mirror.rotation.y = side < 0 ? Math.PI : 0;
        // The tread, rotor and casting rotate together inside the steering
        // knuckle. The brake caliper follows the steering and suspension.
        mirror.add(spin,fixedBrake);hub.add(mirror);group.add(hub);
        wheels.push({ hub, spin, side, steers: z === frontAxle });
      }
    }
    function setMotion({ wheelAngle = 0, rearWheelAngle = wheelAngle, steer = 0, brake = 0, speed = 0, rpm = 850,
      bodyRoll = 0, bodyPitch = 0, suspensionOffsets, reversing=false } = {}) {
      // The rubber stops limit compression before the upper tread reaches
      // the folded lip. Keep the four contact patches planted on the road.
      const stroke=.025;
      let load=0,angle=1,rise=0;
      for(let i=0;i<wheels.length;i++){
        const p=wheels[i].hub.position,closing=bodyPitch*p.z-bodyRoll*p.x;
        const offset=suspensionOffsets?.[i]||0;
        if(closing>0)angle=Math.min(angle,clamp((stroke-offset)/closing,0,1));
        load=Math.max(load,offset+closing-stroke);
        rise=Math.max(rise,offset-stroke);
      }
      suspension.position.y=.36+.40*load+.60*rise;
      const travel=.40+.60*angle;
      suspension.rotation.x=bodyPitch*travel;
      suspension.rotation.z=bodyRoll*travel;
      for (let i = 0; i < wheels.length; i++) {
        const w = wheels[i];
        w.hub.position.y = tireRadius + (suspensionOffsets ? suspensionOffsets[i] : 0);
        w.spin.rotation.x = -w.side * (w.steers ? wheelAngle : rearWheelAngle);
        if (w.steers) w.hub.rotation.y = steer;
      }
      wheelRim.rotation.z=steer*13.7;
      steerDriver(wheelRim);
      setMeters(speed,rpm);
      finishes.tail.emissiveIntensity=(lampsUp.visible?.49:.055)+2.35*clamp(brake,0,1);
      finishes.reverseLens.emissiveIntensity=reversing?1.24:0;
    }
    const setDisplayMode=parked=>{driver.visible=!parked;};
    function setNight(night){
      lampsUp.visible=night;lampsDown.visible=!night;
      finishes.fog.emissiveIntensity=night?.82:.025;
      finishes.instruments.emissiveIntensity=night?.44:.23;
      finishes.needles.emissiveIntensity=night?.42:.14;
    }
    setNight(false);
    return {group,body,driver,suspension,wheels,setMotion,setDisplayMode,setNight,headlampPoses:[lampsUp,lampsDown],
      mounts:{cabin:cabinView,cup:[.047,.834,-.582],headlamp:[.543,.711,-1.986],tailLamp:[.555,2.025],bonnetEye:[.14,1.04,-.77],bonnetLook:[.14,.52,-30],shadowSize:[2.28,4.65]},
      exhaustOutlets:[{position:[-.555,.227,2.079],direction:[0,0,1]}],
      axles:{front:frontAxle,rear:rearAxle,frontTrack,rearTrack,halfTrack:(frontTrack+rearTrack)/2,radius:tireRadius}};
  });
})();
