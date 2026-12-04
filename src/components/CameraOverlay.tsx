type CameraOverlayProps = {
  UIPanelOpen: boolean;
};

export default function CameraOverlay({ UIPanelOpen }: CameraOverlayProps) {

  return (
    !UIPanelOpen && <div className="absolute inset-0 p-24">
      <div className="size-full border-2 flex justify-center items-center border-black">
        <div className="rounded-full border-2 border-black size-8"></div>
      </div>
    </div>
  )
}