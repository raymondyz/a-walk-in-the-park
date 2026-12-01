import './style.css';
import { createRoot } from 'react-dom/client';
import { renderer, scene, camera } from './core';
import { buildWorld } from './world';
import { updatePlayer } from './player';
import { updateWater } from './water';
import App from './App';

const app = document.getElementById('react-root');
if (!app) throw new Error('Missing app');

const reactMount = document.getElementById('react-root');
if (!reactMount) throw new Error('Missing #react-root');

const root = createRoot(reactMount);

root.render(<App />);

buildWorld();

/* ===== Animation Loop ===== */

renderer.setAnimationLoop(() => {
  updatePlayer();
  updateWater();
  renderer.render(scene, camera);
});
