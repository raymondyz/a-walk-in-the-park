import * as THREE from 'three';
import { colliders } from '../collision';
import { neighbours, type Animal } from './animal';
import { terrainHeight } from '../terrain';

export const parkBounds = { minX: -5, maxX: 45, minZ: -5, maxZ: 45 };

const desired = new THREE.Vector3();
const point = new THREE.Vector3();

const probeTurns = [0, 0.8, -0.8, 1.6, -1.6, Math.PI];

// move straight towards a pos at full speed
export function seek(animal: Animal, target: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  desired.subVectors(target, animal.position).setLength(animal.maxSpeed);

  return out.subVectors(desired, animal.velocity);
}

// meander on the ground plane
// aims at a random point on a circle ahead
export function wander(animal: Animal, dt: number, out: THREE.Vector3, jitter = 3): THREE.Vector3 {
  // sqrt(dt) keeps drift consistant across framerate
  animal.wanderAngle += (Math.random() * 2 - 1) * jitter * Math.sqrt(dt);
  const dir = animal.heading;
  const a = dir + animal.wanderAngle;

  desired.set(Math.sin(dir) * 2 + Math.sin(a), 0, Math.cos(dir) * 2 + Math.cos(a)).setLength(animal.maxSpeed);

  return out.subVectors(desired, animal.velocity).setY(0);
}

// turn towards the middle of the park when close to edge
export function stayInBounds(animal: Animal, out: THREE.Vector3, margin = 5): THREE.Vector3 {
  const { x, y, z } = animal.position;
  const { minX, maxX, minZ, maxZ } = parkBounds;

  if (x > minX + margin && x < maxX - margin && z > minZ + margin && z < maxZ - margin) {
    return out.set(0, 0, 0);
  }

  point.set((minX + maxX) / 2, y, (minZ + maxZ) / 2);
  return seek(animal, point, out);
}

// Stay within region
export function stayWhere(animal: Animal, allowed: (x: number, z: number) => boolean, out: THREE.Vector3, lookAhead = 1): THREE.Vector3 {
  for (const turn of probeTurns) {
    const angle = animal.heading + turn;
    const x = animal.position.x + Math.sin(angle) * lookAhead;
    const z = animal.position.z + Math.cos(angle) * lookAhead;

    if (!allowed(x, z)) continue;
    if (turn === 0) return out.set(0, 0, 0);

    desired.set(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(animal.maxSpeed);
    
    return out.subVectors(desired, animal.velocity).setY(0);
  }
  return out.set(0, 0, 0); // no solution
}


// avoid trees, benches, etc by checking a point ahead of the animal
export function avoidColliders(animal: Animal, out: THREE.Vector3, lookAhead = 1.5, buffer = 0.5): THREE.Vector3 {
  out.set(0, 0, 0);
  point.set(Math.sin(animal.heading), 0, Math.cos(animal.heading)).multiplyScalar(lookAhead).add(animal.position);
  const clearance = animal.radius + buffer;

  for (const collider of colliders) {
    const hit = collider.query(point.x, point.z);
    if (hit.dist >= clearance) continue;
    const strength = (clearance - hit.dist) / clearance; // 0 at the edge of the buffer, 1+ when overlapping
    out.x += hit.nx * strength;
    out.z += hit.nz * strength;
  }

  return out.multiplyScalar(animal.maxForce);
}

/* ===== Birboids ===== */

// turn a target direction into a steering force
function steerTowards(animal: Animal, direction: THREE.Vector3): THREE.Vector3 {
  if (direction.lengthSq() === 0) return direction;
  return direction.setLength(animal.maxSpeed).sub(animal.velocity);
}

export function separation(animal: Animal, others: Animal[], range: number, out: THREE.Vector3): THREE.Vector3 {
  out.set(0, 0, 0);
  const rangeSq = range * range;
  for (const other of others) {
    point.subVectors(animal.position, other.position);
    const distSq = point.lengthSq();
    if (distSq > 0 && distSq < rangeSq) out.addScaledVector(point, 1 / distSq); // direction / distance
  }
  return steerTowards(animal, out);
}

export function alignment(animal: Animal, others: Animal[], out: THREE.Vector3): THREE.Vector3 {
  out.set(0, 0, 0);
  for (const other of others) out.add(other.velocity);
  return steerTowards(animal, out);
}

export function cohesion(animal: Animal, others: Animal[], out: THREE.Vector3): THREE.Vector3 {
  out.set(0, 0, 0);
  if (others.length === 0) return out;
  for (const other of others) out.add(other.position);
  out.divideScalar(others.length).sub(animal.position);
  return steerTowards(animal, out);
}

export type FlockParams = {
  perception: number; // how far it can see other members
  personalSpace: number; // distance when separation kicks in
  separation: number;
  alignment: number;
  cohesion: number;
};

export const defaultFlock: FlockParams = {
  perception: 6,
  personalSpace: 1.8,
  separation: 1.5,
  alignment: 1,
  cohesion: 1,
};

const part = new THREE.Vector3();

// separation + alignment + cohesion with nearby animals of the same kind
export function flock(animal: Animal, params: FlockParams, out: THREE.Vector3): THREE.Vector3 {
  out.set(0, 0, 0);
  const others = neighbours(animal, params.perception);
  if (others.length === 0) return out;

  out.addScaledVector(separation(animal, others, params.personalSpace, part), params.separation);
  out.addScaledVector(alignment(animal, others, part), params.alignment);
  out.addScaledVector(cohesion(animal, others, part), params.cohesion);
  return out;
}

export function stayInHeightBand(animal: Animal, minHeight: number, maxHeight: number, out: THREE.Vector3): THREE.Vector3 {
  const height = animal.position.y - terrainHeight(animal.position.x, animal.position.z);
  const push = Math.max(minHeight - height, 0) - Math.max(height - maxHeight, 0);
  return out.set(0, THREE.MathUtils.clamp(push, -1, 1) * animal.maxForce, 0);
}
