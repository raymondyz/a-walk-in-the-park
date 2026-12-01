import * as THREE from 'three';
import { scene } from './core';

export function terrainHeight(x: number, z: number): number {
  return Math.sin(0.2*x) + Math.cos(0.5*z);
}

const groundGeometry = new THREE.PlaneGeometry(100, 100, 256, 256)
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
