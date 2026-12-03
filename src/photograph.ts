import * as THREE from 'three';
import { timer } from './core';
import {setCanTakePhoto} from './photos';

let photoObject: THREE.Object3D | null = null;
export let shouldMove = true;
const yValToStop = 9;
let photoAnimationStart = 0;
const photoAnimationEnabled = true; // Set true to re-enable the tan-based movement while testing.

export function setShouldMove(value: boolean): void {
    shouldMove = value;
}

export function registerPhotograph(object: THREE.Object3D): void {
    photoObject?.parent?.remove(photoObject);
    photoObject = object;
    photoAnimationStart = timer.getElapsed();
}


export function updatePhotographImage(imageURL: string): void {
    const mesh = photoObject?.getObjectByName('picture');
    if (!(mesh instanceof THREE.Mesh)) {
        throw new Error('The active photograph is missing its picture mesh');
    }
    const textureLoader = new THREE.TextureLoader();
    const texture = textureLoader.load(imageURL);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    texture.needsUpdate = true;
    mesh.material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide
    });
}

export function animatePhotograph(time: number): void {
    if (!photoAnimationEnabled || !shouldMove || !photoObject) return;

    photoObject.position.y = Math.tan( 1.3 * (time - photoAnimationStart) + 5) + .5;
    if (photoObject.position.y > yValToStop)
    {
        shouldMove = false;
        setCanTakePhoto(true);
    }
}