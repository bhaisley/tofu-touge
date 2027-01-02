// What the driver cannot see should not reach the vertex shader. The depth of
// one finished frame becomes a max-depth pyramid; the GPU tests the box of
// every fixed batch against it and the answers come back a few frames later
// through a pixel buffer. Distant mountainside tiles use coarser triangles, and
// fixed meshes that share a material become sections of a single multi-draw.
(() => {
  'use strict';
  const T=THREE;
  const confirmations=3; // occluded answers in a row before anything disappears
  const ring=4;          // answers that may be in flight
  const columns=64;      // texels per row of the answer image

  const screen=`#version 300 es
    void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}`;
  // Keep the farthest depth below each texel. Level 0 reduces 4x4 pixels, the
  // others 2x2. Sizes round up and reads stop at the last valid texel, so an
  // odd row or column is always covered by its neighbour's texel as well.
  const reduce=`#version 300 es
    precision highp float;precision highp int;
    uniform highp sampler2D source;
    uniform ivec2 last;
    uniform int span, level;
    out vec4 farthest;
    void main(){
      ivec2 at=ivec2(gl_FragCoord.xy)*span;
      float z=0.;
      for(int y=0;y<span;y++)for(int x=0;x<span;x++)
        z=max(z,texelFetch(source,min(at+ivec2(x,y),last),level).r);
      farthest=vec4(z,0.,0.,1.);
    }`;
  // A camera that moves by d sees past an edge at depth z by at most d/z. The
  // farthest surface in front of the box fixes that reach. All depths inside
  // the widened rectangle must then still be nearer than the box itself.
  const question=`#version 300 es
    precision highp float;precision highp int;
    layout(location=0) in vec3 low;
    layout(location=1) in vec3 high;
    uniform highp sampler2D pyramid;
    uniform mat4 view, projection;
    uniform vec2 pixels, answers;
    uniform ivec2 last;
    uniform vec3 lens;
    uniform float travel, stretch;
    uniform int levels;
    flat out vec4 answer;
    float metres(float z){return lens.y/(z+lens.x);}
    float farthest(vec2 a,vec2 b){
      ivec2 from=clamp(ivec2(floor(a*.25)),ivec2(0),last),to=clamp(ivec2(floor(b*.25)),ivec2(0),last);
      int level=0;
      while(level<levels-1 && max(to.x-from.x,to.y-from.y)>6){from>>=1;to>>=1;level++;}
      float z=0.;
      for(int y=from.y;y<=to.y;y++)for(int x=from.x;x<=to.x;x++)
        z=max(z,texelFetch(pyramid,ivec2(x,y),level).r);
      return z;
    }
    void main(){
      vec2 cell=vec2(gl_VertexID%${columns},gl_VertexID/${columns})+.5;
      gl_Position=vec4(cell/answers*2.-1.,0.,1.);
      gl_PointSize=1.;
      answer=vec4(0.);
      vec2 a=vec2(1.e9),b=vec2(-1.e9);
      float nearest=1.e9;
      for(int i=0;i<8;i++){
        vec4 p=view*vec4(mix(low,high,vec3(i&1,(i>>1)&1,i>>2)),1.);
        nearest=min(nearest,-p.z);
        vec4 c=projection*p;
        vec2 at=(c.xy/max(c.w,1.e-4)*.5+.5)*pixels;
        a=min(a,at);b=max(b,at);
      }
      if(nearest<lens.z+travel)return;
      // Half a pixel of temporal jitter plus one for the edge of a leaf.
      a-=1.5;b+=1.5;
      if(any(greaterThan(a,pixels)) || any(lessThan(b,vec2(0.))))return;
      float limit=nearest*.998-.05;
      float cover=metres(farthest(a,b));
      if(!(cover<limit))return;
      vec2 reach=.5*pixels*vec2(projection[0][0],projection[1][1])*travel*stretch/max(.5,cover-travel);
      a-=reach;b+=reach;
      if(!(metres(farthest(a,b))<limit))return;
      // Name the screen edges that cut the box: nothing is known beyond them.
      float cut=(a.x<0.?1.:0.)+(b.x>pixels.x?2.:0.)+(a.y<0.?4.:0.)+(b.y>pixels.y?8.:0.);
      answer=vec4(1.,cut/255.,0.,1.);
    }`;
  const reply=`#version 300 es
    precision highp float;
    flat in vec4 answer;
    out vec4 color;
    void main(){color=answer;}`;

  // Own GL objects for the pyramid, the question and the answers.
  class DepthPyramid {
    constructor(gl,boxes){
      this.gl=gl;this.count=boxes.length/6;this.rows=Math.max(1,Math.ceil(this.count/columns));
      this.width=this.height=0;
      this.reduce=this.program(screen,reduce,['source','last','span','level']);
      this.ask=this.program(question,reply,['pyramid','view','projection','pixels','answers','last','lens','travel','stretch','levels']);
      this.frame=gl.createFramebuffer();this.empty=gl.createVertexArray();
      this.boxes=gl.createBuffer();this.points=gl.createVertexArray();
      gl.bindVertexArray(this.points);gl.bindBuffer(gl.ARRAY_BUFFER,this.boxes);
      gl.bufferData(gl.ARRAY_BUFFER,boxes,gl.STATIC_DRAW);
      for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i);}
      gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);
      this.answers=this.image(gl.RGBA8,columns,this.rows,1);
      this.bytes=new Uint8Array(4*columns*this.rows);
      this.slots=Array.from({length:ring},()=>{
        const buffer=gl.createBuffer();
        return {buffer,sync:null,view:null};
      });
    }
    program(vertex,fragment,names){
      const gl=this.gl,program=gl.createProgram(),shaders=[];
      for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
        gl.attachShader(program,shader);shaders.push(shader);
      }
      gl.linkProgram(program);for(const s of shaders)gl.deleteShader(s);
      return {program,names,at:null};
    }
    use(stage){
      const gl=this.gl;
      if(!stage.at){
        // Ask for the link status on first use, when the driver has finished.
        if(!gl.getProgramParameter(stage.program,gl.LINK_STATUS))throw Error('Visibility: '+gl.getProgramInfoLog(stage.program));
        stage.at=Object.fromEntries(stage.names.map(n=>[n,gl.getUniformLocation(stage.program,n)]));
      }
      gl.useProgram(stage.program);return stage.at;
    }
    image(format,w,h,levels){
      const gl=this.gl,texture=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);gl.texStorage2D(gl.TEXTURE_2D,levels,format,w,h);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,levels>1?gl.NEAREST_MIPMAP_NEAREST:gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      return texture;
    }
    resize(w,h){
      if(this.width===w && this.height===h)return;
      this.width=w;this.height=h;
      if(this.pyramid)this.gl.deleteTexture(this.pyramid);
      const a=Math.ceil(w/4),b=Math.ceil(h/4);
      this.sizes=[[a,b]];
      while(Math.max(...this.sizes.at(-1))>8)this.sizes.push(this.sizes.at(-1).map(n=>Math.ceil(n/2)));
      // Storage halves by rounding down. Pad level 0 so every level has room.
      const unit=1<<this.sizes.length-1,pad=n=>Math.ceil(n/unit)*unit;
      this.pyramid=this.image(this.gl.R32F,pad(a),pad(b),this.sizes.length);
    }
    free(){return this.slots.find(s=>!s.sync && !s.view);}
    // Returns false if no reply buffer is free. The caller resets Three's state.
    draw(depth,view,slot){
      const gl=this.gl,{sizes}=this;
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.frame);
      for(const test of [gl.BLEND,gl.DEPTH_TEST,gl.CULL_FACE,gl.SCISSOR_TEST,gl.STENCIL_TEST,gl.POLYGON_OFFSET_FILL,gl.SAMPLE_ALPHA_TO_COVERAGE])gl.disable(test);
      gl.colorMask(true,true,true,true);
      gl.activeTexture(gl.TEXTURE0);gl.bindSampler?.(0,null);
      let u=this.use(this.reduce);
      gl.uniform1i(u.source,0);gl.bindVertexArray(this.empty);
      let from=[this.width,this.height];
      sizes.forEach((size,i)=>{
        gl.bindTexture(gl.TEXTURE_2D,i?this.pyramid:depth);
        // Restrict sampling to the finished level while the next one is drawn.
        if(i){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_BASE_LEVEL,i-1);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,i-1);}
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.pyramid,i);
        // An incomplete target would answer "hidden" for everything.
        if(!this.checked && gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Visibility: no float target');
        this.checked=true;
        gl.uniform1i(u.level,0);gl.uniform1i(u.span,i?2:4);gl.uniform2i(u.last,from[0]-1,from[1]-1);
        gl.viewport(0,0,size[0],size[1]);gl.drawArrays(gl.TRIANGLES,0,3);
        from=size;
      });
      gl.bindTexture(gl.TEXTURE_2D,this.pyramid);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_BASE_LEVEL,0);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,sizes.length-1);
      u=this.use(this.ask);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.answers,0);
      gl.viewport(0,0,columns,this.rows);
      gl.uniform1i(u.pyramid,0);gl.uniform1i(u.levels,sizes.length);
      gl.uniformMatrix4fv(u.view,false,view.inverse.elements);gl.uniformMatrix4fv(u.projection,false,view.projection.elements);
      gl.uniform2f(u.pixels,this.width,this.height);gl.uniform2f(u.answers,columns,this.rows);
      gl.uniform2i(u.last,sizes[0][0]-1,sizes[0][1]-1);
      const p=view.projection.elements;
      gl.uniform3f(u.lens,p[10]*.5-.5,p[14]*.5,view.near);
      gl.uniform1f(u.travel,view.travel);gl.uniform1f(u.stretch,Math.hypot(1,1/p[0],1/p[5]));
      gl.bindVertexArray(this.points);gl.drawArrays(gl.POINTS,0,this.count);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,slot.buffer);
      // Fresh storage each time: nothing can wait for an earlier copy.
      gl.bufferData(gl.PIXEL_PACK_BUFFER,this.bytes.length,gl.STREAM_READ);
      gl.readPixels(0,0,columns,this.rows,gl.RGBA,gl.UNSIGNED_BYTE,0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
      slot.sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);slot.view=view;
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    // Hand over finished answers, oldest first, and never wait for one.
    poll(receive){
      const gl=this.gl;
      for(const slot of this.slots.filter(s=>s.sync).sort((a,b)=>a.view.frame-b.view.frame)){
        const state=gl.clientWaitSync(slot.sync,0,0);
        if(state===gl.TIMEOUT_EXPIRED)break;
        gl.deleteSync(slot.sync);slot.sync=null;
        const view=slot.view;slot.view=null;
        if(state===gl.WAIT_FAILED)continue;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,slot.buffer);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,this.bytes);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
        receive(this.bytes,view);
      }
    }
    dispose(){
      const gl=this.gl;
      if(gl.isContextLost())return;
      for(const s of this.slots){if(s.sync)gl.deleteSync(s.sync);gl.deleteBuffer(s.buffer);}
      for(const t of [this.pyramid,this.answers])if(t)gl.deleteTexture(t);
      for(const p of [this.reduce,this.ask])gl.deleteProgram(p.program);
      for(const a of [this.empty,this.points])gl.deleteVertexArray(a);
      gl.deleteBuffer(this.boxes);gl.deleteFramebuffer(this.frame);
    }
  }

  // World bounds of a fixed mesh. Tree portraits turn towards the eye in the
  // vertex shader, so their boxes hold the full circle around each root.
  function boundsOf(mesh){
    const g=mesh.geometry,box=new T.Box3();
    if(mesh.isInstancedMesh){
      if(g.hasAttribute('treeCell')){
        const m=mesh.instanceMatrix.array;
        for(let i=0;i<mesh.count;i++){
          const k=16*i,w=1.12*Math.max(Math.hypot(m[k],m[k+1],m[k+2]),Math.hypot(m[k+8],m[k+9],m[k+10])),h=Math.hypot(m[k+4],m[k+5],m[k+6]);
          const x=m[k+12],y=m[k+13],z=m[k+14];
          box.min.min(point.set(x-w,y-.04*h,z-w));box.max.max(point.set(x+w,y+h,z+w));
        }
      }else{
        if(!g.boundingBox)g.computeBoundingBox();
        for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);box.union(part.copy(g.boundingBox).applyMatrix4(matrix));}
      }
    }else{
      if(!g.boundingBox)g.computeBoundingBox();
      box.copy(g.boundingBox);
    }
    return box.applyMatrix4(mesh.matrixWorld);
  }
  const point=new T.Vector3(),matrix=new T.Matrix4(),part=new T.Box3();
  // Sections of one vertex buffer, submitted with one WEBGL_multi_draw call per
  // pass. This uses the draw path of Three's BatchedMesh, whose own class can't
  // share attributes, mix index ranges or wait for a distance flag elsewhere.
  // Converting the mesh in place keeps its name and every reference to it.
  function batch(shared,mesh,attributes,indices,sections){
    const geometry=new T.BufferGeometry(),box=new T.Box3();
    for(const name in attributes)geometry.setAttribute(name,attributes[name]);
    geometry.setAttribute('batchId',new T.BufferAttribute(new Uint8Array(attributes.position.count),1));
    geometry.setIndex(new T.BufferAttribute(indices,1));
    for(const section of sections)box.union(section.box);
    geometry.boundingBox=box;geometry.boundingSphere=box.getBoundingSphere(new T.Sphere());
    if(mesh.castShadow && !(mesh.material.alphaTest>0))mesh.customDepthMaterial=shared.depth;
    const starts=new Int32Array(sections.length),counts=new Int32Array(sections.length),shown=[];
    const clip=new T.Frustum(),eye=new T.Vector3(),bytes=indices.BYTES_PER_ELEMENT;
    Object.assign(mesh,{geometry,isBatchedMesh:true,sections,boundingSphere:geometry.boundingSphere,
      _matricesTexture:shared.identity,_multiDrawStarts:starts,_multiDrawCounts:counts,_multiDrawCount:0});
    const select=camera=>{
      clip.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      eye.setFromMatrixPosition(camera.matrixWorld);shown.length=0;
      for(const section of sections){
        if(section.hidden || section.gate && !section.gate.visible || !clip.intersectsBox(section.box))continue;
        section.near=section.box.distanceToPoint(eye);shown.push(section);
      }
      shown.sort((a,b)=>a.near-b.near);
      shown.forEach((section,i)=>{starts[i]=section.start*bytes;counts[i]=section.count;});
      mesh._multiDrawCount=shown.length;
    };
    mesh.select=select;
    mesh.onBeforeRender=(_r,_s,camera)=>select(camera);
    mesh.onBeforeShadow=(_r,_o,_camera,shadowCamera)=>select(shadowCamera);
  }
  const trianglesOf=(mesh,g=mesh.geometry)=>{
    const all=g.index?g.index.count:g.attributes.position.count;
    return Math.max(0,Math.min(all,g.drawRange.count))/3*(mesh.isInstancedMesh?mesh.count:1);
  };

  class Visibility {
    constructor(world){
      const {renderer,scene}=world;
      this.world=world;this.renderer=renderer;this.scene=scene;
      this.supported=!!world.film?.active;
      this.active=false;this.adaptive=true;this.detail=true;
      this.candidates=[];this.hidden=[];this.tiles=[];this.gated=[];
      this.frame=this.epoch=0;this.pass=null;this.latest=null;this.byId=new Map();
      this.stats={occluded:0,hidden:0,drawsSaved:0,trianglesSaved:0,latencyFrames:0,terrainTrianglesSaved:0};
      this.pace=[0,0,0,0];this.eye=new T.Vector3(NaN);this.place=new T.Vector3(NaN);this.offset=new T.Vector3();
      this.frustum=new T.Frustum();this.sunFrustum=new T.Frustum();this.sunCamera=new T.OrthographicCamera();
      this.lodEye=new T.Vector3(Infinity);this.lodScale=0;this.bias=0;this.turn=0;
      this.worth=0;this.judged=0;this.asleep=0;
      this.lost=()=>{this.pass=null;this.forget();};
      renderer.domElement.addEventListener?.('webglcontextlost',this.lost);
      // Mirrors draw the car through lighter index buffers. Swap the geometry
      // before the render list is built: changing the index of one geometry
      // between passes would respecify its vertex array twice per mirror frame.
      scene.onBeforeRender=(_r,_s,camera)=>{
        // A batch out of range must not even upload its buffers.
        for(const mesh of this.gated)mesh.visible=mesh.sections.some(s=>s.gate.visible);
        this.reflect(!!camera.userData.tougeReflectionPass);
      };
      scene.onAfterRender=()=>this.reflect(false);
      this.configure(world.graphics);
    }
    reflect(on){
      if(!on && !this.reflected)return;
      // Restore the meshes that were changed, even if the car was replaced.
      const meshes=this.reflected||this.world.carLighting?.reflected;
      if(!meshes)return;
      for(const {mesh,full,light} of meshes)mesh.geometry=on?light:full;
      this.reflected=on?meshes:null;
    }
    // Runs inside the staged world build, before the cars and effects join.
    // The direct fallbacks keep every mesh as it was built.
    *prepare(tiles=[]){
      if(!this.supported)return;
      const {scene}=this;
      scene.updateMatrixWorld(true);
      const identity=new T.DataTexture(new T.Matrix4().toArray(new Float32Array(64)),4,4,T.RGBAFormat,T.FloatType);
      identity.needsUpdate=true;
      // Alternating batched and plain casters on one depth material would look
      // up its program again at every switch.
      this.shared={identity,depth:new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})};
      yield* this.divide();
      yield* this.coarsen(tiles);
      yield* this.join();
      const meshes=[],add=(mesh,box,section=null)=>{
        if(box.isEmpty() || !Number.isFinite(box.min.x+box.max.x+box.min.y+box.max.y+box.min.z+box.max.z))return;
        const c={mesh,section,box,streak:0,cut:0,keep:0};
        this.candidates.push(c);
        for(const object of [mesh,section?.gate])if(object){
          const list=this.byId.get(object.id);
          if(list)list.push(c);else this.byId.set(object.id,[c]);
        }
      };
      scene.traverse(mesh=>{
        // Streamed plants refill their buffers around the camera every few
        // metres: they have no fixed box and are never far away.
        if(mesh.sections)for(const section of mesh.sections)add(mesh,section.box,section);
        else if(mesh.isMesh && mesh.frustumCulled && !mesh.userData.roots && mesh.geometry.attributes.position)meshes.push(mesh);
      });
      for(const mesh of meshes){add(mesh,boundsOf(mesh));if((this.candidates.length&15)===0)yield;}
      this.sun=this.world.sun;
      this.otherShadows=false;
      scene.traverse(o=>{if(o.isLight && o.castShadow && o!==this.sun)this.otherShadows=true;});
      this.configure(this.profile);
    }
    // The road, its verge and the root shade each span the whole mountain in a
    // single mesh. Large sections over the same vertices can leave the view.
    *divide(){
      const whole=[],size=130;
      this.scene.traverse(m=>{
        const g=m.geometry;
        if(m.isMesh && !m.isInstancedMesh && m.frustumCulled && g.index && !g.groups.length && !m.userData.whole &&
           !m.userData.tile && g.index.count>=6000 && m.onBeforeRender===T.Object3D.prototype.onBeforeRender){
          if(!g.boundingSphere)g.computeBoundingSphere();
          if(g.boundingSphere.radius>3*size)whole.push(m);
        }
      });
      for(const mesh of whole){
        yield;
        const g=mesh.geometry,p=g.attributes.position.array,source=g.index.array,cells=new Map();
        for(let i=0;i<source.length;i+=3){
          const a=3*source[i],b=3*source[i+1],c=3*source[i+2];
          const key=Math.floor((p[a]+p[b]+p[c])/3/size)+','+Math.floor((p[a+2]+p[b+2]+p[c+2])/3/size);
          let list=cells.get(key);if(!list)cells.set(key,list=[]);
          list.push(source[i],source[i+1],source[i+2]);
        }
        const ordered=new source.constructor(source.length),sections=[];
        let start=0;
        for(const list of cells.values()){
          ordered.set(list,start);
          const box=new T.Box3();
          for(const i of list)box.expandByPoint(point.fromArray(p,3*i));
          sections.push({box,start,count:list.length});start+=list.length;
        }
        batch(this.shared,mesh,g.attributes,ordered,sections);
      }
    }
    // Two coarser index lists per tile, every second and every fourth vertex.
    // Cells on the rim keep all of the rim's vertices and fan out from their
    // centre, so any two neighbours meet on the same edges without skirts.
    *coarsen(tiles){
      if(!tiles.length)return;
      const lists=[];
      let total=0;
      const keep=list=>{const start=total;lists.push(list);total+=list.length;return {start,count:list.length,error:0};};
      for(const mesh of tiles){
        const {x,z,endX,endZ,stride}=mesh.userData.tile,g=mesh.geometry,y=g.attributes.position.array;
        const exact=keep(g.index.array.subarray(g.drawRange.start,g.drawRange.start+g.drawRange.count));
        const entry={box:g.boundingBox,levels:[exact],level:0,start:exact.start,count:exact.count};
        for(const step of [2,4]){
          if((endX-x)%step || (endZ-z)%step)break;
          const list=[],id=(c,r)=>r*stride+c,h=(c,r)=>y[3*id(c,r)+1];
          let error=0;
          for(let r=z;r<endZ;r+=step)for(let c=x;c<endX;c+=step){
            const right=c+step,below=r+step;
            const h0=h(c,r),h1=h(right,r),h2=h(c,below),h3=h(right,below);
            for(let j=0;j<=step;j++)for(let i=0;i<=step;i++){
              const u=i/step,v=j/step;
              const flat=u+v<=1?h0+(h1-h0)*u+(h2-h0)*v:h3+(h2-h3)*(1-u)+(h1-h3)*(1-v);
              error=Math.max(error,Math.abs(h(c+i,r+j)-flat));
            }
            if(c>x && r>z && right<endX && below<endZ){
              list.push(id(c,r),id(c,below),id(right,r),id(right,r),id(c,below),id(right,below));
              continue;
            }
            // Same winding as the fine grid: down the left side first.
            const rim=[],side=(c0,r0,dc,dr,fine)=>{for(let k=0;k<step;k+=fine?1:step)rim.push(id(c0+dc*k,r0+dr*k));};
            side(c,r,0,1,c===x);side(c,below,1,0,below===endZ);side(right,below,0,-1,right===endX);side(right,r,-1,0,r===z);
            const centre=id(c+step/2,r+step/2);
            for(let k=0;k<rim.length;k++)list.push(centre,rim[k],rim[(k+1)%rim.length]);
          }
          entry.levels.push(Object.assign(keep(list),{error}));
        }
        this.tiles.push(entry);
        yield;
      }
      const indices=new Uint32Array(total),[first]=tiles,ground=new T.Mesh(first.geometry,first.material);
      let offset=0;for(const list of lists){indices.set(list,offset);offset+=list.length;}
      ground.name=first.name;ground.castShadow=ground.receiveShadow=true;ground.matrixAutoUpdate=false;
      batch(this.shared,ground,first.geometry.attributes,indices,this.tiles);
      for(const mesh of tiles)mesh.removeFromParent();
      this.scene.add(ground);this.ground=ground;
    }
    // Roadside fixtures and rock faces come in many short meshes per material.
    // Merge the opaque ones. Each original stays outside the scene as the
    // section's gate, because the roadside still sets its flag by distance.
    *join(){
      const groups=new Map(),plain=T.Object3D.prototype;
      this.scene.traverse(m=>{
        const g=m.geometry;
        if(!m.isMesh || m.isInstancedMesh || m.sections || !m.frustumCulled || m.children.length || m.userData.whole || Array.isArray(m.material) ||
           m.material.transparent || !g.index || g.groups.length || g.drawRange.count!==Infinity || m.customDepthMaterial ||
           m.onBeforeRender!==plain.onBeforeRender || m.onBeforeShadow!==plain.onBeforeShadow)return;
        const layout=Object.entries(g.attributes).map(([n,a])=>a.isInterleavedBufferAttribute?'x'+m.id:n+a.itemSize+a.array.constructor.name+a.normalized).sort();
        const key=[m.parent.id,m.material.id,m.castShadow,m.receiveShadow,m.renderOrder,m.layers.mask,m.matrixWorld.elements,layout].join();
        const list=groups.get(key);if(list)list.push(m);else groups.set(key,[m]);
      });
      // They were built in course order. Six neighbours share one buffer, so a
      // run uploads the scenery it reaches and not the whole mountain.
      const runs=[];
      for(const list of groups.values())for(let i=0;i<list.length;i+=6)if(list.length-i>1)runs.push(list.slice(i,i+6));
      for(const list of runs){
        yield;
        const [first]=list,attributes={},sections=[];
        const vertices=list.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
        for(const [name,a] of Object.entries(first.geometry.attributes))
          attributes[name]=new T.BufferAttribute(new a.array.constructor(vertices*a.itemSize),a.itemSize,a.normalized);
        const indices=new Uint32Array(list.reduce((n,m)=>n+m.geometry.index.count,0));
        let base=0,start=0;
        for(const m of list){
          const g=m.geometry,index=g.index.array;
          for(const name in attributes)attributes[name].array.set(g.attributes[name].array,base*attributes[name].itemSize);
          for(let i=0;i<index.length;i++)indices[start+i]=index[i]+base;
          sections.push({box:boundsOf(m),start,count:index.length,gate:m});
          base+=g.attributes.position.count;start+=index.length;
        }
        const mesh=new T.Mesh(first.geometry,first.material),{parent}=first;
        mesh.name=first.name.replace(/\d+ /,'');mesh.renderOrder=first.renderOrder;mesh.layers.mask=first.layers.mask;
        mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
        mesh.matrix.copy(first.matrix);mesh.matrixWorld.copy(first.matrixWorld);mesh.matrixAutoUpdate=false;
        batch(this.shared,mesh,attributes,indices,sections);
        for(const m of list){m.removeFromParent();m.geometry=mesh.geometry;}
        parent.add(mesh);this.gated.push(mesh);
      }
    }
    configure(profile){
      this.profile=profile;
      this.bias=profile?.lodBias||0;this.lodEye.setX(Infinity);
      const on=this.supported && profile?.occlusion!==false && this.candidates.length>0;
      if(on!==this.active){this.active=on;this.forget();}
      if(!on && this.pass){this.pass.dispose();this.pass=null;}
    }
    // Keep-alive from a pass with its own evidence, for example page feedback.
    seen(object){
      for(const c of this.byId.get(typeof object==='number'?object:object?.id)||[]){c.streak=0;c.keep=this.frame+ring;}
    }
    forget(){
      this.epoch++;this.latest=null;
      for(const c of this.candidates)c.streak=0;
    }

    // Runs before any pass of this frame. Collect answers now: the driver has
    // no fresh work queued that the copy would have to wait behind.
    update(camera){
      if(this.active)this.pass?.poll((bytes,view)=>this.receive(bytes,view));
      this.chooseDetail(camera);
    }
    // An exact tile may only turn coarse where the change stays below half a pixel and the haze
    // has taken most of the contrast out of its vertex colours.
    chooseDetail(camera){
      if(!this.tiles.length)return;
      const film=this.world.film,h=film?.size?.y||this.renderer.domElement.height||720;
      const perMetre=.5*h*camera.projectionMatrix.elements[5],allowed=.5*2**this.bias;
      // A larger canvas or a longer lens enlarges the error of a parked view too.
      if(this.lodEye.distanceToSquared(camera.position)<16 && this.lodDetail===this.detail && Math.abs(perMetre/this.lodScale-1)<.05)return;
      this.lodEye.copy(camera.position);this.lodDetail=this.detail;this.lodScale=perMetre;
      const density=this.scene.fog?.density||0;
      let saved=0;
      for(const tile of this.tiles){
        const d=tile.box.distanceToPoint(camera.position),haze=Math.exp(-((density*d)**2));
        let level=0;
        for(let i=1;i<tile.levels.length && this.detail;i++){
          // A tile already at this level holds on to it a little longer.
          const slack=tile.level>=i?1.1:1;
          if(haze<(i===1?.5:.25)*slack && tile.levels[i].error*perMetre<allowed*slack*d)level=i;
        }
        tile.level=level;tile.start=tile.levels[level].start;tile.count=tile.levels[level].count;
        saved+=(tile.levels[0].count-tile.count)/3;
      }
      this.stats.terrainTrianglesSaved=saved;
    }

    // --- Hooks around the main scene render ---------------------------------
    beforeMain(camera,cut){
      this.frame++;
      const s=this.stats;
      s.hidden=s.drawsSaved=s.trianglesSaved=0;
      if(!this.active)return;
      if(cut)this.forget();
      // The car is an occluder that moves. Its drift across the view counts too.
      const place=this.offset.copy(this.world.rig?.position||camera.position).sub(camera.position);
      const turn=this.world.rig?.rotation.y||0;
      const moved=this.moved(this,camera.position,place,turn);
      this.eye.copy(camera.position);this.place.copy(place);this.turn=turn;
      this.pace[this.frame%this.pace.length]=Number.isFinite(moved) && !cut?moved:0;
      if(this.latest)this.hide(camera,this.latest);
      this.judge();
    }
    // Metres by which anything in the foreground may have shifted since a view.
    // A turning car also swings its corners, 2.3 m from the middle.
    moved(view,eye,place,turn){
      return view.eye.distanceTo(eye)+view.place.distanceTo(place)+4.6*Math.abs(Math.sin((turn-view.turn)/2));
    }
    hide(camera,view){
      const s=this.stats,place=this.place;
      // The answers hold for the distance they were asked about, and not for
      // long: another car may leave even if this camera stands still.
      if(this.frame-view.frame>this.stats.latencyFrames+8 || this.moved(view,camera.position,place,this.turn)>view.travel){s.occluded=0;return;}
      camera.updateMatrixWorld();
      const open=this.openEdges(camera,view);
      this.frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const shadow=this.renderer.shadowMap,casting=shadow.enabled && (shadow.autoUpdate||shadow.needsUpdate);
      if(casting)this.aimSun();
      for(const c of this.candidates){
        const {mesh,section}=c;
        if(c.streak<confirmations || c.cut&open || c.keep>this.frame || !mesh.visible || !mesh.parent?.visible || section?.gate && !section.gate.visible)continue;
        if(!this.frustum.intersectsBox(c.box))continue; // Three rejects it anyway, per pass
        if(casting && mesh.castShadow && (this.otherShadows || this.sunFrustum.intersectsBox(c.box)))continue;
        this.hidden.push(c);this.show(c,false);
        if(section)s.trianglesSaved+=section.count/3;
        else{s.drawsSaved++;s.trianglesSaved+=trianglesOf(mesh);}
      }
      s.hidden=this.hidden.length;
    }
    show({mesh,section},visible){if(section)section.hidden=!visible;else mesh.visible=visible;}
    afterMain(){
      for(const c of this.hidden)this.show(c,true);
      this.hidden.length=0;
    }
    // After the main pass: reduce its depth and ask the next question.
    measure(camera,depthTexture){
      if(!this.active)return;
      if(this.asleep>0){this.asleep--;return;}
      const gl=this.renderer.getContext();
      if(gl.isContextLost())return;
      const depth=this.renderer.properties.get(depthTexture).__webglTexture,{width,height}=depthTexture.image;
      if(!depth || width<8 || height<8)return;
      try{
        if(!this.pass){
          const boxes=new Float32Array(6*this.candidates.length);
          this.candidates.forEach((c,i)=>{c.box.min.toArray(boxes,6*i);c.box.max.toArray(boxes,6*i+3);});
          this.pass=new DepthPyramid(gl,boxes);
        }
        const pass=this.pass,slot=pass.free();
        if(pass.width!==width || pass.height!==height){this.forget();pass.resize(width,height);}
        if(slot){
          // Cover the recent pace over the reply, its use and some braking room.
          const travel=Math.min(4,.12+Math.max(...this.pace)*(Math.max(1,this.stats.latencyFrames)+2)*1.2);
          pass.draw(depth,{frame:this.frame,epoch:this.epoch,travel,near:camera.near,
            eye:camera.position.clone(),place:this.place.clone(),turn:this.turn,
            inverse:camera.matrixWorldInverse.clone(),projection:camera.projectionMatrix.clone()},slot);
        }
      }catch(error){
        // A context that is lost halfway through fails to link, and may return.
        if(gl.isContextLost()){this.pass=null;this.forget();return;}
        console.warn(error.message);this.supported=this.active=false;this.pass?.dispose();this.pass=null;this.forget();
      }finally{this.renderer.resetState();}
    }
    receive(bytes,view){
      if(view.epoch!==this.epoch)return;
      this.stats.latencyFrames=this.frame+1-view.frame;
      let occluded=0;
      this.candidates.forEach((c,i)=>{
        if(bytes[4*i]){c.streak++;c.cut=bytes[4*i+1];occluded++;}else c.streak=0;
      });
      this.stats.occluded=occluded;this.latest=view;
    }
    // Screen edges of the measured view that the present view looks beyond.
    openEdges(camera,view){
      const q=view.projection.elements,p=camera.projectionMatrix.elements;
      matrix.multiplyMatrices(view.inverse,camera.matrixWorld);
      const e=matrix.elements,at=[e[12],e[13],e[14]];
      // Half-width of both views at one metre, and a third of a pixel of play.
      const w=1/q[0],h=1/q[5],play=.0006;
      const planes=[[1,0,-w],[-1,0,-w],[0,1,-h],[0,-1,-h]];
      let open=0;
      for(let i=0;i<4;i++){
        const [a,b,c]=planes[i];
        let inside=a*at[0]+b*at[1]+c*at[2]>=-.002;
        for(let k=0;k<4 && inside;k++){
          const x=(k&1?1:-1)/p[0],y=(k&2?1:-1)/p[5];
          inside=a*(e[0]*x+e[4]*y-e[8])+b*(e[1]*x+e[5]*y-e[9])+c*(e[2]*x+e[6]*y-e[10])>=-play;
        }
        if(!inside)open|=1<<i;
      }
      return open;
    }
    aimSun(){
      // The shadow camera moves inside the render. Aim a copy the same way.
      const {sun,sunCamera:eye}=this,from=sun.shadow.camera;
      eye.projectionMatrix.copy(from.projectionMatrix);
      eye.position.copy(sun.position);eye.up.copy(from.up);eye.lookAt(sun.target.position);eye.updateMatrixWorld();
      this.sunFrustum.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    }
    // The pyramid reads every depth pixel. Rest where it returns little: an open
    // valley hides nothing. An estimated draw costs about as much as 1,500
    // triangles; the break-even below grows with the pixels to reduce.
    judge(){
      if(this.asleep>0)return;
      const s=this.stats,gain=s.trianglesSaved+1500*s.drawsSaved,pixels=this.pass?this.pass.width*this.pass.height:0;
      this.worth+=(gain-this.worth)*.1;
      if(!this.adaptive || ++this.judged<24)return;
      if(this.worth<3000+pixels*.004){this.asleep=150;this.judged=0;this.worth=0;this.forget();}
    }
    report(){
      const {occluded,hidden,drawsSaved,trianglesSaved,latencyFrames,terrainTrianglesSaved}=this.stats;
      return {candidates:this.candidates.length,occluded,hidden,drawsSaved,trianglesSaved:Math.round(trianglesSaved),
        latencyFrames,active:this.active,asleep:this.asleep>0,terrainTiles:this.tiles.length,terrainTrianglesSaved:Math.round(terrainTrianglesSaved)};
    }
    dispose(){
      this.afterMain();this.reflect(false);
      this.renderer.domElement.removeEventListener?.('webglcontextlost',this.lost);
      this.pass?.dispose();this.pass=null;this.active=this.supported=false;
      this.shared?.identity.dispose();this.shared?.depth.dispose();
      this.scene.onBeforeRender=this.scene.onAfterRender=()=>{};
      this.candidates=[];this.tiles=[];this.gated=[];this.byId.clear();
    }
  }
  window.TougeVisibility=Visibility;
})();
