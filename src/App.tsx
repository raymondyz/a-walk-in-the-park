import { useEffect, useState, useRef } from 'react';
import PhotosPanel from './components/PhotosPanel';
import CameraFlash from './components/CameraFlash';
import CameraOverlay from './components/CameraOverlay';
import { photoGallery } from './photos';
import { handleCameraShoot, unlockControls, lockControls } from './player';

export default function App() {
  const [photosShown, setPhotosShown] = useState(false);
  const photosShownRef = useRef(photosShown);
  const [flashCount, setFlashCount] = useState(0);

  // Keep photosShownRef in sync with photosShown
  useEffect(() => {
    photosShownRef.current = photosShown;
  }, [photosShown])

  useEffect(() => {
    function handlePanelKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'p') return;
      const opening = !photosShownRef.current;
      setPhotosShown(opening);
      if (opening) unlockControls();
      else lockControls();
    }


    function handleShootClick() {
      if (photosShownRef.current) return;
      if (handleCameraShoot()) setFlashCount((prev) => prev + 1);
    }

    window.addEventListener('keydown', handlePanelKey);
    window.addEventListener('click', handleShootClick);
    return () => {
      window.removeEventListener('keydown', handlePanelKey);
      window.removeEventListener('click', handleShootClick);
    };
  }, []);

  return (
    <>
      <CameraOverlay />
      <CameraFlash trigger={flashCount} />
      <PhotosPanel isOpen={photosShown} photosList={photoGallery}/>
    </>
  )
}
