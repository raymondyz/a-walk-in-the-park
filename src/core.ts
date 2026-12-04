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
camera.position.set(0, cameraHeight, 5);
camera.lookAt(26.5, cameraHeight, 20); // face the pond, across the middle of the park
scene.add(camera);

const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x444444, 1.5);
hemisphereLight.layers.enable(photographLayer);
scene.add(hemisphereLight);

export const sunlight = new THREE.DirectionalLight(0xffffff, 1.5);
sunlight.layers.enable(photographLayer);
sunlight.position.set(-25, 40, 20);
sunlight.target.position.set(20, 0, 20);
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
