import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { camera, renderer, scene } from './core';
import bwVertexShader from './shaders/bw_Vertex.glsl?raw';
import bwFragmentShader from './shaders/bw_fragment.glsl?raw';

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

export const shaderPasses: ShaderPass[] = [
  new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }
    },
    vertexShader: bwVertexShader,
    fragmentShader: bwFragmentShader
  })
];

export function resetShaderPasses(): void {
  for (const pass of shaderPasses) {
    composer.removePass(pass);
  }
}

export function selectShaderPass(passNumber: number): void {

  const pass = shaderPasses[passNumber];
  if (!pass) return;

  resetShaderPasses();
  composer.addPass(pass);
}

selectShaderPass(1);

window.addEventListener('keydown', (event) => {
    if (event.key === '1') {
    resetShaderPasses();
    return;
  }
    if (!/^[1-9]$/.test(event.key)) return;
  selectShaderPass(Number(event.key) - 2);
});

window.addEventListener('resize', () => {
  composer.setSize(window.innerWidth, window.innerHeight);
});

export function renderPostProcessing(): void {
  composer.render();
}
