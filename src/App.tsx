import { useEffect, useState, useRef } from 'react';
import PhotosPanel from '../components/PhotosPanel';
import CameraFlash from '../components/CameraFlash';
import CameraOverlay from '../components/CameraOverlay';
import { photoGallery } from './photos';
import { handleCameraShoot } from './player';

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
      if (event.key.toLowerCase() === 'p') {
        setPhotosShown((shown) => !shown);
      }
    }

    window.addEventListener('keydown', handlePanelKey);
    window.addEventListener('click', (event) => {
      if (event.button !== 0 || photosShownRef.current) return;
      handleCameraShoot(event);
      setFlashCount((prev) => prev + 1);
    });
    return () => window.removeEventListener('keydown', handlePanelKey);
  }, []);

  return (
    <>
      <CameraOverlay />
      <CameraFlash trigger={flashCount} />
      <PhotosPanel isOpen={photosShown} photosList={photoGallery}/>
    </>
  )
}
