import { useState } from "react";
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

type TaskCardProps = {
    task: Task;
    index: number;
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
            <h1 className="text-2xl mb-2">Tasks:</h1>
            <div className="flex flex-col gap-4">
                {tasksList.map((task, index) => (
                    <TaskCard task={task} index={index} />
                ))}
            </div>
        </div>
    );
}

function TaskCard({ task, index }: TaskCardProps) {
    return (
        <div className={task.completed ? "bg-green-400/30 p-4 rounded-md" : "bg-gray-300/30 p-4 rounded-md"} key={index}>
            <p className={task.completed ? "line-through text-gray-600" : ""}>{task.description}</p>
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