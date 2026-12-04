import * as THREE from 'three';
import { scene } from './core';
import { terrainHeight } from './terrain';

export type Point = [number, number];

// Signed distance from the player's centre to the shape's edge
// (negative = inside), plus the direction pointing out of the shape
export type Hit = { dist: number; nx: number; nz: number };

export interface Collider {
  query(x: number, z: number): Hit;
}

export const colliders: Collider[] = [];
export const pondColliders: Collider[] = [];
const playerRadius = 0.4;
const showColliders = false; // set to false once the outlines line up with the models

function drawFootprint(points: Point[]): void {
  if (!showColliders) return;
  const linePoints = points.map(([x, z]) => new THREE.Vector3(x, terrainHeight(x, z) + 0.1, z));
  const outline = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(linePoints),
    new THREE.LineBasicMaterial({ color: 0xff0000, depthTest: false })
  );
  outline.raycast = () => {}; // keep it out of the photo-detection raycasts
  scene.add(outline);
}

export function circleCollider(cx: number, cz: number, radius: number): Collider {
  drawFootprint(Array.from({ length: 24 }, (_, i): Point => {
    const angle = (i / 24) * Math.PI * 2;
    return [cx + Math.cos(angle) * radius, cz + Math.sin(angle) * radius];
  }));

  return {
    query(x, z) {
      const dx = x - cx;
      const dz = z - cz;
      const len = Math.hypot(dx, dz);
      if (len === 0) return { dist: -radius, nx: 1, nz: 0 };
      return { dist: len - radius, nx: dx / len, nz: dz / len };
    }
  };
}


export function polygonCollider(points: Point[]): Collider {
  drawFootprint(points);

  return {
    query(x, z) {
      let best = Infinity;
      let bx = 0;
      let bz = 0;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, az] = points[j];
        const [cx, cz] = points[i];
        // Closest point to (x, z) on the edge a -> c
        const ex = cx - ax;
        const ez = cz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
        const px = ax + ex * t;
        const pz = az + ez * t;
        const d = Math.hypot(x - px, z - pz);
        if (d < best) {
          best = d;
          bx = px;
          bz = pz;
        }
        // Even-odd rule: count edges crossed by a line going right from the point
        if ((az > z) !== (cz > z) && x < ax + ((z - az) * ex) / ez) inside = !inside;
      }
      // Outside: push away from the closest edge point. Inside: push towards it.
      const sign = inside ? -1 : 1;
      const len = best || 1e-6;
      return { dist: sign * best, nx: (sign * (x - bx)) / len, nz: (sign * (z - bz)) / len };
    }
  };
}

export function boxCollider(cx: number, cz: number, halfX: number, halfZ: number, rotationY = 0): Collider {
  const cos = Math.cos(rotationY);
  const sin = Math.sin(rotationY);
  const corners: Point[] = [[-halfX, -halfZ], [halfX, -halfZ], [halfX, halfZ], [-halfX, halfZ]];
  return polygonCollider(corners.map(([lx, lz]): Point => [cx + cos * lx + sin * lz, cz - sin * lx + cos * lz]));
}

export function resolveCollisions(position: THREE.Vector3, radius = playerRadius, colliderlist = colliders): void {
  // A few passes, in case pushing out of one collider pushes you into another
  for (let pass = 0; pass < 3; pass++) {
    for (const collider of colliderlist) {
      const hit = collider.query(position.x, position.z);
      if (hit.dist >= radius) continue;
      const push = radius - hit.dist;
      position.x += hit.nx * push;
      position.z += hit.nz * push;
    }
  }
}
