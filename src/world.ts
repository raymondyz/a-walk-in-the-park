import { createTree, createBench, createPond, createBalloon } from './objects';
import { spawnDucks } from './animals/duck';
import { spawnRabbits } from './animals/rabbit';
import { spawnFlock } from './animals/bird';


/* ===== Scene Creation Code ===== */

export function buildWorld(): void {
  for(let i = 0; i < 5; i++)
  {
    for(let j = 0; j < 5; j++)
    {
      createTree(i * 10 + Math.random() * 2 - 1, j * 10 + Math.random() * 2 - 1);
    }
  }

  createBench(10.8,12);
  createPond(30, 30);
  createBalloon(75, 50, 80);
  spawnDucks(6).catch((error) => console.error('Unable to load duck.glb', error));
  spawnRabbits(6).catch((error) => console.error('Unable to load rabbit.glb', error));
  spawnFlock(12, 10, 30).catch((error) => console.error('Unable to load bird.glb', error));
  spawnFlock(8, 30, 10).catch((error) => console.error('Unable to load bird.glb', error));

}
