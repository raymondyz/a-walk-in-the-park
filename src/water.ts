import * as THREE from 'three';
import { camera, clock, sunlight } from './core';
import waterVertexShader from './shaders/water_shader_vertex.glsl?raw';
import waterFragmentShader from './shaders/water_shader_fragment.glsl?raw';

export const waterMaterial = new THREE.ShaderMaterial({
  vertexShader: waterVertexShader,
  fragmentShader: waterFragmentShader,
  uniforms: {
    uTime: { value: 0 },
    uCameraPos: { value: camera.position },
    uLightDir: {
      value: new THREE.Vector3().subVectors(sunlight.target.position, sunlight.position).normalize()
    },
    uShallowColor: { value: new THREE.Color(0x85b6ce) },
    uDeepColor: { value: new THREE.Color(0xcde5f9) },
    uAlpha: { value: 0.95 }
  },
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide
});

export function updateWater(): void {
  waterMaterial.uniforms.uTime.value = clock.getElapsedTime();
  waterMaterial.uniforms.uCameraPos.value.copy(camera.position);
}
