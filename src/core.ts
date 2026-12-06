import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const threeMount = document.getElementById('three-root');
if (!threeMount) throw new Error('Missing #three-root');

threeMount.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
export const loader = new GLTFLoader();
export const photographLayer = 1;
scene.background = new THREE.Color(0x87ceeb);

// camera controls and values
export const defaultFOV = 70;
export const maxZoomOutFOV = 100;
export const zoomedFOV = 5;
export const cameraHeight = 1.6
export const zoomFOVDelta = 2.5;

export const camera = new THREE.PerspectiveCamera(defaultFOV, window.innerWidth / window.innerHeight, 0.1, 1000);
// put the camera at the spawn point, also used by Play again
export function resetCamera(): void {
  camera.position.set(0, cameraHeight, 5);
  camera.lookAt(26.5, cameraHeight, 20); // face the pond, across the middle of the park
  camera.fov = defaultFOV;
  camera.updateProjectionMatrix();
}
resetCamera();
scene.add(camera);

const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1.5);
hemisphereLight.layers.enable(photographLayer);
scene.add(hemisphereLight);

export const sunlight = new THREE.DirectionalLight(0xffffff, 1.5);
sunlight.layers.enable(photographLayer);
sunlight.castShadow = true;
sunlight.shadow.normalBias = 0.03;
sunlight.shadow.bias = -0.001;
sunlight.shadow.mapSize.set(4096, 4096);
sunlight.shadow.camera.left = -35;
sunlight.shadow.camera.right = 35;
sunlight.shadow.camera.top = 35;
sunlight.shadow.camera.bottom = -35;
sunlight.shadow.camera.near = 0.1;
sunlight.shadow.camera.far = 100;
scene.add(sunlight, sunlight.target);

// sun direction stays fixed, the 70 m shadow area moves with the player
const sunOffset = new THREE.Vector3(-45, 40, 0); // same angle as before
const sunDir = sunOffset.clone().normalize();
const sunRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), sunDir).normalize();
const sunUp = new THREE.Vector3().crossVectors(sunDir, sunRight);
const shadowTexel = (sunlight.shadow.camera.right - sunlight.shadow.camera.left) / sunlight.shadow.mapSize.x;
const sunFocus = new THREE.Vector3();

export function updateSun(): void {
  sunFocus.set(camera.position.x, 0, camera.position.z);
  // snap to whole shadow-map pixels so shadow edges don't shimmer while walking
  const right = Math.round(sunFocus.dot(sunRight) / shadowTexel) * shadowTexel;
  const up = Math.round(sunFocus.dot(sunUp) / shadowTexel) * shadowTexel;
  sunlight.target.position.set(0, 0, 0)
    .addScaledVector(sunRight, right)
    .addScaledVector(sunUp, up)
    .addScaledVector(sunDir, sunFocus.dot(sunDir));
  sunlight.position.copy(sunlight.target.position).add(sunOffset);
}

updateSun();

export const timer = new THREE.Timer();
timer.connect(document); // avoids large delta when switching back to tab

// audio
export const audioListener = new THREE.AudioListener();
camera.add(audioListener);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
