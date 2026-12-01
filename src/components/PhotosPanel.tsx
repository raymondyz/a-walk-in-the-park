type PhotosPanelProps = {
    isOpen: boolean;
    photosList: any[];
}

export default function PhotosPanel({ isOpen, photosList }: PhotosPanelProps) {
    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 pointer-events-auto bg-black/30">
            <div id="photos" className="absolute rounded-2xl bg-yellow-500/70 p-4 inset-4 overflow-hidden">
                <div className="auto-rows-[32vh] grid grid-cols-3 gap-4 h-full overflow-y-auto">
                    {photosList.map((photo, index) => (
                        <div className="bg-blue-400 h-[32vh] overflow-hidden relative rounded-md" key={index}>
                            <img className="block h-full w-full object-cover" src={photo[0]}></img>
                            <p className="absolute bottom-2 left-2 text-white z-20">{String(Math.floor(photo[1] / 60)).padStart(2, "0")}:{String(Math.floor(photo[1] % 60)).padStart(2, "0")}</p>
                            <p className="absolute bottom-2 right-2 text-white z-20">Pos: ({photo[2][0].toFixed(2)}, {photo[2][1].toFixed(2)}, {photo[2][2].toFixed(2)})</p>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}