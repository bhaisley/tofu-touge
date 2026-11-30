// Check the mounted glass, cage clearance, rear livery, stop lamps and registration.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

async function check(){
  const source=process.argv[2]||path.join(__dirname,'../Tofu Touge.html');
  const local=!/^https?:/.test(source);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const page=await browser.newPage({offline:local,viewport:{width:1200,height:800}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
    await page.addInitScript(()=>{
      for(const name of ['TougeWorld','TougeDrive']){
        let implementation;
        Object.defineProperty(window,name,{get:()=>implementation,set:Base=>{
          implementation=class extends Base{constructor(...args){super(...args);window['test'+name]=this;}};
        }});
      }
    });
    await page.goto(local?pathToFileURL(path.resolve(source)).href:source);
    await page.locator('#view-car').click();
    await page.waitForFunction(()=>document.body.dataset.state==='viewcar');
    const report=await page.evaluate(()=>{
      const w=window.testTougeWorld,d=window.testTougeDrive;
      const glass=w.car.body.getObjectByName('hatchGlass').geometry;
      const {position,uv}=glass.attributes,rows=new Map(),edges=[[],[],[],[]];
      for(let i=0;i<position.count;i++){
        const u=uv.getX(i),v=uv.getY(i),offset=Math.abs(.5-u);
        if(!rows.has(v)||offset<rows.get(v).offset)rows.set(v,{v,offset,y:position.getY(i),z:position.getZ(i)});
        // Walk the single physical outline clockwise starting at the header.
        if(v===1)edges[0].push([u,i]);
        else if(u===1)edges[1].push([-v,i]);
        else if(v===0)edges[2].push([-u,i]);
        else if(u===0)edges[3].push([v,i]);
      }
      const points=[...rows.values()].sort((a,b)=>b.v-a.v);
      const rakes=points.slice(1).map((p,i)=>THREE.MathUtils.radToDeg(Math.atan2(points[i].y-p.y,p.z-points[i].z)));
      const header=points[0],sill=points.at(-1),dy=sill.y-header.y,dz=sill.z-header.z;
      const paneHeight=Math.hypot(dy,dz);
      // Project the crown onto the normal of the installed glass. A steep
      // mounting angle alone must not pass for actual transverse curvature.
      const middle=points.reduce((a,b)=>Math.abs(b.v-.5)<Math.abs(a.v-.5)?b:a);
      const crownMm=[.10,.90].map(u=>{
        let nearest=-1;
        for(let i=0;i<position.count;i++)if(uv.getY(i)===middle.v &&
          (nearest<0 || Math.abs(uv.getX(i)-u)<Math.abs(uv.getX(nearest)-u)))nearest=i;
        return 1000*((middle.y-position.getY(nearest))*dz-(middle.z-position.getZ(nearest))*dy)/paneHeight;
      });
      glass.computeBoundingBox();
      const width=glass.boundingBox.max.x-glass.boundingBox.min.x;
      const headerX=edges[0].map(([,i])=>position.getX(i));
      const headerWidthFraction=(Math.max(...headerX)-Math.min(...headerX))/width;
      const rearAxle=w.car.axles.rear;
      const paint=w.car.body.getObjectByName('paint').geometry.attributes.position;
      let roofSheetY=-Infinity;
      for(let i=0;i<paint.count;i++){
        const x=Math.abs(paint.getX(i));
        if(x>.10 && x<.50)roofSheetY=Math.max(roofSheetY,paint.getY(i));
      }
      const outline=edges.flatMap(edge=>edge.sort((a,b)=>a[0]-b[0]).map(([,i])=>new THREE.Vector3().fromBufferAttribute(position,i)));
      const key=(x,y,z)=>[x,y,z].map(value=>Math.round(value*100000)).join(',');
      const bond=w.car.body.getObjectByName('blackGlass').geometry.attributes.position,edgeVertices=new Set();
      for(let i=0;i<bond.count;i++)edgeVertices.add(key(bond.getX(i),bond.getY(i),bond.getZ(i)));
      const sealed=outline.filter(p=>edgeVertices.has(key(p.x,p.y,p.z))).length;
      function cut(poly,axis,station){
        const hits=[];
        for(let i=0;i<poly.length;i++){
          const a=poly[i],b=poly[(i+1)%poly.length],from=a[axis],to=b[axis];
          if(from!==to && station>=Math.min(from,to) && station<=Math.max(from,to))
            hits.push(THREE.MathUtils.lerp(a[1-axis],b[1-axis],(station-from)/(to-from)));
        }
        return [Math.min(...hits),Math.max(...hits)];
      }
      function bow(poly,span){
        const center=cut(poly,0,0)[1];
        return [-.4,.4].map(f=>(center-cut(poly,0,span*f)[1])/span);
      }
      const pane=outline.map(p=>[p.x,(p.y*dy+p.z*dz)/paneHeight]);
      const sillBow=bow(pane,width);
      // The eye and aim are in car coordinates. A square projection gives x/y
      // identical units for the direct-rear height, breadth and bow ratios.
      const rear=new THREE.PerspectiveCamera(15.2,1,.1,100);
      rear.position.set(0,1.29,7.20);rear.lookAt(0,.65,1.18);rear.updateMatrixWorld();
      const projected=p=>{const q=p.clone().project(rear);return [q.x,-q.y];};
      const mounted=outline.map(projected),xs=mounted.map(p=>p[0]),span=Math.max(...xs)-Math.min(...xs);
      const headerY=projected(new THREE.Vector3(0,header.y,header.z))[1];
      const sillY=projected(new THREE.Vector3(0,sill.y,sill.z))[1];
      const [left,right]=cut(mounted,1,THREE.MathUtils.lerp(headerY,sillY,.9));
      const mountedBreadth=(right-left)/span,mountedBow=bow(mounted,span);

      // Probe opposite faces at common points through the driver's head pad.
      // The cage tube must sit aft of the upholstery even where they overlap in a rear view.
      const localMesh=name=>{
        const mesh=w.car.body.getObjectByName(name);return new THREE.Mesh(mesh.geometry,mesh.material);
      };
      const cage=localMesh('satin'),upholstery=localMesh('interior'),ray=new THREE.Raycaster();
      let headrestGap=Infinity,pairedHits=0;
      ray.far=.47;
      for(let i=0;i<10;i++)for(let j=0;j<9;j++){
        const x=.24+i*.024,y=.958+j*.012;
        ray.ray.origin.set(x,y,.32);ray.ray.direction.set(0,0,1);
        const tube=ray.intersectObject(cage,false)[0];
        if(!tube)continue;
        ray.ray.origin.set(x,y,.78);ray.ray.direction.set(0,0,-1);
        const pad=ray.intersectObject(upholstery,false)[0];
        if(pad){headrestGap=Math.min(headrestGap,tube.point.z-pad.point.z);pairedHits++;}
      }
      const body=w.car.body,marks=body.getObjectByName('marks').geometry;
      // Trace the outside surface of both corners at the same heights as the
      // panels behind the wheels. The old pearl wedges interrupted the lower black.
      const skins=['paint','satin','flareGloss','moulding','trim'].map(localMesh);
      const bumperBands=[];
      ray.far=1.8;
      for(const side of [-1,1]){
        for(const [x,z,nx,nz] of [[.16,2.10,0,1],[.710,2.10,0,1],[.805,2.07,.7,.7],[.87,1.77,1,0],[.86,1.95,1,0]]){
          const out=new THREE.Vector3(nx*side,0,nz).normalize();
          const shades=[.24,.35,.414,.468,.514].map(y=>{
            ray.ray.origin.set(side*x,y,z).add(out);ray.ray.direction.copy(out).negate();
            const hit=ray.intersectObjects(skins,false)[0];
            if(!hit)throw new Error(`Missing rear skin at ${side*x}, ${y}, ${z}`);
            const albedo=new THREE.Color().fromBufferAttribute(hit.object.geometry.attributes.color,hit.face.a);
            return albedo.multiply(hit.object.material.color).getHex();
          });
          bumperBands.push({side,z,shades});
        }
      }
      const panels=[...skins,localMesh('blackGlass')];
      const garnish=[-.43,-.27,.27,.43].map(x=>{
        ray.ray.origin.set(x,.811,2.8);ray.ray.direction.set(0,0,-1);
        const hit=ray.intersectObjects(panels,false)[0];
        if(!hit)throw new Error('Missing boot skin at '+x);
        return hit.object===panels.at(-1)?'garnish':'paint';
      });
      const wingXs=[-.59,-.46,-.28,0,.28,.46,.59],wingStations=[1.890,1.985,2.075,2.107];
      const paintMesh=skins[0];
      function top(x,z){
        ray.ray.origin.set(x,1.60,z);ray.ray.direction.set(0,-1,0);
        const p=ray.intersectObject(paintMesh,false)[0]?.point;
        if(!p)throw new Error('Missing painted rear deck at '+x+', '+z);
        return p.y;
      }
      // Each rail starts on the painted side of the curved glass seal.
      // Measure both a raised section and a hollow against its end-to-end chord.
      const lowerGlass=edges[2].map(([,i])=>({x:position.getX(i),z:position.getZ(i)}));
      const deckDepartureMm=[-.56,-.48,-.38,0,.38,.48,.56].map(x=>{
        const sill=lowerGlass.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a);
        const from=sill.z+.012,to=1.765,first=top(x,from),last=top(x,to);
        let peak=0;
        for(let i=1;i<16;i++){
          const t=i/16,y=top(x,THREE.MathUtils.lerp(from,to,t));
          peak=Math.max(peak,Math.abs(y-THREE.MathUtils.lerp(first,last,t)));
        }
        return 1000*peak;
      });
      const wingY=wingStations.map(z=>wingXs.map(x=>top(x,z)));
      const wingEdge=wingXs.map(x=>{
        ray.ray.origin.set(x,wingY[0][3]-.002,2.7);ray.ray.direction.set(0,0,-1);
        const p=ray.intersectObject(paintMesh,false)[0]?.point;
        if(!p)throw new Error('Missing trailing edge at '+x);
        return p.z;
      });
      const spread=values=>Math.max(...values)-Math.min(...values);
      const wing={xs:wingXs,stations:wingStations,height:wingY[0][3],flatnessMm:1000*spread(wingY.flat()),
        edgeRunoutMm:1000*spread(wingEdge),edgeZ:wingEdge[3],endHeight:[top(-.689,2.015),top(.689,2.015)]};
      // The registration spans two triangles and shares one mount in both modes.
      // Read its two rendered triangles after the staged build has completed.
      const markPos=marks.attributes.position,plateCorners=[];
      for(let i=0;i<markPos.count;i++){
        const p=new THREE.Vector3().fromBufferAttribute(markPos,i);
        if(p.z>1.90 && p.y>.24 && p.y<.79 && Math.abs(p.x)>.161 && Math.abs(p.x)<.183 &&
          !plateCorners.some(q=>q.equals(p)))plateCorners.push(p);
      }
      if(plateCorners.length!==4)throw new Error('Expected one registration quad on the boot lid');
      plateCorners.sort((a,b)=>a.y-b.y || a.x-b.x);
      const [bl,br,tl,tr]=plateCorners;
      const platePoint=(u,v)=>bl.clone().lerp(br,u).lerp(tl.clone().lerp(tr,u),v);
      const plate={center:platePoint(.5,.5).toArray(),width:bl.distanceTo(br),height:tl.y-bl.y};
      function vertices(name){
        const attr=body.getObjectByName(name).geometry.attributes.position;
        return Array.from({length:attr.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(attr,i));
      }
      const outer=vertices('brake'),center=vertices('stopLamp');
      const lamps=[outer.filter(p=>p.x<0),center,outer.filter(p=>p.x>0)];
      const rightGuide=new THREE.Box3().setFromPoints(lamps[2]);
      const hookInnerX=Math.min(...lamps[2].filter(p=>p.y<rightGuide.min.y+.027).map(p=>p.x));
      const guide={inboard:rightGuide.min.x,hookInnerX,height:rightGuide.max.y-rightGuide.min.y};
      const stopBounds=new THREE.Box3().setFromPoints(center);
      d.place(1048);
      const gl=w.renderer.getContext();
      function pixel(point){
        const p=body.localToWorld(point.clone()).project(w.camera);
        return [(p.x*.5+.5)*gl.drawingBufferWidth,(p.y*.5+.5)*gl.drawingBufferHeight];
      }
      function sample(point){
        const [x,y]=pixel(point).map(Math.round),pixels=new Uint8Array(5*3*4);
        gl.readPixels(x-2,y-1,5,3,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let green=0;for(let i=1;i<pixels.length;i+=4)green+=pixels[i];
        return green/15;
      }
      function registration(parked){
        d.brake=0;w.render(1/60,d,false,parked?{yaw:3.1,pitch:.18,zoom:1}:null);
        w.camera.position.copy(w.rig.localToWorld(new THREE.Vector3(.035,1.60,4.35)));
        w.camera.lookAt(w.rig.localToWorld(new THREE.Vector3(0,.76,1.35)));
        w.camera.fov=29;w.camera.updateProjectionMatrix();w.sky.position.copy(w.camera.position);
        w.renderer.render(w.scene,w.camera);
        // Both artworks leave a broad strip of background below the lettering.
        return {plate:[.2,.5,.8].map(u=>sample(platePoint(u,.12))),driver:w.car.driver.visible};
      }
      const show=registration(true),road=registration(false);
      const lampNames=['left','center','right'];
      function chaseLights(mode){
        w.cameraMode=mode;w.cameraReady=false;d.brake=0;w.render(1/60,d,false);
        const regions=lamps.map(points=>{
          const pixels=points.map(pixel),xs=pixels.map(p=>p[0]),ys=pixels.map(p=>p[1]);
          const x=Math.floor(Math.min(...xs))-1,y=Math.floor(Math.min(...ys))-1;
          return {x,y,width:Math.ceil(Math.max(...xs))-x+2,height:Math.ceil(Math.max(...ys))-y+2};
        });
        function capture({x,y,width,height}){
          const data=new Uint8Array(width*height*4);
          gl.readPixels(x,y,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data);return data;
        }
        const coast=regions.map(capture);
        w.cameraReady=false;d.brake=1;w.render(1/60,d,false);
        return Object.fromEntries(regions.map((r,k)=>{
          const on=capture(r),columns=new Set();let bright=0;
          for(let i=0;i<on.length;i+=4){
            if(on[i]>on[i+1]+15 && on[i]-coast[k][i]>12){
              bright++;columns.add((i/4)%r.width);
            }
          }
          return [lampNames[k],{bright,litColumns:columns.size,width:r.width}];
        }));
      }
      return {minRake:Math.min(...rakes),maxRake:Math.max(...rakes),sillRake:rakes.at(-1),
        paneHeight,sillY:sill.y,centerDrop:-dy,width,headerWidthFraction,roofSheetY,
        headerAheadOfAxle:rearAxle-header.z,sillBehindAxle:sill.z-rearAxle,
        sillBow,mountedBreadth,mountedBow,crownMm,sealed,perimeter:outline.length,headrestGap,pairedHits,bumperBands,plate,garnish,wing,guide,deckDepartureMm,
        stopMin:stopBounds.min.toArray(),stopMax:stopBounds.max.toArray(),show,road,
        chase:chaseLights(0),lowChase:chaseLights(1),error:gl.getError()};
    });
    console.log(JSON.stringify(report,null,2));
    assert(report.minRake>1 && report.maxRake<50 && report.sillRake>8,'backlight must descend into the deck without rolling over');
    // Toyota Japan's GR86 catalogue, pp. 6 and 11. Scaling the oblique view by
    // the 2.575 m wheelbase puts the centre header and sill about 0.37 m on
    // either side of the rear axle. These are tolerances for the visible opening.
    // https://toyota.jp/pages/contents/request/webcatalog/86/gr86_main.pdf
    // Page 11 specifies 1.280 m to the roof sheet. The lateral sample excludes the fin.
    assert(Math.abs(report.roofSheetY-1.280)<.016,'the painted roof crown must retain the donor roof height');
    assert(report.headerAheadOfAxle>.24 && report.headerAheadOfAxle<.51
      && report.sillBehindAxle>.23 && report.sillBehindAxle<.49,
      'the glass header and sill must span the rear axle at the donor mounting positions');
    assert(report.paneHeight>.66 && report.paneHeight<.89 && report.centerDrop>.14 && report.centerDrop<.20
      && report.sillY>.95 && report.sillY<1.09, 'the backlight must descend to the raised deck over the donor glass length');
    // In Toyota UK's 2,560 px rear press photo (image 160) the dark aperture
    // spans about 648 px to the 842 px between tyres on a 1.550 m stock track.
    // The kit widens the wheel arches, so their outer width is a poor scale here.
    // https://media.toyota.co.uk/images/gr86-exterior-static-2022-current/
    assert(report.width>1.09 && report.width<1.31 && report.headerWidthFraction>.73 && report.headerWidthFraction<.92,
      'the maximum aperture width and header taper must follow the donor glass');
    // The overhead view shows the centre aft of both lower corners. The two
    // sides give approximately 5–7% of the width when sampled at ±40% span.
    assert(report.sillBow.every(s=>s>.02 && s<.085),'the broad lower aperture must retain its physical bow');
    assert(report.mountedBreadth>.93 && report.mountedBow.every(s=>Math.abs(s)<.012),'the mounted rear sill must stay broad and nearly level');
    assert(report.crownMm.every(mm=>mm>32 && mm<55) && Math.abs(report.crownMm[0]-report.crownMm[1])<.5,
      'the compound glass must retain its transverse crown on both sides');
    assert.equal(report.sealed,report.perimeter,'the recessed glass and its bond must meet around the entire opening');
    assert(report.pairedHits>=5 && report.headrestGap>.055,'the cage diagonal must clear the back of the driver headrest');
    for(const {side,z,shades} of report.bumperBands){
      const luma=shades.map(rgb=>.2126*(rgb>>16)+.7152*((rgb>>8)&255)+.0722*(rgb&255));
      assert(luma[0]<75 && luma[1]<75 && luma[2]>190 && luma[3]<75 && luma[4]>190,
        `the black valance, pearl accent and black belt must wrap the rear on side ${side} at z=${z}`);
    }
    const {center,width,height}=report.plate;
    assert(Math.abs(center[0])<.01 && center[1]>.64 && center[1]<.70 && center[2]>2 && center[2]<2.17
      && width>.33 && width<.36 && height>.15 && height<.19,'the road and show plates share one high boot-lid mount');
    assert.deepEqual(report.garnish,['paint','garnish','garnish','paint'],'the Toyota lift handle sits between painted shoulders');
    assert(report.deckDepartureMm.every(mm=>mm<1.5),'the painted lid below the glass must continue evenly to the spoiler without a hump or hollow');
    const {wing,guide}=report;
    assert(wing.height>.93 && wing.height<.97 && wing.flatnessMm<1.5 && wing.edgeRunoutMm<1.5 &&
      wing.edgeZ>2.10 && wing.edgeZ<2.15 && wing.endHeight.every(y=>wing.height-y>.045 && wing.height-y<.15),
      'the NEO86 blade must have a level top and straight trailing edge, with only the tips tapering');
    assert(guide.inboard<.55 && guide.height>.123 && guide.hookInnerX>guide.inboard+.105,
      'the outer lamps need a horizontal upper arm and a shorter hooked return');
    assert(!report.show.driver && report.road.driver,'the driver must appear on the road and leave the display car');
    assert(report.road.plate.every((green,i)=>green>report.show.plate[i]+24),'each sampled plate background must switch from dark display to light Gunma registration');
    const [minX,minY,minZ]=report.stopMin,[maxX,maxY,maxZ]=report.stopMax;
    assert(Math.abs(minX+maxX)<.01 && maxX-minX>.28 && maxX-minX<.35 && minY>.83 && maxY-minY<.035
      && minZ>1.95 && maxZ<2.22,'one narrow center stop lens must sit under the ducktail');
    for(const camera of ['chase','lowChase'])for(const [name,light] of Object.entries(report[camera])){
      // Neighboring bodywork also picks up red spill. Require most of the
      // lens width and a filled area appropriate to the slim center strip.
      const minPixels=light.width*(name==='center'?.75:2.2);
      assert(light.bright>=minPixels && light.litColumns>=.75*light.width,
        `${name} stop lamp must brighten across its projected lens in ${camera}`);
    }
    assert.equal(report.error,0);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
