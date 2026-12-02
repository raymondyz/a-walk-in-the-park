import * as THREE from 'three';
import { Animal, spawnAnimal } from './animal';
import { avoidColliders, stayInBounds, wander } from './steering';
import { resolveCollisions } from '../collision';
import { terrainHeight } from '../terrain';

const force = new THREE.Vector3();
const geometry = new THREE.BoxGeometry(0.4, 0.4, 0.8);
const material = new THREE.MeshStandardMaterial({ color: 0xff8800 });

class TestAnimal extends Animal {
  readonly tag = 'bird';
  maxSpeed = 1.5;
  maxForce = 3;

  protected think(dt: number): void {
    this.acceleration.addScaledVector(wander(this, dt, force), 1);
    this.acceleration.addScaledVector(avoidColliders(this, force), 3);
    this.acceleration.addScaledVector(stayInBounds(this, force), 2);
  }

  protected constrain(): void {
    resolveCollisions(this.position, this.radius);
    this.velocity.y = 0;
    this.position.y = terrainHeight(this.position.x, this.position.z) + 0.2;
  }
}

export function spawnTestAnimals(count: number): void {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * 40;
    const z = Math.random() * 40;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    spawnAnimal(new TestAnimal(mesh, x, terrainHeight(x, z), z));
  }
}
