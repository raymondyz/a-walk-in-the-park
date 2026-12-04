import { createBoundaries, createBench, createPond, createBalloon, createFolliage, createRandomTree } from './objects';
import { camera } from './core';
import { reserveSpace, type Area } from './placement';
import { spawnDucks } from './animals/duck';
import { spawnRabbits } from './animals/rabbit';
import { spawnFlock } from './animals/bird';
import { spawnHumans } from './animals/human';
import { spawnFish } from './animals/fish';


/* ===== Scene Creation Code ===== */

const amountOfFolliageToSpawn = 800;
const treeCount = 25;
const treeArea: Area = { minX: -5, maxX: 45, minZ: -5, maxZ: 45 };

export function buildWorld(): void {
  createBoundaries();
  createBench(20, 30);
  createPond(26.5, 20, 2.5);
  reserveSpace(camera.position.x, camera.position.z, 2); // keep trees off the player's spawn

  let missed = 0;
  for (let i = 0; i < treeCount; i++) {
    if (!createRandomTree(treeArea)) missed++;
  }
  if (missed > 0) console.warn(`No room for ${missed} of ${treeCount} trees, lower treeSpacing or widen treeArea`);

  createBalloon(55, 50, 60);
  spawnDucks(6).catch((error) => console.error('Unable to load duck.glb', error));
  spawnHumans(8).catch((error) => console.error('Unable to load person.glb', error));
  spawnRabbits(6).catch((error) => console.error('Unable to load rabbit.glb', error));
  spawnFlock(10, 10, 30).catch((error) => console.error('Unable to load bird.glb', error));
  spawnFlock(6, 30, 10).catch((error) => console.error('Unable to load bird.glb', error));
  spawnFish(10).catch((error) => console.error('Unable to load fih.glb', error));

  for (let i = 0; i < amountOfFolliageToSpawn; i++) {
    createFolliage(treeArea);
  }

}
