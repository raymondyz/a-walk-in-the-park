import * as THREE from 'three';
import { camera, loader, photographLayer, scene } from './core';
import { groundSize, terrainHeight, terrainNormal } from './terrain';
import { waterMaterial, ponds } from './water';
import { initBalloon } from './balloon';
import { colliders, circleCollider, boxCollider, pondColliders } from './collision';
import { sceneDict } from './detection';
import { enableModelShadows } from './models';
import { registerPhotograph, setPhotographTexture } from './photograph';
import { findFreeSpot, reserveSpace, type Area } from './placement';

// model imports
import treeModelUrl from '../3d_models_glb_files/pine_tree.glb?url';
import broccoliTreeModelUrl from '../3d_models_glb_files/broccoli_tree.glb?url';
import benchModelUrl from '../3d_models_glb_files/bench.glb?url';
import duckModelUrl from '../3d_models_glb_files/duck.glb?url';
import rabbitModelUrl from '../3d_models_glb_files/rabbit.glb?url';
import pondModelUrl from '../3d_models_glb_files/sub_plane.glb?url';
import balloonModelUrl from '../3d_models_glb_files/hot_air_balloon.glb?url';
import photographModelUrl from '../3d_models_glb_files/photograph.glb?url';
// Folliage models
import flower_blueModelUrl from '../3d_models_glb_files/flower_blue.glb?url';
import flower_redModelUrl from '../3d_models_glb_files/flower_red.glb?url';
import flower_yellowModelUrl from '../3d_models_glb_files/flower_yellow.glb?url';
import flower_cyanModelUrl from '../3d_models_glb_files/flower_cyan.glb?url';
import brown_mushroomModelUrl from '../3d_models_glb_files/brown_mushroom.glb?url';
import grassTuftModelUrl from '../3d_models_glb_files/grass_tuft.glb?url';
// Rocks models
import rock1ModelUrl from '../3d_models_glb_files/rock1.glb?url';
import rock2ModelUrl from '../3d_models_glb_files/rock2.glb?url';

export function createBoundaries() {
  const edge = groundSize / 2;
  const wallThickness = 1;
  const wallSpan = edge + wallThickness / 2;

  colliders.push(
    boxCollider(-edge, 0, wallThickness / 2, wallSpan),
    boxCollider( edge, 0, wallThickness / 2, wallSpan),
    boxCollider(0, -edge, wallSpan, wallThickness / 2),
    boxCollider(0,  edge, wallSpan, wallThickness / 2),
  );
}

const treeSpacing = 2.5;

export function createTree(x: number, z: number, scale = THREE.MathUtils.randFloat(0.7, 1.5), modelUrl = broccoliTreeModelUrl): void {
  reserveSpace(x, z, treeSpacing * scale);

  loader.load(modelUrl, (gltf) => {
    const tree = gltf.scene;
    tree.position.set(x, terrainHeight(x,z), z);
    tree.rotateY(Math.random() * 2 * Math.PI);
    tree.scale.setScalar(scale);
    enableModelShadows(tree);
    scene.add(tree);
    sceneDict.set(tree, 'tree');
    colliders.push(circleCollider(x, z, scale));
  }, undefined, (error) => {
    console.error('Unable to load broccoli_tree.glb', error);
  });
}

export function createRandomTree(area: Area): boolean {
  const scale = THREE.MathUtils.randFloat(0.7, 1.5);
  const spot = findFreeSpot(area, treeSpacing * scale);
  if (!spot) return false;

  switch (THREE.MathUtils.randInt(0, 1)) {
    case 0:
      createTree(spot.x, spot.z, THREE.MathUtils.randFloat(0.7, 1.2), treeModelUrl);
      break;
    default:
      createTree(spot.x, spot.z, THREE.MathUtils.randFloat(0.7, 1.5), broccoliTreeModelUrl);
  }
  return true;
}

export function createBench(x: number, z: number): void {
  reserveSpace(x, z, 3);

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

export function createPond(x: number, z: number, scale: number = 1): void
{
  reserveSpace(x, z, 2 * scale);

  loader.load(pondModelUrl, (gltf) => {
    const pond = gltf.scene;
    pond.scale.set(scale, 1, scale);
    pond.position.set(x, terrainHeight(x,z)+4.5, z);
    pond.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = waterMaterial;
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    sceneDict.set(pond, 'pond');
    scene.add(pond);
    pondColliders.push(circleCollider(x, z, 2*scale));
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
  photograph.traverse((object) => object.layers.set(photographLayer));
  const pictureMesh = photograph.getObjectByName('picture');

  if (!(pictureMesh instanceof THREE.Mesh)) {
    throw new Error('photograph.glb is missing its picture mesh');
  }

  const texture = await new THREE.TextureLoader().loadAsync(photo);
  // The GLB picture plane is behind its backing, so bring it forward.
  pictureMesh.position.z = 0.04;
  setPhotographTexture(pictureMesh, texture);
  // Adjust these camera-local values to move or resize the photo on screen.
  photograph.position.set(0, 0, -2);
  photograph.scale.setScalar(0.5);
  camera.add(photograph);
  registerPhotograph(photograph);

  return photograph;
}

function placeFoliageOnTerrain(object: THREE.Object3D, x: number, z: number): void {
  object.position.set(x, 0, z);
  object.rotateY(Math.random() * 2 * Math.PI);
  object.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(object);
  object.position.y = terrainHeight(x, z) - bounds.min.y;
}

export function createFolliage(area: Area): void 
{
  let ranVal : number = Math.floor(Math.random() * 70);
  
  const { x, z } = findFreeSpot(area, 0.5) ?? { x: Math.random() * 40, z: Math.random() * 40};

  switch(ranVal) {
    case 0:
      loader.load(flower_blueModelUrl, (gltf) => {
        const flower = gltf.scene;
        placeFoliageOnTerrain(flower, x, z);
        enableModelShadows(flower);
        scene.add(flower);
      });
      break;
    case 1:
      loader.load(flower_redModelUrl, (gltf) => {
        const flower = gltf.scene;
        placeFoliageOnTerrain(flower, x, z);
        enableModelShadows(flower);
        scene.add(flower);
      });
      break;
    case 2:
      loader.load(flower_yellowModelUrl, (gltf) => {
        const flower = gltf.scene;
        placeFoliageOnTerrain(flower, x, z);
        enableModelShadows(flower);
        scene.add(flower);
      });
      break;
    case 3:
      loader.load(flower_cyanModelUrl, (gltf) => {
        const flower = gltf.scene;
        placeFoliageOnTerrain(flower, x, z);
        enableModelShadows(flower);
        scene.add(flower);
      });
      break;
    case 4:
      loader.load(rock1ModelUrl, (gltf) => {
        const rock = gltf.scene;
        rock.scale.setScalar(0.2);
        placeFoliageOnTerrain(rock, x, z);
        enableModelShadows(rock);
        scene.add(rock);
      });
      break;
    case 5:
      loader.load(rock2ModelUrl, (gltf) => {
        const rock = gltf.scene;
        rock.scale.setScalar(0.2);
        placeFoliageOnTerrain(rock, x, z);
        enableModelShadows(rock);
        scene.add(rock);
      });
      break;
    case 6:
      loader.load(brown_mushroomModelUrl, (gltf) => {
        const shroom = gltf.scene;
        shroom.scale.set(0.1, 0.1, 0.1)
        placeFoliageOnTerrain(shroom, x, z);
        enableModelShadows(shroom);
        scene.add(shroom);
      });
      break;
    default:
      loader.load(grassTuftModelUrl, (gltf) => {
        const grass = gltf.scene;
        grass.scale.setScalar(3);
        placeFoliageOnTerrain(grass, x, z);
        enableModelShadows(grass);
        scene.add(grass);
      });
      break;
  }

}