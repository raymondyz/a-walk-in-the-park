import * as THREE from 'three';
import { groundSize } from './terrain';

export type Area = { minX: number; maxX: number; minZ: number; maxZ: number };

const edgeMargin = 8; // keeps spawns off the edge walls, and big tree canopies over the ground
const halfPark = groundSize / 2 - edgeMargin;

// the whole map, filled with background scenery
export const parkArea: Area = { minX: -halfPark, maxX: halfPark, minZ: -halfPark, maxZ: halfPark };

// where players and animals can go, everything outside it is background scenery
export const playArea: Area = { minX: -5, maxX: 45, minZ: -5, maxZ: 45 };

export function contains(area: Area, x: number, z: number, margin = 0): boolean {
  return x >= area.minX + margin && x <= area.maxX - margin && z >= area.minZ + margin && z <= area.maxZ - margin;
}

export function randomPoint(area: Area): { x: number; z: number } {
  return {
    x: THREE.MathUtils.randFloat(area.minX, area.maxX),
    z: THREE.MathUtils.randFloat(area.minZ, area.maxZ),
  };
}

type Footprint = { x: number; z: number; radius: number };

const footprints: Footprint[] = [];

export function reserveSpace(x: number, z: number, radius: number): void {
  footprints.push({ x, z, radius });
}

export function isSpaceFree(x: number, z: number, radius: number): boolean {
  return footprints.every((f) => Math.hypot(x - f.x, z - f.z) >= f.radius + radius);
}

export function findFreeSpot(area: Area, radius: number, exclude?: Area, attempts = 30): { x: number; z: number } | null {
  for (let i = 0; i < attempts; i++) {
    const spot = randomPoint(area);
    if (exclude && contains(exclude, spot.x, spot.z)) continue;
    if (isSpaceFree(spot.x, spot.z, radius)) return spot;
  }
  return null;
}
