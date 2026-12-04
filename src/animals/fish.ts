import * as THREE from 'three';
import { Animal, spawnAnimal } from './animal';
import { avoidColliders, stayInBounds, stayWhere, wander } from './steering';
import { resolveCollisions } from '../collision';
import { isWater, pondAt, randomWaterPoint, waveHeight } from '../water';
import type { Pond } from '../water';
import { cloneSkinned, enableModelShadows, loadModel } from '../models';
import fishModelUrl from '../../3d_models_glb_files/fih.glb?url';

type FishState = 'swim';

const swimSpeed = 0.5;
const underwaterMargin = 0.2;

const force = new THREE.Vector3();
const pondSphere = new THREE.Sphere();

class Fish extends Animal {
  readonly tag = 'fish';
  maxSpeed = swimSpeed;
  maxForce = 2;
  turnRate = 4;
  radius = 0.35;

  readonly state: FishState = 'swim';
  private readonly pond: Pond;
  private readonly submergedDepth: number;

  constructor(
    model: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    pond: Pond,
    submergedDepth: number
  ) {
    super(model, x, y, z);
    this.pond = pond;
    this.submergedDepth = submergedDepth;
  }

  protected think(dt: number): void {
    this.acceleration.addScaledVector(wander(this, dt, force), 1);
    this.acceleration.addScaledVector(stayWhere(this, isWater, force), 3);
    this.acceleration.addScaledVector(avoidColliders(this, force), 3);
    this.acceleration.addScaledVector(stayInBounds(this, force), 2);
  }

  protected constrain(_dt: number, time: number): void {
    resolveCollisions(this.position, this.radius);
    this.velocity.y = 0;

    const maxDistance = Math.max(0, this.pond.radius - this.radius);
    let offsetX = this.position.x - this.pond.x;
    let offsetZ = this.position.z - this.pond.z;
    let distance = Math.hypot(offsetX, offsetZ);

    if (distance > maxDistance) {
      const scale = maxDistance / distance;
      this.position.x = this.pond.x + offsetX * scale;
      this.position.z = this.pond.z + offsetZ * scale;
    }

    offsetX = this.position.x - this.pond.x;
    offsetZ = this.position.z - this.pond.z;
    if (pondAt(this.position.x, this.position.z) !== this.pond) {
      let low = 0;
      let high = 1;
      for (let i = 0; i < 12; i++) {
        const mid = (low + high) / 2;
        const x = this.pond.x + offsetX * mid;
        const z = this.pond.z + offsetZ * mid;
        if (pondAt(x, z) === this.pond) low = mid;
        else high = mid;
      }
      this.position.x = this.pond.x + offsetX * low;
      this.position.z = this.pond.z + offsetZ * low;
    }

    distance = Math.hypot(offsetX, offsetZ);
    if (distance > 0) {
      const nx = offsetX / distance;
      const nz = offsetZ / distance;
      const outwardSpeed = this.velocity.x * nx + this.velocity.z * nz;
      if (outwardSpeed > 0) {
        this.velocity.x -= outwardSpeed * nx;
        this.velocity.z -= outwardSpeed * nz;
      }
    }

    this.position.y = this.pond.level + waveHeight(this.position.x, this.position.z, time) - this.submergedDepth;
  }

  protected animate(dt: number, time: number): void {
    const { x, z } = this.position;
    const fx = Math.sin(this.heading) * 0.4;
    const fz = Math.cos(this.heading) * 0.4;
    const slopeForward = (waveHeight(x + fx, z + fz, time) - waveHeight(x - fx, z - fz, time)) / 0.8;
    const slopeSide = (waveHeight(x + fz, z - fx, time) - waveHeight(x - fz, z + fx, time)) / 0.8;
    const pitch = -Math.atan(slopeForward);
    const roll = Math.atan(slopeSide);
    const k = 1 - Math.exp(-10 * dt);

    this.body.rotation.x += (pitch - this.body.rotation.x) * k;
    this.body.rotation.z += (roll - this.body.rotation.z) * k;
  }
}

export async function spawnFish(count: number): Promise<void> {
  const template = await loadModel(fishModelUrl);
  const spawnPosition = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    if (!randomWaterPoint(spawnPosition)) {
      throw new Error('Unable to spawn fish because no water points are available');
    }
    const pond = pondAt(spawnPosition.x, spawnPosition.z);
    if (!pond) {
      throw new Error('Unable to find the pond for a fish spawn point');
    }

    const model = cloneSkinned(template);
    model.scale.setScalar(0.05);
    model.rotation.y = -Math.PI / 2;
    model.position.y = 0;
    model.updateMatrixWorld(true);
    const modelBounds = new THREE.Box3().setFromObject(model);
    modelBounds.getBoundingSphere(pondSphere);
    const submergedDepth = pondSphere.center.length() + pondSphere.radius + underwaterMargin;
    enableModelShadows(model);

    spawnAnimal(new Fish(model, spawnPosition.x, spawnPosition.y - submergedDepth, spawnPosition.z, pond, submergedDepth));
  }
}
