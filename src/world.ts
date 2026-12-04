import { createBoundaries, createTree, createBench, createPond, createBalloon, createFolliage } from './objects';
import { spawnDucks } from './animals/duck';
import { spawnRabbits } from './animals/rabbit';
import { spawnFlock } from './animals/bird';
import { spawnHumans } from './animals/human';


/* ===== Scene Creation Code ===== */

const amountOfFolliageToSpawn = 800;

export function buildWorld(): void {
  for(let i = 0; i < 5; i++)
  {
    for(let j = 0; j < 5; j++)
    {
      createTree(i * 10 + Math.random() * 2 - 1, j * 10 + Math.random() * 2 - 1);
    }
  }

  createBoundaries();
  createBench(10.8,12);
  createPond(26.5, 20, 2.5);
  createBalloon(55, 50, 60);
  spawnDucks(6).catch((error) => console.error('Unable to load duck.glb', error));
  spawnHumans(8).catch((error) => console.error('Unable to load person.glb', error));
  spawnRabbits(6).catch((error) => console.error('Unable to load rabbit.glb', error));
  spawnFlock(10, 10, 30).catch((error) => console.error('Unable to load bird.glb', error));
  spawnFlock(6, 30, 10).catch((error) => console.error('Unable to load bird.glb', error));

  for (let i = 0; i < amountOfFolliageToSpawn; i++) {
    const x = Math.random() * 40;
    const z = Math.random() * 40;
    createFolliage(x, z);
  }

}
