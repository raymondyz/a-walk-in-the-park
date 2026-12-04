import * as THREE from 'three';
import { camera, loader, photographLayer, scene } from './core';
import { terrainHeight, terrainNormal } from './terrain';
import { waterMaterial, ponds } from './water';
import { initBalloon } from './balloon';
import { colliders, circleCollider, boxCollider, pondColliders } from './collision';
import { sceneDict } from './detection';
import { enableModelShadows, loadModel } from './models';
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

const wallThickness = 1;

// invisible walls just outside the area
export function createBorder(area: Area): void {
  const { minX, maxX, minZ, maxZ } = area;
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  const halfX = (maxX - minX) / 2 + wallThickness; // long enough to close the corners
  const halfZ = (maxZ - minZ) / 2 + wallThickness;
  const t = wallThickness / 2;

  colliders.push(
    boxCollider(minX - t, centerZ, t, halfZ),
    boxCollider(maxX + t, centerZ, t, halfZ),
    boxCollider(centerX, minZ - t, halfX, t),
    boxCollider(centerX, maxZ + t, halfX, t),
  );
}

const treeSpacing = 2.5;

export function createTree(x: number, z: number, scale = THREE.MathUtils.randFloat(0.7, 1.5), modelUrl = broccoliTreeModelUrl): void {
  reserveSpace(x, z, treeSpacing * scale);

  loadModel(modelUrl).then((template) => {
    const tree = template.clone();
    tree.position.set(x, terrainHeight(x,z), z);
    tree.rotateY(Math.random() * 2 * Math.PI);
    tree.scale.setScalar(scale);
    enableModelShadows(tree);
    scene.add(tree);
    sceneDict.set(tree, 'tree');
    colliders.push(circleCollider(x, z, scale));
  }).catch((error) => console.error(`Unable to load ${modelUrl}`, error));
}

export function createRandomTree(area: Area, exclude?: Area): boolean {
  const pine = Math.random() < 0.5;
  const scale = pine ? THREE.MathUtils.randFloat(0.7, 1.2) : THREE.MathUtils.randFloat(0.7, 1.5);
  const spot = findFreeSpot(area, treeSpacing * scale, exclude); // check room at the size it will actually be
  if (!spot) return false;
  createTree(spot.x, spot.z, scale, pine ? treeModelUrl : broccoliTreeModelUrl);
  return true;
}

export function createBench(x: number, z: number): void {
  reserveSpace(x, z, 3);

  loader.load(benchModelUrl, (gltf) => {
    const bench = gltf.scene;
    bench.position.set(x, terrainHeight(x,z)+.6, z);
    bench.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), terrainNormal(x, z));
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
    ponds.push({
      x,
      z,
      radius: 2 * scale,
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

type FoliageKind = { url: string; weight: number; scale: number; castShadow: boolean };

// weight = how common it is
const foliageKinds: FoliageKind[] = [
  { url: flower_blueModelUrl, weight: 1, scale: 1, castShadow: true },
  { url: flower_redModelUrl, weight: 1, scale: 1, castShadow: true },
  { url: flower_yellowModelUrl, weight: 1, scale: 1, castShadow: true },
  { url: flower_cyanModelUrl, weight: 1, scale: 1, castShadow: true },
  { url: rock1ModelUrl, weight: 1, scale: 0.2, castShadow: true },
  { url: rock2ModelUrl, weight: 1, scale: 0.2, castShadow: true },
  { url: brown_mushroomModelUrl, weight: 1, scale: 0.1, castShadow: true },
  { url: grassTuftModelUrl, weight: 63, scale: 3, castShadow: false }, // too small for a visible shadow
];

const totalFoliageWeight = foliageKinds.reduce((sum, kind) => sum + kind.weight, 0);

function randomFoliageKind(): number {
  let roll = Math.random() * totalFoliageWeight;
  for (let i = 0; i < foliageKinds.length; i++) {
    roll -= foliageKinds[i].weight;
    if (roll < 0) return i;
  }
  return foliageKinds.length - 1;
}

// spots are picked immediately (so later spawns see the same footprints), models are added once loaded
export async function scatterFoliage(area: Area, count: number, exclude?: Area): Promise<void> {
  const spots: { x: number; z: number }[][] = foliageKinds.map(() => []);
  for (let i = 0; i < count; i++) {
    const spot = findFreeSpot(area, 0.5, exclude);
    if (spot) spots[randomFoliageKind()].push(spot);
  }

  await Promise.all(foliageKinds.map(async (kind, i) => {
    if (spots[i].length > 0) addFoliageInstances(await loadModel(kind.url), kind, spots[i]);
  }));
}

const placement = new THREE.Object3D();
const partMatrix = new THREE.Matrix4();

// one InstancedMesh per mesh in the model, so thousands of plants cost a handful of draw calls
function addFoliageInstances(model: THREE.Object3D, kind: FoliageKind, spots: { x: number; z: number }[]): void {
  model.updateMatrixWorld(true);
  const lift = -new THREE.Box3().setFromObject(model).min.y * kind.scale; // rest the base on the ground

  // one transform per plant, shared by all of its parts
  const plants = spots.map(({ x, z }) => {
    placement.position.set(x, terrainHeight(x, z) + lift, z);
    placement.rotation.y = Math.random() * Math.PI * 2;
    placement.scale.setScalar(kind.scale);
    placement.updateMatrix();
    return placement.matrix.clone();
  });

  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const mesh = new THREE.InstancedMesh(child.geometry, child.material, plants.length);
    plants.forEach((plant, i) => mesh.setMatrixAt(i, partMatrix.multiplyMatrices(plant, child.matrixWorld)));
    mesh.computeBoundingSphere();
    mesh.castShadow = kind.castShadow;
    mesh.receiveShadow = true;
    mesh.raycast = () => {}; // photos see through foliage, and testing thousands of copies per ray is slow
    scene.add(mesh);
  });
}
