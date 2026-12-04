import * as THREE from 'three';
import { camera, sunlight } from './core';
import waterVertexShader from './shaders/water_shader_vertex.glsl?raw';
import waterFragmentShader from './shaders/water_shader_fragment.glsl?raw';
import { terrainHeight } from './terrain';

// must match waveHeight() in water_shader_vertex.glsl
export function waveHeight(x: number, z: number, time: number): number {
  const w1 = Math.sin(x * 1.4 + time * 2.0) * 0.12;
  const w2 = Math.cos(z * 1.9 + time * 1.5) * 0.08;
  const w3 = Math.sin((x + z) * 0.9 - time * 1.2) * 0.10;
  return w1 + w2 + w3;
}

export type Pond = { x: number; z: number; radius: number; level: number };
export const ponds: Pond[] = [];

export function pondAt(x: number, z: number): Pond | undefined {
  return ponds.find((pond) =>
    Math.hypot(x - pond.x, z - pond.z) < pond.radius && terrainHeight(x, z) < pond.level
  );
}

export function isWater(x: number, z: number): boolean {
  return pondAt(x, z) !== undefined;
}

// Return a random point in the water
export function randomWaterPoint(out: THREE.Vector3): boolean {
  if (ponds.length === 0) return false;
  const pond = ponds[Math.floor(Math.random() * ponds.length)];
  for (let attempt = 0; attempt < 30; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.sqrt(Math.random()) * pond.radius;
    const x = pond.x + Math.cos(angle) * distance;
    const z = pond.z + Math.sin(angle) * distance;
    if (isWater(x, z)) {
      out.set(x, pond.level, z);
      return true;
    }
  }
  return false;
}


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
    uAlpha: { value: 0.8 }
  },
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide
});

export function updateWater(time: number): void {
  waterMaterial.uniforms.uTime.value = time;
}
