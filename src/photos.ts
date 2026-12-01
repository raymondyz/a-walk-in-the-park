import { renderer, scene, camera } from './core';
import { checkObjectsInView } from './detection';

const startTime = new Date().getTime();

export const photoGallery: any[] = [];

function takeScreenshot() : void {
  // Render the scene to make sure it's up to date
  renderer.render(scene, camera);

  const dataURL = renderer.domElement.toDataURL('image/png');
  const photoTime = new Date().getTime();
  const elapsedTime = (photoTime - startTime) / 1000;

  photoGallery.push([dataURL, elapsedTime, [camera.position.x, camera.position.y, camera.position.z]]);

  // const context = document.createElement('canvas').getContext('2d')!;
  // context.canvas.width = renderer.domElement.width;
  // context.canvas.height = renderer.domElement.height;
  // context.drawImage(renderer.domElement, 0, 0);

  // const imageData = context.getImageData(0, 0, renderer.domElement.width, renderer.domElement.height);
  // return imageData;
}

export function handleCameraAction()
{
  // let img : ImageData = takeScreenshot();
  takeScreenshot();
  checkObjectsInView(); //REMOVE THIS ONCE I ASSIGN COLOR DICT VALUES - THESE TWO DO THE SAME TASK TWICE
  // scanScreen(img);
}
