'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

async function main(){
  const source=process.argv[2]||path.join(__dirname,'../Tofu Touge.html');
  const offline=!/^https?:/.test(source),url=offline?pathToFileURL(path.resolve(source)).href:source;
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const page=await browser.newPage({offline,viewport:{width:1050,height:680}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400));});
    await page.addInitScript(()=>{
      for(const [name,key] of [['TougeWorld','garageWorld'],['TougeDrive','garageDrive'],['TougeAudio','garageAudio']]){
        let C;Object.defineProperty(window,name,{get:()=>C,set:Base=>{
          C=class extends Base{constructor(...args){super(...args);window[key]=this;}};
        }});
      }
      localStorage.setItem('tofu-touge-haruna-v1',JSON.stringify({time:137.21,score:365}));
    });
    const click=id=>page.locator(id).click();
    const state=s=>page.waitForFunction(v=>document.body.dataset.state===v,s,{timeout:90000});
    const ready=id=>page.waitForFunction(v=>garageWorld?.vehicleId===v && garageDrive.vehicleId===v &&
      garageAudio.vehicleId===v && document.body.dataset.car===v && !document.querySelector('#view-car').disabled,id,{timeout:90000});
    const checkOcclusion=async id=>{
      await page.waitForFunction(()=>garageWorld.car.body.getObjectByName('paint').geometry.hasAttribute('carAO'),null,{timeout:15000});
      const missing=await page.evaluate(()=>{
        const car=garageWorld.car,failures=[];
        // Driving effects attach to the suspension after the car is built.
        const authored=[car.body,...car.wheels.map(w=>w.hub)];
        for(const root of authored)root.traverse(mesh=>{
          if(!mesh.isMesh || !mesh.geometry.hasAttribute('normal'))return;
          const shade=mesh.geometry.getAttribute('carAO');
          if(!shade?.normalized || shade.count!==mesh.geometry.getAttribute('position').count)failures.push(mesh.name);
        });
        return failures;
      });
      assert.deepEqual(missing,[],id+' shaded mesh coverage');
    };
    async function checkDriver(id){
      for(const view of ['Low chase','Bonnet','Cockpit']){
        await page.keyboard.press('KeyC');
        await page.waitForFunction(name=>garageWorld.cameraReady && garageWorld.cameraName===name,view);
      }
      const pose=await page.evaluate(()=>{
        const {camera,car,renderer}=garageWorld,{driver}=car;
        const eye=driver.worldToLocal(camera.position.clone());
        const delta=eye.distanceTo(new THREE.Vector3(...driver.userData.eye));
        const leather=driver.getObjectByName('trim').geometry;
        const attribute=leather.attributes.position,original=attribute.array;
        car.setMotion({steer:0,speed:25,rpm:3500});
        const rest=original.slice(),version=attribute.version;
        let minimum=Infinity;
        for(const steer of [-.53,-.08,.09,.48]){
          car.setMotion({steer,speed:28,rpm:6100});
          let moved=0;
          for(let i=0;i<original.length;i++){
            if(!Number.isFinite(original[i]))throw Error('nonfinite hand vertex');
            if(Math.abs(original[i]-rest[i])>.002)moved++;
          }
          minimum=Math.min(minimum,moved);
        }
        car.setMotion({steer:0,speed:25,rpm:3500});
        return {delta,near:camera.near,minimum,settled:rest.every((v,i)=>v===original[i]),
          visible:driver.visible && camera.userData.driverEye===driver.id && leather.drawRange.start===0,
          updated:attribute.version>version,gl:renderer.getContext().getError()};
      });
      assert(pose.delta<.001 && pose.visible && pose.near<.12,id+' cockpit eye and helmet clipping');
      assert(pose.updated && pose.minimum>300 && pose.settled,id+' returning grip at both locks');
      assert.equal(pose.gl,0,id+' cockpit render');
      const glazing=await page.evaluate(()=>{
        const w=garageWorld,{mirrors,rearView,wetRoad,film}=w,{panes}=mirrors.userData;
        const u=mirrors.material.userData.rearView,quality=film.stats.quality,old=wetRoad.useSmallTarget;
        // Exercise both paths even on a GPU that has already reduced its
        // reflection budget. Never require captures while looking away.
        const geometry=panes.length===3 && panes.every((p,i)=>
          p.radius>.025 && p.radius<.24 && (!i||!p.intersectsSphere(panes[i-1]))) &&
          mirrors.geometry.attributes.uv.array.every(Number.isFinite);
        try{
          wetRoad.useSmallTarget=false;film.stats.quality=2;
          const start=rearView.frames;
          const captured=rearView.update(w,true,true,false) && u.rearLive.value===1 &&
            u.roadBehind.value===rearView.target.texture && rearView.target.width===3*rearView.target.height;
          const held=!rearView.update(w,true,false,false) && rearView.frames===start+1;
          wetRoad.useSmallTarget=true;
          const fallback=!rearView.update(w,true,true,false) && u.rearLive.value===0;
          return {geometry,captured,held,fallback,restored:mirrors.material.visible && !w.renderer.getRenderTarget()};
        }finally{
          film.stats.quality=quality;wetRoad.useSmallTarget=old;
          rearView.update(w,true,false,false);
        }
      });
      for(const [part,ok] of Object.entries(glazing))assert(ok,id+' rear mirrors '+part);
      if(id==='ae86'){
        const forward=await page.evaluate(()=>garageWorld.camera.getWorldDirection(new THREE.Vector3()).toArray());
        await page.mouse.move(510,316);await page.mouse.down();await page.mouse.move(780,380,{steps:3});
        await page.waitForFunction(v=>garageWorld.camera.getWorldDirection(new THREE.Vector3()).dot(new THREE.Vector3(...v))<.78,forward);
        assert(await page.evaluate(()=>{
          const {car,camera}=garageWorld;
          return car.driver.worldToLocal(camera.position.clone()).distanceTo(new THREE.Vector3(...car.driver.userData.eye))<.001;
        }),'driver remains at the wheel while looking across cabin');
        await page.mouse.up();
        await page.waitForFunction(v=>garageWorld.camera.getWorldDirection(new THREE.Vector3()).dot(new THREE.Vector3(...v))>.995,forward);
      }
      await page.keyboard.press('KeyC');
      await page.waitForFunction(()=>garageWorld.cameraName==='Chase' && garageWorld.cameraReady &&
        garageWorld.camera.userData.driverEye==null && garageWorld.camera.near>.3);
      assert.equal(await page.evaluate(()=>garageWorld.mirrors.material.userData.rearView.rearLive.value),0,id+' live mirror disabled in chase');
    }
    async function checkCabin(id){
      assert(await page.evaluate(()=>['glass','sideGlass','hatchGlass'].every(name=>{
        const pane=garageWorld.car.body.getObjectByName(name)?.material;
        return pane?.side===THREE.DoubleSide && !pane.forceSinglePass && !pane.depthWrite;
      })),id+' curved glass draws its inner face before the sky reflection');
      const button=page.locator('#car-cabin');
      const camera=()=>page.evaluate(()=>{
        const {car,camera}=garageWorld;
        const eye=car.body.worldToLocal(camera.position.clone());
        const expected=new THREE.Vector3(...car.mounts.cabin.eye);
        return {eyeError:eye.distanceTo(expected),position:eye.toArray(),fov:camera.fov,
          heading:camera.quaternion.toArray(),visible:car.driver.visible,near:camera.near};
      });
      assert(await button.isVisible(),id+' interior action');
      assert.equal(await button.innerText().then(s=>s.trim().toLowerCase()),'interior');
      const outside=await camera();
      await button.click();
      await page.waitForFunction(()=>garageWorld.wasInCabin);
      const inside=await camera();
      assert(inside.eyeError<.001&&!inside.visible&&inside.near<.05,id+' driver-free interior view');
      assert.equal(await button.innerText().then(s=>s.trim().toLowerCase()),'exterior');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Equal');
      await page.waitForFunction(fov=>garageWorld.camera.fov<fov,inside.fov);
      const detail=await camera();
      assert(detail.eyeError<.001 && detail.heading.some((v,i)=>Math.abs(v-inside.heading[i])>.01),id+' pan and zoom at a fixed eye');
      // Seal the glass with the same sidedness as the in-game meshes. A
      // clear pixel in any direction is a path through a missing cabin panel.
      const openings=await page.evaluate(()=>{
        const {car,renderer}=garageWorld,T=THREE,scene=new T.Scene();
        car.body.updateWorldMatrix(true,true);
        const inverse=car.body.matrixWorld.clone().invert(),materials=new Map();
        car.body.traverseVisible(o=>{
          if(!o.isMesh||!o.geometry.hasAttribute('normal')||o.name==='marks')return;
          const side=o.material.side;
          if(!materials.has(side))materials.set(side,new T.MeshBasicMaterial({color:0,side}));
          const part=new T.Mesh(o.geometry,materials.get(side));
          part.matrixAutoUpdate=false;
          part.matrix.copy(inverse).multiply(o.matrixWorld);
          scene.add(part);
        });
        const saved=renderer.getRenderTarget(),size=512,target=new T.WebGLRenderTarget(size,size);
        const camera=new T.PerspectiveCamera(90,1,.03,8),pixels=new Uint8Array(size*size*4);
        camera.position.fromArray(car.mounts.cabin.eye);
        scene.background=new T.Color(0xffffff);
        try{
          renderer.setRenderTarget(target);
          return [[0,0,-1],[1,0,0],[-1,0,0],[0,0,1],[0,1,0],[0,-1,0]].map(axis=>{
            camera.up.set(0,axis[1]?0:1,axis[1]);
            camera.lookAt(new T.Vector3(...axis).add(camera.position));
            renderer.render(scene,camera);
            renderer.readRenderTargetPixels(target,0,0,size,size,pixels);
            let count=0;
            for(let i=0;i<pixels.length;i+=4)if(pixels[i]>128)count++;
            return count;
          });
        }finally{
          renderer.setRenderTarget(saved);
          target.dispose();
          for(const m of materials.values())m.dispose();
        }
      });
      // Allow isolated edge pixels across different GPU rasterizers.
      assert(openings.every(n=>n<=2),id+' cabin openings (front, right, left, rear, roof, floor) '+openings.join(', '));
      const motion=await page.evaluate(()=>{
        const {car}=garageWorld;
        const pose=()=>{
          const state=[];
          car.body.traverse(o=>{if(o.isGroup)state.push(o.rotation.z);});
          return state;
        };
        car.setMotion({steer:0,speed:0,rpm:850});
        const arc=car.body.getObjectByName('BOXER rev band')?.children[0].geometry.drawRange;
        const digits=car.body.getObjectByName('Digital km/h')?.children[0].geometry.attributes.uv;
        const idle=pose(),idleArc=arc?.count,idleSpeed=digits?.version;
        const changes=p=>pose().filter((v,i)=>Math.abs(v-p[i])>.01).length;
        car.setMotion({steer:.15,speed:0,rpm:850});
        const steering=changes(idle);
        car.setMotion({steer:0,speed:26,rpm:6100});
        const dials=changes(idle),digital=arc?.count>idleArc && digits?.version>idleSpeed;
        car.setMotion({steer:0,speed:0,rpm:850});
        return {steering,dials,digital,returned:changes(idle)===0 && arc?.count===idleArc};
      });
      assert(motion.steering && motion.returned,id+' steering follows the knuckles and centers');
      if(id==='neo86')assert(motion.digital,id+' moving digital speed and rev band');
      else assert(motion.dials>=2,id+' moving analog gauges');
      await page.keyboard.press('KeyC');
      await page.waitForFunction(()=>!garageWorld.wasInCabin);
      const back=await camera();
      assert(back.position.every((v,i)=>Math.abs(v-outside.position[i])<.001) && back.near===outside.near,id+' walkaround pose restored');
    }
    await page.goto(url,{waitUntil:'load'});
    assert.equal(await page.locator('body').getAttribute('data-car'),'neo86');
    assert.match(await page.locator('#menu-record').textContent(),/02:17\.21/);
    // The title prepares the selected car during idle time. Wait for that
    // state explicitly so the test does not depend on page download speed.
    await page.waitForFunction(()=>window.garageWorld?.preparedCourses?.size>0,null,{timeout:90000});
    assert.deepEqual(await page.evaluate(()=>[...garageWorld.vehicles.keys()]),['neo86']);
    await click('#next-car');assert(await page.locator('#menu-record').isHidden());
    await click('#view-car');await state('viewcar');await ready('ae86');
    await checkOcclusion('ae86');await checkCabin('ae86');
    const first=await page.evaluate(()=>{
      window.firstPass=garageWorld;window.firstTrueno=garageWorld.car;window.parkingSpot=garageDrive.contact.s;
      return [[...garageWorld.vehicles.keys()],garageWorld.car.axles.rear-garageWorld.car.axles.front,
        garageWorld.effects.exhaust.jets.length,garageWorld.car.driver.visible,garageWorld.car.group.name];
    });
    assert.deepEqual(first[0],['neo86','ae86']);assert(Math.abs(first[1]-2.4)<.002);
    assert.equal(first[2],1);assert.equal(first[3],false);assert.match(first[4],/Trueno/);
    const glass=await page.evaluate(()=>{
      const pane=name=>garageWorld.car.group.getObjectByName(name).material;
      return {front:pane('glass').opacity,side:pane('sideGlass').opacity,rear:pane('hatchGlass').opacity,
        reflective:pane('sideGlass').userData.routeReflections,heated:!!pane('hatchGlass').map};
    });
    assert(glass.front<.35 && glass.side>.55 && glass.rear>glass.side && glass.rear<1);
    assert(glass.reflective && glass.heated);
    await page.evaluate(()=>{
      for(const id of ['neo86','ae86','neo86'])document.querySelector('[data-vehicle="'+id+'"]').click();
    });
    await ready('neo86');
    await page.locator('[data-vehicle="neo86"]').press('ArrowRight');await ready('ae86');
    assert(await page.evaluate(()=>garageWorld===firstPass && garageWorld.car===firstTrueno &&
      garageWorld.car.group.parent===garageWorld.rig && garageWorld.rig.children.length===1 &&
      garageDrive.contact.s===parkingSpot));
    await click('#car-back');await click('#start-btn');await state('racing');
    await page.keyboard.down('KeyS');
    await page.waitForFunction(()=>garageDrive.gear<0 &&
      garageWorld.car.group.getObjectByName('reverseLens').material.emissiveIntensity>1);
    await page.keyboard.up('KeyS');await page.keyboard.down('KeyW');
    await page.waitForFunction(()=>garageDrive.kmh>18 && garageDrive.gear>0 &&
      garageWorld.car.group.getObjectByName('reverseLens').material.emissiveIntensity===0,null,{timeout:30000});
    await page.keyboard.up('KeyW');assert(await page.locator('#boost').isHidden());
    assert(await page.evaluate(()=>garageWorld.car.driver.visible && garageDrive.boost===0));
    await checkDriver('ae86');
    await page.keyboard.press('Escape');await click('#restart');await state('countdown');await state('racing');await ready('ae86');
    await page.keyboard.press('Escape');await click('#to-menu');await state('menu');
    await click('button[data-map="fuji"]');await click('button[data-stage="fuji-uphill"]');
    await click('#start-btn');await state('racing');await ready('ae86');
    assert(await page.evaluate(()=>garageWorld!==firstPass && garageWorld.course.night &&
      garageWorld.vehicles.size===1 && garageWorld.headlamps.every(l=>l.intensity>0)));
    await page.evaluate(()=>new Promise(resolve=>{
      window.lostGarage=garageWorld;
      window.loss=garageWorld.renderer.getContext().getExtension('WEBGL_lose_context');
      document.querySelector('#world').addEventListener('webglcontextlost',()=>setTimeout(resolve,0),{once:true});
      loss.loseContext();
    }));
    await page.waitForFunction(()=>document.querySelector('#dialog-title')?.textContent==='Renderer unavailable');
    await page.evaluate(()=>loss.restoreContext());await page.waitForFunction(()=>document.querySelector('#veil').hidden);
    await click('#start-btn');await state('racing');await ready('ae86');
    assert(await page.evaluate(()=>garageWorld!==lostGarage && garageWorld.vehicles.size===1));
    await page.keyboard.press('Escape');await click('#to-menu');await page.reload();await state('menu');
    assert.equal(await page.locator('body').getAttribute('data-car'),'ae86');
    await click('#view-car');await state('viewcar');await click('[data-vehicle="neo86"]');await ready('neo86');
    await checkOcclusion('neo86');await checkCabin('neo86');
    await click('#car-back');await click('button[data-map="haruna"]');await click('button[data-stage="downhill"]');
    assert.match(await page.locator('#menu-record').textContent(),/02:17\.21/);
    await click('#start-btn');await state('racing');await ready('neo86');assert(await page.locator('#boost').isVisible());
    await checkDriver('neo86');
    for(const [id,stage,nickname] of [['fd3s','downhill','FD3S'],['fc3s','uphill','FC3S'],['gc8','downhill','GC8'],['bnr32','uphill','BNR32']]){
      await page.keyboard.press('Escape');await click('#to-menu');await state('menu');
      await click('button[data-stage="'+stage+'"]');await click('#view-car');await state('viewcar');
      await click('[data-vehicle="'+id+'"]');await ready(id);
      await checkOcclusion(id);await checkCabin(id);
      assert.match(await page.locator('#garage-car').textContent(),new RegExp(nickname));
      assert.equal(await page.locator('[data-vehicle="'+id+'"]').getAttribute('aria-pressed'),'true');
      const parked=await page.evaluate(id=>{
        const car=garageWorld.car,s=TougeRivals.cars[id];
        const hubs=car.wheels.map(wheel=>wheel.hub.position);
        const front=hubs[0].z,rear=hubs[2].z;
        const position=car.body.getObjectByName('paint').geometry.getAttribute('position');
        let fenderHalfWidth=0,roofHeight=0;
        for(let i=0;i<position.count;i++){
          const z=position.getZ(i);
          if(Math.min(Math.abs(z-front),Math.abs(z-rear))<.25){
            fenderHalfWidth=Math.max(fenderHalfWidth,Math.abs(position.getX(i)));
          }
          roofHeight=Math.max(roofHeight,position.getY(i));
        }
        const bounds=new THREE.Box3();
        for(const part of car.body.children.filter(p=>p.isMesh)){
          part.geometry.computeBoundingBox();bounds.union(part.geometry.boundingBox);
        }
        return {
          wheelbase:[0,1].map(side=>Math.abs(hubs[side+2].z-hubs[side].z-s.wheelbase)),
          track:[0,1].map(axle=>Math.abs(hubs[axle*2+1].x-hubs[axle*2].x-s.track[axle])),
          length:Math.abs(bounds.max.z-bounds.min.z-s.length),
          width:Math.abs(2*fenderHalfWidth-s.width),height:Math.abs(roofHeight-s.height),
          interior:!car.driver.visible&&!!car.body.getObjectByName('hatchGlass').material.map
        };
      },id);
      assert(parked.interior,id+' has its garage interior and heated backlight');
      assert([...parked.track,...parked.wheelbase].every(error=>error<.001),id+' hub positions');
      assert(parked.length<.012&&parked.width<.009&&parked.height<.002,id+' installed body envelope '+JSON.stringify(parked));
      await click('#car-back');await click('#start-btn');await state('racing');await ready(id);
      await page.keyboard.down('KeyW');
      await page.waitForFunction(id=>{
        if(garageDrive.kmh<20)return false;
        return ['idle','low','drive','high','coast','intake'].every(layer=>{
          const buffer=garageAudio.buffers.get(id+'-'+layer);
          return buffer && garageAudio.loops.get('engine-'+layer)?.source.buffer===buffer;
        });
      },id,{timeout:45000});
      await page.keyboard.up('KeyW');
      assert(await page.evaluate(([id,night])=>garageWorld.car.driver.visible &&
        garageWorld.course.night===night && garageWorld.car.group.parent===garageWorld.rig &&
        (!['fd3s','fc3s'].includes(id)||garageWorld.car.body.getObjectByName('Raised headlamps').visible===night),[id,stage==='uphill']));
      await checkDriver(id);
    }
    await page.keyboard.press('Escape');await click('#to-menu');await page.reload();await state('menu');
    assert.equal(await page.locator('body').getAttribute('data-car'),'bnr32');
    assert.deepEqual(errors,[]);console.log('Six selectable cars with interactive cabins, cockpit cameras, moving gloves, race/restart, records, WebGL recovery, four rival engine banks and day/night running equipment passed.');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
