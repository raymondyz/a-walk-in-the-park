import * as THREE from 'three';
import { Animal, spawnAnimal } from './animal';
import { avoidColliders, stayInBounds, stayWhere, wander } from './steering';
import { resolveCollisions } from '../collision';
import { terrainHeight } from '../terrain';
import { isWater } from '../water';
import { cloneSkinned, enableModelShadows, loadModel } from '../models';
import personModelURL from '../../3d_models_glb_files/person.glb?url';

type HumanState = 'idle' | 'wander';

// how long each state lasts, [min, max] seconds
const stateDurations: Record<HumanState, [number, number]> = {
  idle: [1.5, 4],
  wander: [4, 10]
};

const walkSpeed = 0.8;
const stride = 0.6;
const humanHeight = 1;

const force = new THREE.Vector3();
const isLand = (x: number, z: number) => !isWater(x, z);

class Human extends Animal {
  readonly tag = 'human';
  maxSpeed = walkSpeed;
  maxForce = 2;
  turnRate = 4;
  radius = humanHeight * 0.25;

  state: HumanState = 'idle';
  stateTimer = Math.random() * 3;

  private readonly lastLandPosition = new THREE.Vector3();
  private readonly seed = Math.random() * 100;
  private stepPhase = 0;

  constructor(model: THREE.Object3D, x: number, y: number, z: number) {
    super(model, x, y, z);
    this.lastLandPosition.set(x, y, z);
  }

  protected think(dt: number): void {
    this.stateTimer -= dt;

    if (this.state === 'idle') {
      this.acceleration.addScaledVector(this.velocity, -4); // brake
      if (this.stateTimer <= 0) this.setState('wander');
    }
    else {
      this.acceleration.addScaledVector(wander(this, dt, force), 1);
      this.acceleration.addScaledVector(stayWhere(this, isLand, force), 3);

      if (this.stateTimer <= 0) {
        this.setState(Math.random() < 0.4 ? 'idle' : 'wander');
      }
    }

    this.acceleration.addScaledVector(avoidColliders(this, force), 3);
    this.acceleration.addScaledVector(stayInBounds(this, force), 2);
  }

  protected constrain(): void {
    resolveCollisions(this.position, this.radius);

    if (!isLand(this.position.x, this.position.z)) {
      this.position.x = this.lastLandPosition.x;
      this.position.z = this.lastLandPosition.z;
      this.velocity.x = 0;
      this.velocity.z = 0;
    } else {
      this.lastLandPosition.copy(this.position);
    }

    this.velocity.y = 0;

    const { x, z } = this.position;
    this.position.y = terrainHeight(x, z);
  }

  protected animate(dt: number, time: number): void {
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    this.stepPhase += (speed * dt / stride) * Math.PI;
    const walkAmount = Math.min(speed / walkSpeed, 1);
    const bob = Math.abs(Math.sin(this.stepPhase)) * 0.02 * walkAmount;
    const breathing = this.state === 'idle' ? Math.sin(time * 2 + this.seed) * 0.004 : 0;
    const k = 1 - Math.exp(-10 * dt);
    this.body.position.y += (bob + breathing - this.body.position.y) * k;
  }

  private setState(state: HumanState): void {
    const [min, max] = stateDurations[state];

    this.state = state;
    this.stateTimer = THREE.MathUtils.randFloat(min, max);
  }

}

function randomLandPosition(): THREE.Vector2 {
  for (let attempt = 0; attempt < 30; attempt++) {
    const x = THREE.MathUtils.randFloat(0, 40);
    const z = THREE.MathUtils.randFloat(0, 40);
    if (isLand(x, z)) return new THREE.Vector2(x, z);
  }

  throw new Error('Unable to find dry land for human spawn');
}

export async function spawnHumans(count: number): Promise<void> {
  const template = await loadModel(personModelURL);

  for (let i = 0; i < count; i++) {
    const model = cloneSkinned(template);

    model.rotation.y = Math.PI / 2;
    const bounds = new THREE.Box3().setFromObject(model);
    const modelHeight = bounds.getSize(new THREE.Vector3()).y;
    if (modelHeight <= 0) throw new Error('person.glb has no measurable height');

    model.scale.setScalar(humanHeight / modelHeight);
    model.updateMatrixWorld(true);
    model.position.y = -new THREE.Box3().setFromObject(model).min.y;
    enableModelShadows(model);

    const position = randomLandPosition();
    spawnAnimal(
      new Human(model, position.x, terrainHeight(position.x, position.y) + 8, position.y)
    );
  }
}