import { camera, renderer } from './core';
import { renderPostProcessing } from './PostProcessing';
import { checkObjectsInView, objectsTakenPictureOf, type ObjectTag } from './detection';
import { createPhotograph } from './objects';
import { completeTask, getActivePhase, tasksList, type Task } from './tasks';
import { setShouldMove } from './photograph';

let startTime = new Date().getTime();

export const photoGallery: any[] = [];

export function resetPhotos(): void {
  photoGallery.length = 0;
  startTime = new Date().getTime();
}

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
  const detectedCounts = new Map<ObjectTag, number>();
  for (const [tag] of objectsTakenPictureOf) {
    detectedCounts.set(tag, (detectedCounts.get(tag) ?? 0) + 1);
  }

  const activePhase = getActivePhase();

  const satisfiedTasks = tasksList.filter((task) => {
    if (task.completed || task.phase !== activePhase) return false;

    const remainingCounts = new Map(detectedCounts);
    for (const requiredTag of task.objectNeeded) {
      const count = remainingCounts.get(requiredTag) ?? 0;
      if (count === 0) return false;
      remainingCounts.set(requiredTag, count - 1);
    }
    return true;
  });

  let closestTask: Task | undefined;
  let closestDistance = Infinity;

  // Find first task not completed
  for (const task of satisfiedTasks) {
    const requiredTags = new Set(task.objectNeeded);

    for (const [tag, distance] of objectsTakenPictureOf) {
      if (requiredTags.has(tag) && distance < closestDistance) {
        closestDistance = distance;
        closestTask = task;
      }
    }
  }

  if (closestTask) {
    const description = closestTask.description;
    completeTask(closestTask);
    onTaskCompleted(description);
  }
}
