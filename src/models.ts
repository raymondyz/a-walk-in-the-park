import * as THREE from 'three';
import { loader } from './core';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

const cache = new Map<string, Promise<GLTF>>();

// downloads each .glb once
export function loadGLTF(url: string): Promise<GLTF> {
  let gltf = cache.get(url);
  if (!gltf) {
    gltf = loader.loadAsync(url);
    cache.set(url, gltf);
  }
  return gltf;
}

// call .clone() on the result for every instance
export function loadModel(url: string): Promise<THREE.Group> {
  return loadGLTF(url).then((gltf) => gltf.scene);
}

// pairs every object in source with its copy in clone
function mapClone(source: THREE.Object3D, clone: THREE.Object3D, map: Map<THREE.Object3D, THREE.Object3D>): void {
  map.set(source, clone);
  source.children.forEach((child, i) => mapClone(child, clone.children[i], map));
}

export function cloneSkinned<T extends THREE.Object3D>(source: T): T {
  const clone = source.clone();
  const map = new Map<THREE.Object3D, THREE.Object3D>();
  mapClone(source, clone, map);

  clone.traverse((object) => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    const { bones, boneInverses } = object.skeleton;
    const ownBones = bones.map((bone) => map.get(bone) as THREE.Bone);
    object.bind(new THREE.Skeleton(ownBones, boneInverses), object.bindMatrix);
  });
  return clone;
}

export function enableModelShadows(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}
