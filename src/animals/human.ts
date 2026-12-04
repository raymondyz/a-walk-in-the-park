import * as THREE from 'three';
import { Animal, spawnAnimal } from './animal';
import { avoidColliders, stayInBounds, stayWhere, wander } from './steering';
import { resolveCollisions } from '../collision';
import { terrainHeight } from '../terrain';
import { isWater } from '../water';
import { cloneSkinned, enableModelShadows, loadGLTF } from '../models';
import { playArea, randomPoint } from '../placement';
import personModelURL from '../../3d_models_glb_files/person.glb?url';

type HumanState = 'idle' | 'wander';

// how long each state lasts, [min, max] seconds
const stateDurations: Record<HumanState, [number, number]> = {
  idle: [1.5, 4],
  wander: [4, 10]
};

const walkSpeed = 0.8;
const humanHeight = 2;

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
  private readonly mixer: THREE.AnimationMixer;
  private readonly walkAction: THREE.AnimationAction;
  private walkWeight = 0;

  constructor(model: THREE.Object3D, walkClip: THREE.AnimationClip, x: number, y: number, z: number) {
    super(model, x, y, z);
    this.lastLandPosition.set(x, y, z);
    this.mixer = new THREE.AnimationMixer(model);
    this.walkAction = this.mixer.clipAction(walkClip);
    this.walkAction.setEffectiveWeight(0).play();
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

  protected animate(dt: number): void {
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    const targetWeight = speed > 0.05 ? 1 : 0;
    this.walkWeight = THREE.MathUtils.damp(this.walkWeight, targetWeight, 8, dt);
    this.walkAction.setEffectiveWeight(this.walkWeight);
    this.mixer.update(dt);
  }

  private setState(state: HumanState): void {
    const [min, max] = stateDurations[state];

    this.state = state;
    this.stateTimer = THREE.MathUtils.randFloat(min, max);
  }

}

function randomLandPosition(): THREE.Vector2 {
  for (let attempt = 0; attempt < 30; attempt++) {
    const { x, z } = randomPoint(playArea);
    if (isLand(x, z)) return new THREE.Vector2(x, z);
  }

  throw new Error('Unable to find dry land for human spawn');
}

export async function spawnHumans(count: number): Promise<void> {
  const gltf = await loadGLTF(personModelURL);
  const walkClip = gltf.animations[0];
  if (!walkClip) throw new Error('person.glb is missing its walking animation');

  for (let i = 0; i < count; i++) {
    const model = cloneSkinned(gltf.scene);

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
      new Human(model, walkClip, position.x, terrainHeight(position.x, position.y) + 8, position.y)
    );
  }
}