import { type Task } from "../tasks";

type UIPanelProps = {
    isOpen: boolean;
    photosList: any[];
    tasksList: Task[];
}

type PhotosPanelProps = {
    photosList: any[];
}

type TasksPanelProps = {
    tasksList: Task[];
}

function PhotosPanel({ photosList }: PhotosPanelProps) {
    return (
        <div className="auto-rows-[32vh] flex-3 grid grid-cols-3 gap-4 h-full overflow-y-auto">
            {photosList.map((photo, index) => (
                <div className="bg-blue-400 h-[32vh] overflow-hidden relative rounded-md" key={index}>
                    <img className="block h-full w-full object-cover" src={photo[0]}></img>
                    <p className="absolute bottom-2 left-2 text-white z-20">{String(Math.floor(photo[1] / 60)).padStart(2, "0")}:{String(Math.floor(photo[1] % 60)).padStart(2, "0")}</p>
                    <p className="absolute bottom-2 right-2 text-white z-20">Pos: ({photo[2][0].toFixed(2)}, {photo[2][1].toFixed(2)}, {photo[2][2].toFixed(2)})</p>
                </div>
            ))}
        </div>
    );
}

function TasksPanel({ tasksList }: TasksPanelProps) {
    return (
        <div className="flex-1 bg-taupe-400/70 p-4 rounded-lg">
            <h1 className="text-2xl text-white">Tasks:</h1>
            <div>
                {tasksList.map((task, index) => (
                    <div key={index}>
                        <p>{task.description}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function UIPanel({ isOpen, photosList, tasksList }: UIPanelProps) {
    if (!isOpen) return null;

    return (
        <div className="absolute inset-0 pointer-events-auto bg-black/30">
            <div id="ui-panel" className="absolute flex gap-6 rounded-2xl bg-yellow-500/70 p-4 inset-4 overflow-hidden">
                <PhotosPanel photosList={photosList} />
                <TasksPanel tasksList={tasksList} />
            </div>
        </div>
    );
}