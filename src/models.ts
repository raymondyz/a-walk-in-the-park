import * as THREE from 'three';
import { loader } from './core';

const cache = new Map<string, Promise<THREE.Group>>();

// downloads each .glb once, call .clone() on the result for every instance
export function loadModel(url: string): Promise<THREE.Group> {
  let model = cache.get(url);
  if (!model) {
    model = loader.loadAsync(url).then((gltf) => gltf.scene);
    cache.set(url, model);
  }
  return model;
}

export function enableModelShadows(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}
