import { createTree, createBench, createDuck, createPond } from './objects';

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
  createDuck(0,0);
  createDuck(3,3);
  createDuck(8,6);
  createPond(30, 30);
}
