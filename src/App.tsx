import { useEffect, useState, useRef } from 'react';
import UIPanel from './components/UIPanel';
import CameraFlash from './components/CameraFlash';
import CameraOverlay from './components/CameraOverlay';
import StartScreen from './components/StartScreen';
import { photoGallery } from './photos';
import { populateTasks, tasksList } from './tasks';
import { handleCameraShoot, unlockControls, lockControls, enterGame } from './player';
import { shouldMove } from './photograph';

export default function App() {
  const [isStart, setIsStart] = useState(true);
  const [UIShown, setUIShown] = useState(false);
  const UIShownRef = useRef(UIShown);
  const [flashCount, setFlashCount] = useState(0);
  const [taskToast, setTaskToast] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<number | null>(null);

  function notifyTaskCompleted(description: string) {
    setTaskToast(description);
    setToastVisible(true);

    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
    }

    toastTimer.current = window.setTimeout(() => {
      setToastVisible(false);
      toastTimer.current = null;
    }, 3000);
  }

  // Keep UIShownRef in sync with UIShown
  useEffect(() => {
    UIShownRef.current = UIShown;
  }, [UIShown])

  useEffect(() => {
    if (isStart) return; // no panel toggle or camera until the game has started

    function handlePanelKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'p') return;
      const opening = !UIShownRef.current;
      setUIShown(opening);
      if (opening) unlockControls();
      else lockControls();
    }


    function handleShootClick(event: MouseEvent) {
      if (event.button !== 0) return;
      if (UIShownRef.current) return;
      if (handleCameraShoot(notifyTaskCompleted) && !shouldMove) setFlashCount((prev) => prev + 1);
    }

    window.addEventListener('keydown', handlePanelKey);
    window.addEventListener('click', handleShootClick);
    return () => {
      window.removeEventListener('keydown', handlePanelKey);
      window.removeEventListener('click', handleShootClick);
    };
  }, [isStart]);

  useEffect(() => {
    populateTasks();
  }, []);

  function handleStart() {
    setIsStart(false);
    enterGame(); // the Start click counts as the user action that pointer lock and audio require
  }

  if (isStart) {
    return (
      <StartScreen handleStart={handleStart} />
    )
  }
  return (
    <>
      <CameraOverlay UIPanelOpen={UIShown} />
      <CameraFlash trigger={flashCount} />
      <div className={`bg-green-400 border-green-900 border-4 fixed p-4 pointer-events-none right-8 top-8 rounded-lg transition-all duration-300
        ${toastVisible ? 'opacity-100' : 'opacity-0'}`}
      >
        {taskToast && `"${taskToast}" completed!`}
      </div>
      <UIPanel isOpen={UIShown} photosList={photoGallery} tasksList={tasksList} />
    </>
  )
}
