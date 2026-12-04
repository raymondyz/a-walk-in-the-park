import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { scene } from './core';

const noise = new ImprovedNoise();
const frequency = 0.03, amplitude = 5.0;

function pondOffset(x: number, z: number, px: number, pz: number, depth: number, a: number): number {
  return -depth * Math.exp(-((x-px)**2 + (z-pz)**2)/a)
}

export function terrainHeight(x: number, z: number): number {
  const pondOffsets = pondOffset(x, z, 26.5, 20, 5, 15);
  return noise.noise(x * frequency, 0, z * frequency) * amplitude + pondOffsets;
}

export function terrainNormal(x: number, z: number): THREE.Vector3 {
  const sampleSize = 0.25;

  const slopeX = (terrainHeight(x + sampleSize, z) - terrainHeight(x - sampleSize, z)) / (2 * sampleSize);
  const slopeZ = (terrainHeight(x, z + sampleSize) - terrainHeight(x, z - sampleSize)) / (2 * sampleSize);

  return new THREE.Vector3(-slopeX, 1, -slopeZ).normalize();
}

export const groundSize = 300;
const groundSegments = groundSize * 2; // 0.5 m between ground vertices

const groundGeometry = new THREE.PlaneGeometry(groundSize, groundSize, groundSegments, groundSegments)
groundGeometry.rotateX(-Math.PI / 2)
const ground = new THREE.Mesh(
  groundGeometry,
  new THREE.MeshStandardMaterial({ color: 0x556b2f })
);
ground.receiveShadow = true;
const groundPositions = groundGeometry.attributes.position;
for (let i = 0; i < groundPositions.count; i++) {
  groundPositions.setY(i, terrainHeight(groundPositions.getX(i), groundPositions.getZ(i)));
}
groundGeometry.computeVertexNormals();
scene.add(ground);

/* ===== Fast raycasting ===== */

// change raycast step along the ray until it dips below terrainHeight(), then binary search for the hit, much faster
const rayStep = 0.5;
const maxRayDistance = 150;
const rayPoint = new THREE.Vector3();

ground.raycast = (raycaster, intersects) => {
  const ray = raycaster.ray;
  const far = Math.min(raycaster.far, maxRayDistance);
  let lo = raycaster.near;
  let hi = lo + rayStep;

  while (hi <= far) {
    ray.at(hi, rayPoint);
    if (rayPoint.y < terrainHeight(rayPoint.x, rayPoint.z)) {

      // crossed the surface somewhere between lo and hi
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        ray.at(mid, rayPoint);

        if (rayPoint.y < terrainHeight(rayPoint.x, rayPoint.z)) {
          hi = mid;
        }
        else {
          lo = mid;
        }
      }
      const point = ray.at(hi, new THREE.Vector3());

      if (Math.abs(point.x) > groundSize / 2 || Math.abs(point.z) > groundSize / 2) return; // off the edge

      intersects.push({ distance: hi, point, object: ground });
      return;
    }
    lo = hi;
    hi += rayStep;
  }
};
