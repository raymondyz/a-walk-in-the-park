import './style.css';
import { createRoot } from 'react-dom/client';
import { renderer, timer, updateSun } from './core';
import { buildWorld } from './world';
import { updatePlayer } from './player';
import { updateWater } from './water';
import { updateAnimals } from './animals/animal';
import { animatePhotograph } from './photograph';
import App from './App';
import { updateBalloon } from './balloon';
import { renderPostProcessing } from './PostProcessing';

const app = document.getElementById('react-root');
if (!app) throw new Error('Missing app');

const reactMount = document.getElementById('react-root');
if (!reactMount) throw new Error('Missing #react-root');

const root = createRoot(reactMount);

root.render(<App />);

buildWorld();

/* ===== Animation Loop ===== */

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.max(0, Math.min(timer.getDelta(), 0.1)); // no negative or massive dt
  const time = timer.getElapsed();

  updatePlayer();
  updateSun();
  updateAnimals(dt, time);
  updateWater(time);
  updateBalloon(time);
  animatePhotograph(time);
  renderPostProcessing();
});
