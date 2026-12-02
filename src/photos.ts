import { renderer, scene, camera } from './core';
import { checkObjectsInView, objectsTakenPictureOf } from './detection';
import { completeTask, tasksList } from './tasks';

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
  objectsTakenPictureOf.length = 0;
  checkObjectsInView(); //REMOVE THIS ONCE I ASSIGN COLOR DICT VALUES - THESE TWO DO THE SAME TASK TWICE
  console.log("Detected this shot:", [...new Set(objectsTakenPictureOf)]);
  // scanScreen(img);

  // Handle task completion
  for (let i = 0; i < objectsTakenPictureOf.length; ++i) {
    const satisfiedTasks = tasksList.filter((task) =>
      objectsTakenPictureOf.includes(task.objectNeeded)
    );

    // Find first task not completed
    for (let j = 0; j < satisfiedTasks.length; ++j) {
      if (!satisfiedTasks[j].completed) {
        completeTask(satisfiedTasks[j]);
        return;
      }
    }
  }
}
