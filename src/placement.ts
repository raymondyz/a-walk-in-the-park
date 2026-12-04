import * as THREE from 'three';

export type Area = { minX: number; maxX: number; minZ: number; maxZ: number };

type Footprint = { x: number; z: number; radius: number };

const footprints: Footprint[] = [];

export function reserveSpace(x: number, z: number, radius: number): void {
  footprints.push({ x, z, radius });
}

export function isSpaceFree(x: number, z: number, radius: number): boolean {
  return footprints.every((f) => Math.hypot(x - f.x, z - f.z) >= f.radius + radius);
}

export function findFreeSpot(area: Area, radius: number, attempts = 30): { x: number; z: number } | null {
  for (let i = 0; i < attempts; i++) {
    const x = THREE.MathUtils.randFloat(area.minX, area.maxX);
    const z = THREE.MathUtils.randFloat(area.minZ, area.maxZ);
    if (isSpaceFree(x, z, radius)) return { x, z };
  }
  return null;
}
