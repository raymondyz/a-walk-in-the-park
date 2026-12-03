import * as THREE from 'three';
import { camera, scene } from './core';

// detect what's in the camera's view
const frustum = new THREE.Frustum();
frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));

export type ObjectTag = 'tree' | 'bench' | 'duck' | 'rabbit' | 'pond' | 'bird';

export const sceneDict = new Map<THREE.Object3D, ObjectTag>();

export const objectsTakenPictureOf: [ObjectTag, number][] = [];

// attempt one: frustum based detection.

const numRaycastSamples = 5; //number of rays to shoot at each object
const randomOffsetVal : number = 0.1; //random offset for raycast samples
export function checkObjectsInView()
{ //NOTE - FRUSTUM BASED METHOD - doesn't take z value into account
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
        let intersection = ray.intersectObjects(scene.children, true)[0];
        const pondIntersection = tag === 'pond'
          ? ray.intersectObject(object, true)[0]
          : undefined;

        if (tag === 'pond') {
          console.log({
            nearestHit: intersection?.object.name,
            nearestDistance: intersection?.distance,
            pondDistance: pondIntersection?.distance
          });
        }

        let hitObject: THREE.Object3D | null = intersection?.object ?? null;
        while(hitObject && hitObject !== object) {
          hitObject = hitObject.parent;
        }

        if(hitObject === object && intersection)
        {
          objectsTakenPictureOf.push([tag, intersection.distance]);
          console.log(`You took a picture of a ${tag}, ${intersection.distance} units away!`);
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
