import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { renderer, camera, defaultFOV, zoomedFOV, cameraHeight } from './core';
import { terrainHeight } from './terrain';
import { pondColliders, resolveCollisions } from './collision';
import { handleCameraAction } from './photos';
import { music } from './music';

const movementVelocity = new THREE.Vector3();
const moveSpeed = 0.07;

export function updatePlayer(): void {
  if (controls.isLocked) {
    controls.moveRight(movementVelocity.x);
    controls.moveForward(movementVelocity.z);
  }
  resolveCollisions(camera.position);
  resolveCollisions(camera.position, undefined, pondColliders);
  camera.position.y = terrainHeight(camera.position.x, camera.position.z) + cameraHeight;
}

const controls = new PointerLockControls(camera, renderer.domElement);
renderer.domElement.addEventListener('click', () => {
  if (!controls.isLocked) controls.lock();
  if (music.buffer && !music.isPlaying) music.play();
});

export function lockControls(): void {
  controls.lock();
}

export function unlockControls(): void {
  controls.unlock();
}

function handleInput(event: KeyboardEvent) {
  if (event.key === 'w') {
    movementVelocity.z = moveSpeed;
  }
  if (event.key === 's') {
    movementVelocity.z = -moveSpeed;
  }
  if (event.key === 'a') {
    movementVelocity.x = -moveSpeed;
  }
  if (event.key === 'd') {
    movementVelocity.x = moveSpeed;
  }
}

window.addEventListener('keydown', handleInput);

window.addEventListener('keyup', (event) => {
  if (event.key === 'w' || event.key === 's') {
    movementVelocity.z = 0;
  }
  if (event.key === 'a' || event.key === 'd') {
    movementVelocity.x = 0;
  }
});

export function handleCameraShoot(onTaskCompleted: (desription: string) => void): boolean {
  if (!controls.isLocked) return false;
  handleCameraAction(onTaskCompleted);
  return true;
}


function handleCameraZoom(event: MouseEvent) {
  if (event.button === 2) {
    camera.fov = zoomedFOV;
    camera.updateProjectionMatrix();
  }
}

function handleCameraUnzoom(event: MouseEvent) {
  if (event.button === 2) {
    camera.fov = defaultFOV;
    camera.updateProjectionMatrix();
  }
}

window.addEventListener('mousedown', handleCameraZoom);
window.addEventListener('mouseup', handleCameraUnzoom);
window.addEventListener('mouseleave', () => {
  camera.fov = defaultFOV;
  camera.updateProjectionMatrix();
});
window.addEventListener('contextmenu', (event) => {
  event.preventDefault();
});
