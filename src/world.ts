import { createBorder, createBench, createPond, createBalloon, createRandomTree, scatterFoliage } from './objects';
import { camera } from './core';
import { parkArea, playArea, reserveSpace, type Area } from './placement';
import { spawnDucks } from './animals/duck';
import { spawnRabbits } from './animals/rabbit';
import { spawnFlock } from './animals/bird';
import { spawnHumans } from './animals/human';
import { spawnFish } from './animals/fish';


/* ===== Scene Creation Code ===== */

function plantTrees(area: Area, count: number, exclude?: Area): void {
  let missed = 0;
  for (let i = 0; i < count; i++) {
    if (!createRandomTree(area, exclude)) missed++;
  }
  if (missed > 0) console.warn(`No room for ${missed} of ${count} trees, lower treeSpacing or widen the area`);
}

export function buildWorld(): void {
  createBorder(playArea);
  createBench(20, 30);
  createPond(26.5, 20, 2.5);
  reserveSpace(camera.position.x, camera.position.z, 2); // keep trees off the player's spawn

  plantTrees(playArea, 25);
  plantTrees(parkArea, 200, playArea); // background woodland, outside the fence

  createBalloon(55, 50, 60);
  spawnDucks(6).catch((error) => console.error('Unable to load duck.glb', error));
  spawnHumans(8).catch((error) => console.error('Unable to load person.glb', error));
  spawnRabbits(6).catch((error) => console.error('Unable to load rabbit.glb', error));
  spawnFlock(10, 10, 30).catch((error) => console.error('Unable to load bird.glb', error));
  spawnFlock(6, 30, 10).catch((error) => console.error('Unable to load bird.glb', error));
  spawnFish(10).catch((error) => console.error('Unable to load fih.glb', error));

  // after the trees and fence, so plants keep out of their footprints and the pond
  scatterFoliage(playArea, 800).catch((error) => console.error('Unable to load foliage', error));
  scatterFoliage(parkArea, 5000, playArea).catch((error) => console.error('Unable to load foliage', error));
}
