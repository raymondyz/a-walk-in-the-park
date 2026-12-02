import * as THREE from 'three';
import { Animal, spawnAnimal } from './animal';
import { avoidColliders, seek, stayInBounds, stayWhere, wander } from './steering';
import { resolveCollisions } from '../collision';
import { terrainHeight } from '../terrain';
import { isWater, pondAt, randomWaterPoint, waveHeight } from '../water';
import { enableModelShadows, loadModel } from '../models';
import duckModelUrl from '../../3d_models_glb_files/duck.glb?url';

type DuckState = 'idle' | 'wander' | 'travel';

// how long each state lasts, [min, max] seconds
const stateDurations: Record<DuckState, [number, number]> = {
  idle: [1.5, 4],
  wander: [4, 10],
  travel: [60, 60] // give up if it cant get there by then
};

const walkSpeed = 0.8;
const swimSpeed = 0.5;
const stride = 0.25; // distance covered per waddle step
const sink = 0.1; // how far the body sits below the water

const force = new THREE.Vector3();
const isLand = (x: number, z: number) => !isWater(x, z);

class Duck extends Animal {
  readonly tag = 'duck';
  maxSpeed = walkSpeed;
  maxForce = 2;
  turnRate = 4;
  radius = 0.35;

  state: DuckState = 'idle';
  stateTimer = Math.random() * 3;
  swimming = false;

  private readonly target = new THREE.Vector3();
  private readonly seed = Math.random() * 100;
  private stepPhase = 0;

  protected think(dt: number): void {
    this.stateTimer -= dt;
    this.maxSpeed = this.swimming ? swimSpeed : walkSpeed;

    if (this.state === 'idle') {
      this.acceleration.addScaledVector(this.velocity, -4); // brake
      if (this.stateTimer <= 0) {
        this.setState('wander');
      }
    }
    else if (this.state === 'wander') {
      // stay on the side of the shoreline the duck is already on
      this.acceleration.addScaledVector(wander(this, dt, force), 1);
      this.acceleration.addScaledVector(stayWhere(this, this.swimming ? isWater : isLand, force), 3);

      if (this.stateTimer <= 0) {
        this.chooseNextActivity();
      }
    }
    else if (this.state === 'travel') {
      this.target.y = this.position.y; // only steer horizontally
      this.acceleration.addScaledVector(seek(this, this.target, force), 1);
      const arrived = Math.hypot(this.target.x - this.position.x, this.target.z - this.position.z) < 0.5;

      if (arrived || this.stateTimer <= 0) {
        this.setState('wander');
      }
    }

    this.acceleration.addScaledVector(avoidColliders(this, force), 3);
    this.acceleration.addScaledVector(stayInBounds(this, force), 2);
  }

  protected constrain(dt: number, time: number): void {
    resolveCollisions(this.position, this.radius);
    this.velocity.y = 0;

    const { x, z } = this.position;
    const pond = pondAt(x, z);
    this.swimming = pond !== undefined;
    const surfaceY = pond ? pond.level + waveHeight(x, z, time) - sink : terrainHeight(x, z);

    // damped so transition to/from water is smooth
    this.position.y = THREE.MathUtils.damp(this.position.y, surfaceY, 15, dt);
  }

  protected animate(dt: number, time: number): void {
    let pitch = 0; // reversed (+ is nose down)
    let roll = 0;
    let lift = 0;

    if (this.swimming) {
      // tilt to match the slope of the waves under the duck
      const { x, z } = this.position;
      const fx = Math.sin(this.heading) * 0.4;
      const fz = Math.cos(this.heading) * 0.4;
      const slopeForward = (waveHeight(x + fx, z + fz, time) - waveHeight(x - fx, z - fz, time)) / 0.8;
      const slopeSide = (waveHeight(x + fz, z - fx, time) - waveHeight(x - fz, z + fx, time)) / 0.8;

      pitch = -Math.atan(slopeForward);
      roll = Math.atan(slopeSide);
    }
    else {
      // waddle: rock side to side once per step
      const speed = Math.hypot(this.velocity.x, this.velocity.z);
      this.stepPhase += (speed * dt / stride) * Math.PI;
      const amount = Math.min(speed / 0.3, 1); // fades out as it stops
      roll = Math.sin(this.stepPhase) * 0.18 * amount;
      lift = Math.abs(Math.sin(this.stepPhase)) * 0.03 * amount;
      if (this.state === 'idle') {
        pitch = Math.max(0, Math.sin(time * 2 + this.seed)) ** 6 * 0.5; // occasional peck
      }
    }

    const k = 1 - Math.exp(-10 * dt);

    this.body.rotation.x += (pitch - this.body.rotation.x) * k;
    this.body.rotation.z += (roll - this.body.rotation.z) * k;
    this.body.position.y += (lift - this.body.position.y) * k;
  }

  private setState(state: DuckState): void {
    const [min, max] = stateDurations[state];

    this.state = state;
    this.stateTimer = THREE.MathUtils.randFloat(min, max);
  }

  // after wandering: rest, cross the shoreline, or keep wandering
  private chooseNextActivity(): void {
    const roll = Math.random();
    if (roll < 0.4) {
      this.setState('idle');
    }
    else if (roll < 0.7 && this.pickTravelTarget()) {
      this.setState('travel');
    }
    else {
      this.setState('wander');
    }
  }

  private pickTravelTarget(): boolean {
    if (!this.swimming) return randomWaterPoint(this.target);

    for (let attempt = 0; attempt < 20; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = THREE.MathUtils.randFloat(3, 6);
      const x = this.position.x + Math.sin(angle) * distance;
      const z = this.position.z + Math.cos(angle) * distance;

      if (isLand(x, z)) {
        this.target.set(x, 0, z);
        return true;
      }
    }
    return false;
  }
}

export async function spawnDucks(count: number): Promise<void> {
  const template = await loadModel(duckModelUrl);

  for (let i = 0; i < count; i++) {
    const model = template.clone();

    model.scale.setScalar(0.2);
    model.rotation.y = Math.PI / 2;
    model.position.y = 0.2;
    enableModelShadows(model);

    const x = THREE.MathUtils.randFloat(0, 40);
    const z = THREE.MathUtils.randFloat(0, 40);
    
    spawnAnimal(new Duck(model, x, terrainHeight(x, z), z));
  }
}