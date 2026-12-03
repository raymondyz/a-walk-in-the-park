import * as THREE from 'three';
import { camera, loader, scene } from './core';
import { terrainHeight, terrainNormal } from './terrain';
import { waterMaterial, ponds } from './water';
import { initBalloon } from './balloon';
import { colliders, circleCollider, boxCollider } from './collision';
import { sceneDict } from './detection';
import { enableModelShadows } from './models';
import { registerPhotograph } from './photograph';

// model imports
import treeModelUrl from '../3d_models_glb_files/pine_tree.glb?url';
import benchModelUrl from '../3d_models_glb_files/bench.glb?url';
import duckModelUrl from '../3d_models_glb_files/duck.glb?url';
import rabbitModelUrl from '../3d_models_glb_files/rabbit.glb?url';
import pondModelUrl from '../3d_models_glb_files/sub_plane.glb?url';
import balloonModelUrl from '../3d_models_glb_files/hot_air_balloon.glb?url';
import photographModelUrl from '../3d_models_glb_files/photograph.glb?url';

export function createTree(x: number, z: number): void {

  loader.load(treeModelUrl, (gltf) => {
    const tree = gltf.scene;
    tree.position.set(x, terrainHeight(x,z), z);
    enableModelShadows(tree);
    scene.add(tree);
    sceneDict.set(tree, 'tree');
    colliders.push(circleCollider(x, z, 1.0));
  }, undefined, (error) => {
    console.error('Unable to load pine_tree.glb', error);
  });
}

export function createBench(x: number, z: number): void {

  loader.load(benchModelUrl, (gltf) => {
    const bench = gltf.scene;
    bench.position.set(x, terrainHeight(x,z)+.6, z);
    bench.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), terrainNormal(x, z));
    bench.rotateY(Math.PI);
    enableModelShadows(bench);
    sceneDict.set(bench, 'bench');
    colliders.push(boxCollider(x, z, 2.86, 1.0, Math.PI));
    scene.add(bench);
  }, undefined, (error) => {
    console.error('Unable to load bench.glb', error);
  });
}

export function createDuck(x: number, z: number): void {

  loader.load(duckModelUrl, (gltf) => {
    const duck = gltf.scene;
    duck.position.set(x, terrainHeight(x,z)+.1, z);
    duck.scale.set(0.2, 0.2, 0.2);
    enableModelShadows(duck);
    scene.add(duck);
    sceneDict.set(duck, 'duck');
  }, undefined, (error) => {
    console.error('Unable to load duck.glb', error);
  });
}

export function createRabbit(x: number, z: number): void {
  loader.load(rabbitModelUrl, (gltf) => {
    const rabbit = gltf.scene;
    rabbit.position.set(x, terrainHeight(x,z)+.1, z);
    rabbit.scale.set(0.2, 0.2, 0.2);
    enableModelShadows(rabbit);
    scene.add(rabbit);
    sceneDict.set(rabbit, 'rabbit');
  }, undefined, (error) => {
    console.error('Unable to load rabbit.glb', error);
  });
}

export function createPond(x: number, z: number): void
{
  loader.load(pondModelUrl, (gltf) => {
    const pond = gltf.scene;
    pond.position.set(x, terrainHeight(x,z), z);
    pond.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = waterMaterial;
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    sceneDict.set(pond, 'pond');
    scene.add(pond);
    const bounds = new THREE.Box3().setFromObject(pond);
    ponds.push({
      minX: bounds.min.x,
      maxX: bounds.max.x,
      minZ: bounds.min.z,
      maxZ: bounds.max.z,
      level: pond.position.y
    });
  }, undefined, (error) => {
    console.error('Unable to load sub_plane.glb', error);
  });
}

export function createBalloon(x: number, y: number, z: number): void {
  loader.load(balloonModelUrl, (gltf) => {
    const balloon = gltf.scene;
    balloon.position.set(x, y, z);
    initBalloon(balloon, y);
    balloon.scale.setScalar(8);
    enableModelShadows(balloon);
    scene.add(balloon);
    sceneDict.set(balloon, 'balloon');
    // colliders.push(circleCollider(x, z, 1.0));
  }, undefined, (error) => {
    console.error('Unable to load hot_air_balloon.glb', error);
  });
}

export async function createPhotograph(photo: string): Promise<THREE.Group> {
  const gltf = await loader.loadAsync(photographModelUrl);
  const photograph = gltf.scene;
  const pictureMesh = photograph.getObjectByName('picture');

  if (!(pictureMesh instanceof THREE.Mesh)) {
    throw new Error('photograph.glb is missing its picture mesh');
  }

  const texture = await new THREE.TextureLoader().loadAsync(photo);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.needsUpdate = true;
  // The GLB picture plane is behind its backing, so bring it forward.
  pictureMesh.position.z = 0.04;
  pictureMesh.material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide
  });
  // Adjust these camera-local values to move or resize the photo on screen.
  photograph.position.set(0, 0, -2);
  photograph.scale.setScalar(0.5);
  camera.add(photograph);
  registerPhotograph(photograph);

  return photograph;
}
