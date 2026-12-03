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

export function setPhotographTexture(mesh: THREE.Mesh, texture: THREE.Texture): void {
    const image = texture.image as { width: number; height: number };
    const bounds = mesh.geometry.boundingBox ?? (mesh.geometry.computeBoundingBox(), mesh.geometry.boundingBox);
    if (!bounds || image.width === 0 || image.height === 0) {
        throw new Error('Unable to determine the photograph face or image dimensions');
    }

    const faceSize = bounds.getSize(new THREE.Vector3());
    const faceAspect = faceSize.x / faceSize.y;
    const imageAspect = image.width / image.height;
    const scaleX = imageAspect < faceAspect ? imageAspect / faceAspect : 1;
    const scaleY = imageAspect > faceAspect ? faceAspect / imageAspect : 1;
    const center = bounds.getCenter(new THREE.Vector3());

    mesh.scale.set(scaleX, scaleY, 1);
    mesh.position.x = center.x * (1 - scaleX);
    mesh.position.y = center.y * (1 - scaleY);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    texture.needsUpdate = true;
    mesh.material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide,
        transparent: true
    });
}

export async function updatePhotographImage(imageURL: string): Promise<void> {
    const mesh = photoObject?.getObjectByName('picture');
    if (!(mesh instanceof THREE.Mesh)) {
        throw new Error('The active photograph is missing its picture mesh');
    }
    const textureLoader = new THREE.TextureLoader();
    const texture = await textureLoader.loadAsync(imageURL);
    setPhotographTexture(mesh, texture);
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