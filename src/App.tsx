import { useEffect, useState, useRef } from 'react';
import UIPanel from './components/UIPanel';
import CameraFlash from './components/CameraFlash';
import CameraOverlay from './components/CameraOverlay';
import { photoGallery } from './photos';
import { populateTasks, tasksList } from './tasks';
import { handleCameraShoot, unlockControls, lockControls } from './player';
import { shouldMove } from './photograph';

export default function App() {
  const [UIShown, setUIShown] = useState(false);
  const UIShownRef = useRef(UIShown);
  const [flashCount, setFlashCount] = useState(0);

  // Keep UIShownRef in sync with UIShown
  useEffect(() => {
    UIShownRef.current = UIShown;
  }, [UIShown])

  useEffect(() => {
    function handlePanelKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'p') return;
      const opening = !UIShownRef.current;
      setUIShown(opening);
      if (opening) unlockControls();
      else lockControls();
    }


    function handleShootClick() {
      if (UIShownRef.current) return;
      if (handleCameraShoot() && !shouldMove) setFlashCount((prev) => prev + 1);
    }

    window.addEventListener('keydown', handlePanelKey);
    window.addEventListener('click', handleShootClick);
    return () => {
      window.removeEventListener('keydown', handlePanelKey);
      window.removeEventListener('click', handleShootClick);
    };
  }, []);

  useEffect(() => {
    populateTasks();
  }, []);

  return (
    <>
      <CameraOverlay />
      <CameraFlash trigger={flashCount} />
      <UIPanel isOpen={UIShown} photosList={photoGallery} tasksList={tasksList} />
    </>
  )
}
