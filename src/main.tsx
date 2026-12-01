import './style.css';
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createRoot } from 'react-dom/client';
import { useEffect, useState, useRef } from 'react';
import PhotosPanel from '../components/PhotosPanel';
import CameraFlash from '../components/CameraFlash';
import CameraOverlay from '../components/CameraOverlay';

//model imports
import treeModelUrl from '../3d_models_glb_files/pine_tree.glb?url';
import benchModelUrl from '../3d_models_glb_files/bench.glb?url';
import duckModelUrl from '../3d_models_glb_files/duck.glb?url';
import pondModelUrl from '../3d_models_glb_files/sub_plane.glb?url';
import waterVertexShader from './water_shader_vertex.glsl?raw';
import waterFragmentShader from './water_shader_fragment.glsl?raw';
import { vec3 } from 'three/tsl';

const startTime = new Date().getTime();

const app = document.getElementById('react-root');
if (!app) throw new Error('Missing app');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const reactMount = document.getElementById('react-root');
if (!reactMount) throw new Error('Missing #react-root');

const root = createRoot(reactMount);

function App() {
	const [photosShown, setPhotosShown] = useState(false);
    const photosShownRef = useRef(photosShown);
    const [flashCount, setFlashCount] = useState(0);

    // Keep photosShownRef in sync with photosShown
    useEffect(() => {
        photosShownRef.current = photosShown;
    }, [photosShown])

	useEffect(() => {
		function handlePanelKey(event: KeyboardEvent) {
			if (event.key.toLowerCase() === 'p') {
				setPhotosShown((shown) => !shown);
			}
		}

		window.addEventListener('keydown', handlePanelKey);
        window.addEventListener('keydown', handleInput);
        window.addEventListener('click', (event) => {
		    if (event.button !== 0 || photosShownRef.current) return;
            handleCameraShoot(event);
            setFlashCount((prev) => prev + 1);
        });
        window.addEventListener('mousedown', handleCameraZoom);
        window.addEventListener('mouseup', handleCameraUnzoom);
        window.addEventListener('mouseleave', () => {
            camera.fov = defaultFOV;
            camera.updateProjectionMatrix();
        });
        window.addEventListener('contextmenu', (event) => {
            event.preventDefault();
        });
		return () => window.removeEventListener('keydown', handlePanelKey);
	}, []);

	return (
    <>
        <CameraOverlay />
        <CameraFlash trigger={flashCount} />
        <PhotosPanel isOpen={photosShown} photosList={photoGallery}/>
    </>
    )
}

root.render(<App />);

const threeMount = document.getElementById('three-root');
if (!threeMount) throw new Error('Missing #three-root');

threeMount.appendChild(renderer.domElement);

// let [photosShown, setPhotosShown] = useState(false);

const scene = new THREE.Scene();
const loader = new GLTFLoader();
scene.background = new THREE.Color(0x87ceeb);
const movementVelocity = new THREE.Vector3();

//camera controls and values
const photoGallery: any[] = [];
const defaultFOV = 70;
const zoomedFOV = 30;
const cameraHeight = 1.6

const camera = new THREE.PerspectiveCamera(defaultFOV, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, cameraHeight, 5);

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.5));

const sunlight = new THREE.DirectionalLight(0xffffff, 1.5);
sunlight.position.set(-25, 40, 20);
sunlight.target.position.set(20, 0, 20);
sunlight.castShadow = true;
sunlight.shadow.normalBias = 0.05;
sunlight.shadow.bias = -0.001;
sunlight.shadow.mapSize.set(4096, 4096);
sunlight.shadow.camera.left = -35;
sunlight.shadow.camera.right = 35;
sunlight.shadow.camera.top = 35;
sunlight.shadow.camera.bottom = -35;
sunlight.shadow.camera.near = 0.1;
sunlight.shadow.camera.far = 100;
sunlight.shadow.normalBias = 0.03;
scene.add(sunlight, sunlight.target);

const clock = new THREE.Clock();

const waterMaterial = new THREE.ShaderMaterial({
    vertexShader: waterVertexShader,
    fragmentShader: waterFragmentShader,
    uniforms: {
        uTime: { value: 0 },
        uCameraPos: { value: camera.position },
        uLightDir: {
            value: new THREE.Vector3().subVectors(sunlight.target.position, sunlight.position).normalize()
        },
        uShallowColor: { value: new THREE.Color(0x85b6ce) },
        uDeepColor: { value: new THREE.Color(0xcde5f9) },
        uAlpha: { value: 0.95 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
});


/* ===== Collision ===== */

type Point = [number, number];

// Signed distance from the player's centre to the shape's edge
// (negative = inside), plus the direction pointing out of the shape
type Hit = { dist: number; nx: number; nz: number };

interface Collider {
  query(x: number, z: number): Hit;
}

const colliders: Collider[] = [];
const playerRadius = 0.4;
const showColliders = true; // set to false once the outlines line up with the models

function drawFootprint(points: Point[]): void {
  if (!showColliders) return;
  const linePoints = points.map(([x, z]) => new THREE.Vector3(x, terrainHeight(x, z) + 0.1, z));
  const outline = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(linePoints),
    new THREE.LineBasicMaterial({ color: 0xff0000, depthTest: false })
  );
  outline.raycast = () => {}; // keep it out of the photo-detection raycasts
  scene.add(outline);
}

function circleCollider(cx: number, cz: number, radius: number): Collider {
  drawFootprint(Array.from({ length: 24 }, (_, i): Point => {
    const angle = (i / 24) * Math.PI * 2;
    return [cx + Math.cos(angle) * radius, cz + Math.sin(angle) * radius];
  }));

  return {
    query(x, z) {
      const dx = x - cx;
      const dz = z - cz;
      const len = Math.hypot(dx, dz);
      if (len === 0) return { dist: -radius, nx: 1, nz: 0 };
      return { dist: len - radius, nx: dx / len, nz: dz / len };
    }
  };
}


function polygonCollider(points: Point[]): Collider {
  drawFootprint(points);

  return {
    query(x, z) {
      let best = Infinity;
      let bx = 0;
      let bz = 0;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, az] = points[j];
        const [cx, cz] = points[i];
        // Closest point to (x, z) on the edge a -> c
        const ex = cx - ax;
        const ez = cz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
        const px = ax + ex * t;
        const pz = az + ez * t;
        const d = Math.hypot(x - px, z - pz);
        if (d < best) {
          best = d;
          bx = px;
          bz = pz;
        }
        // Even-odd rule: count edges crossed by a line going right from the point
        if ((az > z) !== (cz > z) && x < ax + ((z - az) * ex) / ez) inside = !inside;
      }
      // Outside: push away from the closest edge point. Inside: push towards it.
      const sign = inside ? -1 : 1;
      const len = best || 1e-6;
      return { dist: sign * best, nx: (sign * (x - bx)) / len, nz: (sign * (z - bz)) / len };
    }
  };
}

function boxCollider(cx: number, cz: number, halfX: number, halfZ: number, rotationY = 0): Collider {
  const cos = Math.cos(rotationY);
  const sin = Math.sin(rotationY);
  const corners: Point[] = [[-halfX, -halfZ], [halfX, -halfZ], [halfX, halfZ], [-halfX, halfZ]];
  return polygonCollider(corners.map(([lx, lz]): Point => [cx + cos * lx + sin * lz, cz - sin * lx + cos * lz]));
}

function resolveCollisions(position: THREE.Vector3): void {
  // A few passes, in case pushing out of one collider pushes you into another
  for (let pass = 0; pass < 3; pass++) {
    for (const collider of colliders) {
      const hit = collider.query(position.x, position.z);
      if (hit.dist >= playerRadius) continue;
      const push = playerRadius - hit.dist;
      position.x += hit.nx * push;
      position.z += hit.nz * push;
    }
  }
}

/*====== Scene Detection */

//detect what's in the camera's view
const frustum = new THREE.Frustum();
frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));

type ObjectTag = 'tree' | 'bench' | 'duck' | 'pond';

let sceneDict = new Map<THREE.Object3D, ObjectTag>();

let objectsTakenPictureOf: ObjectTag[] = [];

//attempt one: frustum based detection. 

const numRaycastSamples = 5; //number of rays to shoot at each object
const randomOffsetVal : number = 0.1; //random offset for raycast samples
function checkObjectsInView() 
{ //NOTE - FRUSTUM BASED METHOD - doesn't take z value into account, so not using this method anymore
    frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for(const [object, tag] of sceneDict.entries()) 
    { 
        /*loop through, object is 3d obj, tag is string. 
        This only contains objects that are possible to take pictures of, 
         so we can ignore things like lights, unimportant npcs, etc*/
        const boundingBox = new THREE.Box3().setFromObject(object);
        const isInFrame = frustum.intersectsBox(boundingBox);
        if(isInFrame) 
        { //this just means its in the frustum - BUT something else might be in front of it

            for(let i = 0; i < numRaycastSamples; i++) //slight randomness for better sampling - not just shot at center
            { //inspired by lecture 15
                //shoot a ray and get the first object it hits - then check if that's the actual obj
                //determines if line of sight is unimpeded
                const randomOffset = new THREE.Vector3((Math.random() - 0.5) * randomOffsetVal, (Math.random() - 0.5) * randomOffsetVal, (Math.random() - 0.5) * randomOffsetVal);
                const targetPoint = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3()).add(randomOffset);
                let ray = new THREE.Raycaster(camera.position, targetPoint.sub(camera.position).normalize());
                let intersects = ray.intersectObjects(scene.children, true)[0];

                let hitObject: THREE.Object3D | null = intersects?.object ?? null;
                while(hitObject && hitObject !== object) {
                    hitObject = hitObject.parent;
                }

                if(hitObject === object) 
                {
                    objectsTakenPictureOf.push(tag);
                    console.log(`You took a picture of a ${tag}!`);
                    break;
                }
            }

        }
        
    }
}


//attempt two: color based detection. Each object will have atleast one unique color, which is the prominent element.
// We'll do a check to see if that color is there in the camera's view - won't be perfect (ie if the object has multiple colors and the wrong one is visible).

// let sceneColorDict = new Map<number, ObjectTag>();

// function rgbMapToColor(r: number, g: number, b: number): number {
//     return (r << 16) | (g << 8) | b;
// }

// async function scanScreen(ImageData: ImageData)
// { //scan by color
//     let pixels = ImageData.data;
//     for(let i = 0; i < pixels.length; i+=4)
//     {
//         let r = pixels[i];
//         let g = pixels[i+1];
//         let b = pixels[i+2];
//         let colorVal = rgbMapToColor(r, g, b); //there was an issue with just using THREE.color, so swapped to converting color to a number
//         if(sceneColorDict.has(colorVal))
//         {
//             objectsTakenPictureOf.push(sceneColorDict.get(colorVal)!);
//         }
//     }
// }

//screenshot camera detection

function takeScreenshot() : void {
    // Render the scene to make sure it's up to date
    renderer.render(scene, camera);

    const dataURL = renderer.domElement.toDataURL('image/png');
    const photoTime = new Date().getTime();
    const elapsedTime = photoTime - startTime;

    photoGallery.push([dataURL, elapsedTime, [camera.position.x, camera.position.y, camera.position.z]]);

    const context = document.createElement('canvas').getContext('2d')!;
    context.canvas.width = renderer.domElement.width;
    context.canvas.height = renderer.domElement.height;
    context.drawImage(renderer.domElement, 0, 0);

    // const imageData = context.getImageData(0, 0, renderer.domElement.width, renderer.domElement.height);
    // return imageData;

    // Create a download link
    // const link = document.createElement('a');
    // link.download = 'threejs-screenshot.png';
    // link.href = dataURL;
    // link.click();
}

function handleCameraAction()
{
    // let img : ImageData = takeScreenshot();
    takeScreenshot();
    checkObjectsInView(); //REMOVE THIS ONCE I ASSIGN COLOR DICT VALUES - THESE TWO DO THE SAME TASK TWICE
    // scanScreen(img);
}

/* ===== Terrain ===== */

function terrainHeight(x: number, z: number): number {
    return Math.sin(0.2*x) + Math.cos(0.5*z);
}

const groundGeometry = new THREE.PlaneGeometry(100, 100, 256, 256)
groundGeometry.rotateX(-Math.PI / 2)
const ground = new THREE.Mesh(
	groundGeometry,
	new THREE.MeshStandardMaterial({ color: 0x556b2f })
);
ground.receiveShadow = true;
const groundPositions = groundGeometry.attributes.position;
for (let i = 0; i < groundPositions.count; i++) {
    groundPositions.setY(i, terrainHeight(groundPositions.getX(i), groundPositions.getZ(i)));
}
groundGeometry.computeVertexNormals();
scene.add(ground);

//CREATE OBJECTS

function enableModelShadows(object: THREE.Object3D): void {
	object.traverse((child) => {
		if (child instanceof THREE.Mesh) {
			child.castShadow = true;
			child.receiveShadow = true;
		}
	});
}

function createTree(x: number, z: number): void {

	loader.load(treeModelUrl, (gltf) => {
		const tree = gltf.scene;
		tree.position.set(x, terrainHeight(x,z), z);
		enableModelShadows(tree);
		scene.add(tree);
        sceneDict.set(tree, 'tree');
        colliders.push(circleCollider(x, z, 1.0));
	}, undefined, (error) => {
		console.error('Unable to load pine_tree.glb', error);
	});
}

function createBench(x: number, z: number): void {

	loader.load(benchModelUrl, (gltf) => {
		const bench = gltf.scene;
		bench.position.set(x, terrainHeight(x,z)+.6, z);
        bench.rotateY(Math.PI);
		enableModelShadows(bench);
        sceneDict.set(bench, 'bench');
        colliders.push(boxCollider(x, z, 2.86, 1.0, Math.PI));
		scene.add(bench);
	}, undefined, (error) => {
		console.error('Unable to load bench.glb', error);
	});
}

function createDuck(x: number, z: number): void {

	loader.load(duckModelUrl, (gltf) => {
		const duck = gltf.scene;
		duck.position.set(x, terrainHeight(x,z)+.1, z);
        duck.scale.set(0.2, 0.2, 0.2);
		enableModelShadows(duck);
		scene.add(duck);
        sceneDict.set(duck, 'duck');
	}, undefined, (error) => {
		console.error('Unable to load duck.glb', error);
	});
}

function createPond(x: number, z: number): void 
{
    loader.load(pondModelUrl, (gltf) => {
        const pond = gltf.scene;
        pond.position.set(x, terrainHeight(x,z), z);
        pond.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                child.material = waterMaterial;
                child.castShadow = false;
                child.receiveShadow = false;
            }
        });
        sceneDict.set(pond, 'pond');
        scene.add(pond);
    }, undefined, (error) => {
        console.error('Unable to load sub_plane.glb', error);
    });
}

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

const controls = new PointerLockControls(camera, renderer.domElement);
renderer.domElement.addEventListener('click', () => controls.lock());

window.addEventListener('resize', () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ===== Animation Loop ===== */

renderer.setAnimationLoop(() => {
	controls.moveRight(movementVelocity.x);
    controls.moveForward(movementVelocity.z);
    resolveCollisions(camera.position);
    camera.position.y = terrainHeight(camera.position.x, camera.position.z) + cameraHeight;
    waterMaterial.uniforms.uTime.value = clock.getElapsedTime();
    waterMaterial.uniforms.uCameraPos.value.copy(camera.position);
	renderer.render(scene, camera);
});


const moveSpeed = 0.03;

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

window.addEventListener('keyup', (event) => {
    if (event.key === 'w' || event.key === 's') {
        movementVelocity.z = 0;
    }
    if (event.key === 'a' || event.key === 'd') {
        movementVelocity.x = 0;
    }
});

function handleCameraShoot(event: MouseEvent) {
    if (event.button === 0) {
        handleCameraAction();
    }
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