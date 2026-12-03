import * as THREE from 'three';
import { Animal, neighbours, spawnAnimal } from './animal';
import { alignment, avoidColliders, cohesion, separation, stayInBounds, stayInHeightBand, wander } from './steering';
import { terrainHeight } from '../terrain';
import { cloneSkinned, enableModelShadows, loadGLTF } from '../models';
import birdModelUrl from '../../3d_models_glb_files/bird.glb?url';

const cruiseSpeed = 6;
const minSpeed = 3;
const maxClimb = 2;
const perception = 6; // how far a bird can see others in flock
const personalSpace = 1.8;
const minHeight = 16; // above the ground
const maxHeight = 30;
const treeTop = 23;

const force = new THREE.Vector3();

class Bird extends Animal {
  readonly tag = 'bird';
  maxSpeed = cruiseSpeed;
  maxForce = 4;
  turnRate = 5;
  radius = 0.6;

  private readonly mixer: THREE.AnimationMixer;
  private readonly flap: THREE.AnimationAction;
  private flapping = true;
  private flapTimer = Math.random() * 2;
  private flapWeight = 1;
  private lastHeading = this.heading;

  constructor(model: THREE.Object3D, clip: THREE.AnimationClip, x: number, y: number, z: number) {
    super(model, x, y, z);

    this.mixer = new THREE.AnimationMixer(model);
    this.flap = this.mixer.clipAction(clip).play();
    this.flap.time = Math.random() * clip.duration;
    this.flap.timeScale = THREE.MathUtils.randFloat(6, 8);

    this.velocity.set(Math.sin(this.heading), 0, Math.cos(this.heading)).multiplyScalar(cruiseSpeed);
  }

  protected think(dt: number): void {
    const flock = neighbours(this, perception);

    this.acceleration.addScaledVector(separation(this, flock, personalSpace, force), 1.5);
    this.acceleration.addScaledVector(alignment(this, flock, force), 1);
    this.acceleration.addScaledVector(cohesion(this, flock, force), 1);
    this.acceleration.addScaledVector(wander(this, dt, force), 0.3);
    this.acceleration.addScaledVector(stayInBounds(this, force, 10), 2);
    this.acceleration.addScaledVector(stayInHeightBand(this, minHeight, maxHeight, force), 2);

    if (this.heightAboveGround() < treeTop) {
      this.acceleration.addScaledVector(avoidColliders(this, force, 5, 2.5), 3);
    }
  }

  protected constrain(): void {
    this.velocity.y = THREE.MathUtils.clamp(this.velocity.y, -maxClimb, maxClimb);
    const speed = this.velocity.length();
    if (speed < minSpeed) this.velocity.multiplyScalar(minSpeed / Math.max(speed, 0.001));

    // never fly into the ground
    const floor = terrainHeight(this.position.x, this.position.z) + 3;
    if (this.position.y < floor) {
      this.position.y = floor;
      this.velocity.y = Math.max(this.velocity.y, 0);
    }
  }

  protected animate(dt: number): void {
    const yawRate = dt > 0 ? (this.heading - this.lastHeading) / dt : 0;
    this.lastHeading = this.heading;

    const bank = THREE.MathUtils.clamp(-yawRate * 0.5, -0.9, 0.9);
    const pitch = -Math.atan2(this.velocity.y, Math.hypot(this.velocity.x, this.velocity.z)); // nose up when climbing

    const k = 1 - Math.exp(-6 * dt);

    this.body.rotation.x += (pitch - this.body.rotation.x) * k;
    this.body.rotation.z += (bank - this.body.rotation.z) * k;

    this.flapTimer -= dt;
    if (this.flapTimer <= 0) {
      this.flapping = !this.flapping;
      this.flapTimer = this.flapping ? THREE.MathUtils.randFloat(1.5, 3) : THREE.MathUtils.randFloat(1, 2.5);
    }

    const wantFlap = this.flapping || this.velocity.y > 0.5 ? 1 : 0;

    this.flapWeight = THREE.MathUtils.damp(this.flapWeight, wantFlap, 4, dt);
    this.flap.setEffectiveWeight(this.flapWeight); // 0 = rest pose
    this.mixer.update(dt);
  }

  private heightAboveGround(): number {
    return this.position.y - terrainHeight(this.position.x, this.position.z);
  }
}

export async function spawnFlock(count: number, x: number, z: number): Promise<void> {
  const gltf = await loadGLTF(birdModelUrl);
  const clip = gltf.animations[0];

  for (let i = 0; i < count; i++) {
    const model = cloneSkinned(gltf.scene);

    model.scale.setScalar(0.15);
    model.rotation.y = Math.PI;
    enableModelShadows(model);

    const bx = x + THREE.MathUtils.randFloatSpread(6);
    const bz = z + THREE.MathUtils.randFloatSpread(6);
    const by = terrainHeight(bx, bz) + THREE.MathUtils.randFloat(minHeight, maxHeight);
    
    spawnAnimal(new Bird(model, clip, bx, by, bz));
  }
}
