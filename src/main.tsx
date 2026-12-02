import './style.css';
import { createRoot } from 'react-dom/client';
import { renderer, scene, camera, timer } from './core';
import { buildWorld } from './world';
import { updatePlayer } from './player';
import { updateWater } from './water';
import { updateAnimals } from './animals/animal';
import { spawnTestAnimals } from './animals/testAnimal';
import App from './App';

const app = document.getElementById('react-root');
if (!app) throw new Error('Missing app');

const reactMount = document.getElementById('react-root');
if (!reactMount) throw new Error('Missing #react-root');

const root = createRoot(reactMount);

root.render(<App />);

buildWorld();
spawnTestAnimals(10);

/* ===== Animation Loop ===== */

renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  // Clamp so a long hitch can't fling animals across the map
  const dt = Math.min(timer.getDelta(), 0.1);
  const time = timer.getElapsed();

  updatePlayer();
  updateAnimals(dt, time);
  updateWater(time);
  renderer.render(scene, camera);
});
