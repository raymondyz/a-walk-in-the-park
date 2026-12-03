import { camera, renderer } from './core';
import { renderPostProcessing } from './PostProcessing';
import { checkObjectsInView, objectsTakenPictureOf } from './detection';
import { createPhotograph } from './objects';
import { completeTask, tasksList } from './tasks';
import { setShouldMove } from './photograph';

const startTime = new Date().getTime();

export const photoGallery: any[] = [];

let canTakePhoto = true;

export function setCanTakePhoto(value: boolean): void {
  canTakePhoto = value;
}

function takeScreenshot() : void {
  // Render the scene to make sure it's up to date
  renderPostProcessing();

  const dataURL = renderer.domElement.toDataURL('image/png');
  const photoTime = new Date().getTime();
  const elapsedTime = (photoTime - startTime) / 1000;

  canTakePhoto = false;
  photoGallery.push([dataURL, elapsedTime, [camera.position.x, camera.position.y, camera.position.z]]);
  void createPhotograph(dataURL)
    .then(() => setShouldMove(true))
    .catch((error: unknown) => {
      console.error('Unable to create photograph', error);
    });

  // const context = document.createElement('canvas').getContext('2d')!;
  // context.canvas.width = renderer.domElement.width;
  // context.canvas.height = renderer.domElement.height;
  // context.drawImage(renderer.domElement, 0, 0);

  // const imageData = context.getImageData(0, 0, renderer.domElement.width, renderer.domElement.height);
  // return imageData;
}

export function handleCameraAction(onTaskCompleted: (description: string) => void)
{
  if (!canTakePhoto) {
    console.log("Cannot take photo yet. Please wait for the animation to finish.");
    return;
  }
  // let img : ImageData = takeScreenshot();
  takeScreenshot();
  objectsTakenPictureOf.length = 0;
  checkObjectsInView(); //REMOVE THIS ONCE I ASSIGN COLOR DICT VALUES - THESE TWO DO THE SAME TASK TWICE
  console.log("Detected this shot:", [...new Set(objectsTakenPictureOf)]);
  // scanScreen(img);

  // Handle task completion
  const satisfiedTasks = tasksList.filter((task) =>
    objectsTakenPictureOf.some(([tag]) => tag === task.objectNeeded)
  );

  let closestDistance = Infinity;
  let closestTaskIndex = -1;

  // Find first task not completed
  for (let i = 0; i < objectsTakenPictureOf.length; ++i) {
    const [tag, distance] = objectsTakenPictureOf[i]
    const taskIndex = satisfiedTasks.findIndex((task) =>
      !task.completed && task.objectNeeded === tag
    );

    if (taskIndex !== -1 && distance < closestDistance) {
      closestDistance = distance;
      closestTaskIndex = taskIndex;
    }
  }

  if (closestTaskIndex !== -1) {
    const task = satisfiedTasks[closestTaskIndex];
    const description = task.description;

    completeTask(task);
    onTaskCompleted(description);
  }
}
