import * as THREE from 'three';
import { scene } from '../core';
import { sceneDict, type ObjectTag } from '../detection';

export abstract class Animal {
  abstract readonly tag: ObjectTag;

  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  readonly velocity = new THREE.Vector3();
  readonly acceleration = new THREE.Vector3();

  // parameters
  maxSpeed = 1;
  maxForce = 2; // max acceleration
  turnRate = 6;
  radius = 0.3; // size for collisions and avoidance

  heading = Math.random() * Math.PI * 2; // 0 = facing +z
  wanderAngle = 0;

  constructor(model: THREE.Object3D, x: number, y: number, z: number) {
    this.body.add(model);
    this.root.add(this.body);
    this.root.position.set(x, y, z);
    this.root.rotation.y = this.heading;
  }

  get position(): THREE.Vector3 {
    return this.root.position;
  }

  // add steering forces into this.acceleration
  protected abstract think(dt: number, time: number): void;

  // snap position after moving (snap to ground, collisions)
  protected constrain(_dt: number, _time: number): void {}

  // procedural animation
  protected animate(_dt: number, _time: number): void {}

  update(dt: number, time: number): void {
    this.acceleration.set(0, 0, 0);
    this.think(dt, time);
    this.acceleration.clampLength(0, this.maxForce);

    this.velocity.addScaledVector(this.acceleration, dt).clampLength(0, this.maxSpeed);
    this.position.addScaledVector(this.velocity, dt);

    this.constrain(dt, time);
    this.faceVelocity(dt);
    this.animate(dt, time);
  }

  private faceVelocity(dt: number): void {
    const { x, z } = this.velocity;
    if (x * x + z * z < 0.0001) {
       // standing still, keep facing same dir
      return;
    }
    const target = Math.atan2(x, z);
    const diff = Math.atan2(Math.sin(target - this.heading), Math.cos(target - this.heading));
    this.heading += diff * (1 - Math.exp(-this.turnRate * dt));
    this.root.rotation.y = this.heading;
  }
}

/* ===== Registry ===== */

export const animals: Animal[] = [];

export function spawnAnimal<T extends Animal>(animal: T): T {
  animals.push(animal);
  scene.add(animal.root);
  sceneDict.set(animal.root, animal.tag);
  return animal;
}

export function despawnAnimal(animal: Animal): void {
  const index = animals.indexOf(animal);
  if (index !== -1) animals.splice(index, 1);
  scene.remove(animal.root);
  sceneDict.delete(animal.root);
}

export function updateAnimals(dt: number, time: number): void {
  // backwards so despawns are safe
  for (let i = animals.length - 1; i >= 0; i--) {
    animals[i].update(dt, time);
  }
}

// returns other animals of the same kind within range
export function neighbours(self: Animal, range: number): Animal[] {
  const rangeSq = range * range;
  return animals.filter((other) =>
    other !== self && other.tag === self.tag && other.position.distanceToSquared(self.position) < rangeSq
  );
}
