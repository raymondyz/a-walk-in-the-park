import * as THREE from 'three';
import { Animal, spawnAnimal } from './animal';
import { avoidColliders, stayInBounds, stayWhere, wander } from './steering';
import { resolveCollisions } from '../collision';
import { terrainHeight } from '../terrain';
import { isWater } from '../water';
import { enableModelShadows, loadModel } from '../models';
import { contains, playArea, randomPoint } from '../placement';
import rabbitModelUrl from '../../3d_models_glb_files/rabbit.glb?url';

type RabbitState = 'idle' | 'wander' | 'turn' | 'hop';

// how long each state lasts, [min, max] seconds
const stateDurations: Record<'idle' | 'wander', [number, number]> = {
  idle: [0.2, 0.6],
  wander: [2, 4]
};

const walkSpeed = 2.0;

const force = new THREE.Vector3();
const isLand = (x: number, z: number) => !isWater(x, z);

class Rabbit extends Animal {
  readonly tag = 'rabbit';
  maxSpeed = walkSpeed;
  maxForce = 2;
  turnRate = 5;
  radius = 0.3;

  private readonly hopStart = new THREE.Vector3();
  private hopElapsed = 0;
  private hopDuration = 1;
  private hopProgress = 0;
  private hopsRemaining = 0;
  private readonly hopTarget = new THREE.Vector3();
  private turnTarget = 0;

  state: RabbitState = 'idle';
  stateTimer = Math.random() * 3;

  private setTimedState(state: 'idle' | 'wander'): void {
    this.state = state;
    this.stateTimer = THREE.MathUtils.randFloat(...stateDurations[state]);
    this.maxSpeed = walkSpeed;
  }

  private beginTurn(): void {
    this.velocity.set(0, 0, 0);
    this.acceleration.set(0, 0, 0);
    this.turnTarget = this.heading + THREE.MathUtils.randFloat(-Math.PI / 2, Math.PI / 2);
    this.state = 'turn';
  }

  private beginHop(): void {
    const distance = THREE.MathUtils.randFloat(3, 5);
    const x = this.position.x + Math.sin(this.heading) * distance;
    const z = this.position.z + Math.cos(this.heading) * distance;

    if (!isLand(x, z) || !contains(playArea, x, z, this.radius)) {
      this.setTimedState('wander');
      return;
    }

    this.hopStart.copy(this.position);
    this.hopTarget.set(x, 0, z);
    this.hopElapsed = 0;
    this.hopDuration = distance / 4;
    this.hopProgress = 0;
    this.velocity.set(0, 0, 0);
    this.state = 'hop';
  }

  protected think(dt: number): void {
    if (this.state === 'idle') {
      this.stateTimer -= dt;
      this.acceleration.addScaledVector(this.velocity, -4);

      if (this.stateTimer <= 0) this.setTimedState('wander');
      return;
    }

    if (this.state === 'wander') {
      this.stateTimer -= dt;
      this.acceleration.addScaledVector(wander(this, dt, force), 1);
      this.acceleration.addScaledVector(stayWhere(this, isLand, force), 3);
      this.acceleration.addScaledVector(avoidColliders(this, force), 3);
      this.acceleration.addScaledVector(stayInBounds(this, force), 2);

      if (this.stateTimer <= 0) {
        this.hopsRemaining = THREE.MathUtils.randInt(1, 4);
        this.beginTurn();
      }
      return;
    }

    if (this.state === 'turn') {
      this.velocity.set(0, 0, 0);

      const difference = Math.atan2(
        Math.sin(this.turnTarget - this.heading),
        Math.cos(this.turnTarget - this.heading)
      );
      const maxTurn = this.turnRate * dt;
      this.heading += Math.sign(difference) * Math.min(Math.abs(difference), maxTurn);
      this.root.rotation.y = this.heading;

      if (Math.abs(difference) <= maxTurn) {
        this.heading = this.turnTarget;
        this.root.rotation.y = this.heading;
        this.beginHop();
      }
      return;
    }

    if (this.state === 'hop') {
      if (this.hopProgress >= 1) {
        this.hopsRemaining--;

        if (this.hopsRemaining > 0) {
          this.beginTurn();
        } else {
          this.setTimedState('idle');
        }
      }
      return;
    }
  }

  protected constrain(dt: number): void {
    if (this.state === 'hop') {
      this.hopElapsed = Math.min(this.hopElapsed + dt, this.hopDuration);
      this.hopProgress = this.hopElapsed / this.hopDuration;

      this.position.x = THREE.MathUtils.lerp(
        this.hopStart.x, this.hopTarget.x, this.hopProgress
      );
      this.position.z = THREE.MathUtils.lerp(
        this.hopStart.z, this.hopTarget.z, this.hopProgress
      );
    } else {
      resolveCollisions(this.position, this.radius);
    }

    this.velocity.y = 0;
    this.position.y = terrainHeight(this.position.x, this.position.z);
  }

  protected animate(): void {
    this.body.position.y = this.state === 'hop' ? Math.sin(Math.PI * this.hopProgress) * 1.0 : 0;
  }
}

function randomLandPosition(): THREE.Vector2 {
  for (let attempt = 0; attempt < 30; attempt++) {
    const { x, z } = randomPoint(playArea);

    if (!isWater(x, z)) return new THREE.Vector2(x, z);
  }

  throw new Error('Unable to find dry land for rabbit spawn');
}

export async function spawnRabbits(count: number): Promise<void> {
  const template = await loadModel(rabbitModelUrl);

  for (let i = 0; i < count; i++) {
    const model = template.clone();
    model.scale.setScalar(2.0);
    model.position.y = 0.3; // Adjust for the rabbit model's origin
    enableModelShadows(model);

    const position = randomLandPosition();
    spawnAnimal(
      new Rabbit(model, position.x, terrainHeight(position.x, position.y), position.y)
    );
  }
}