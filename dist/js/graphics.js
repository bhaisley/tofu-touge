// One table decides what each quality setting pays for. Every renderer module
// reads the same resolved profile, so a setting never half-applies.
(() => {
  'use strict';
  // renderScale: scene pixels per output pixel along each axis (temporal upsampling restores the rest)
  // atlas: resident virtual-texture pages per side; reliefSteps/shadowSteps: height-field march per pixel
  // feedback: frames between visibility-feedback passes; pages: neural pages decoded per frame
  const tiers={
    low:{renderScale:.67,atlas:0,pages:0,feedback:0,reliefSteps:0,shadowSteps:0,procedural:0,anisotropy:4,msaa:0,contacts:0,occlusion:true,lodBias:1},
    medium:{renderScale:.75,atlas:12,pages:2,feedback:4,reliefSteps:6,shadowSteps:3,procedural:1,anisotropy:4,msaa:0,contacts:1,occlusion:true,lodBias:.5},
    high:{renderScale:.85,atlas:16,pages:4,feedback:3,reliefSteps:10,shadowSteps:5,procedural:1,anisotropy:8,msaa:0,contacts:1,occlusion:true,lodBias:0},
    ultra:{renderScale:1,atlas:22,pages:6,feedback:2,reliefSteps:16,shadowSteps:8,procedural:1,anisotropy:8,msaa:2,contacts:1,occlusion:true,lodBias:-.5}
  };
  const names=Object.keys(tiers);
  const valid=name=>name==='auto'||names.includes(name);
  // The neural/virtual path needs WebGL2, float targets for the temporal
  // resolve, and sixteen fragment samplers. Everything else keeps the
  // original single-tap materials.
  function supported(renderer){
    const c=renderer.capabilities;
    return c.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float') && c.maxTextures>=16 && c.maxTextureSize>=4096;
  }
  function resolve(setting,renderer,coarse=false){
    const requested=valid(setting)?setting:'auto';
    const modern=supported(renderer);
    const name=!modern?'low':requested==='auto'?(coarse?'medium':'high'):requested;
    return {name,requested,auto:requested==='auto',modern,coarse,...tiers[name]};
  }
  window.TougeGraphics={tiers,names,valid,supported,resolve};
})();
