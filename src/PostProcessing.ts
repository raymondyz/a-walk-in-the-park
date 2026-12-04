import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { camera, defaultFOV, photographLayer, renderer, scene } from './core';
import bwVertexShader from './shaders/bw_Vertex.glsl?raw';
import bwFragmentShader from './shaders/bw_fragment.glsl?raw';
import sepiaVertexShader from './shaders/sepia_vertex.glsl?raw';
import sepiaFragmentShader from './shaders/sepia_fragment.glsl?raw';
import invertVertexShader from './shaders/invert_vertex.glsl?raw';
import invertFragmentShader from './shaders/invert_fragment.glsl?raw';

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

export const shaderPasses: ShaderPass[] = [
  new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }
    },
    vertexShader: bwVertexShader,
    fragmentShader: bwFragmentShader
  }),

  new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }
    },
    vertexShader: sepiaVertexShader,
    fragmentShader: sepiaFragmentShader
  }),

  new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }
    },
    vertexShader: invertVertexShader,
    fragmentShader: invertFragmentShader
  }),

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
resetShaderPasses();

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
  const cameraLayers = camera.layers.mask;
  const cameraFOV = camera.fov;
  const background = scene.background;
  const autoClear = renderer.autoClear;

  try {
    camera.layers.set(0);
    composer.render();

    scene.background = null;
    camera.layers.set(photographLayer);
    renderer.autoClear = false;
    renderer.clearDepth();
    camera.fov = defaultFOV;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  } finally {
    camera.layers.mask = cameraLayers;
    camera.fov = cameraFOV;
    camera.updateProjectionMatrix();
    scene.background = background;
    renderer.autoClear = autoClear;
  }
}
