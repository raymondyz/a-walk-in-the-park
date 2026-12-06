import type { ObjectTag } from "./detection";

export type Task = {
    description: string,
    objectNeeded: ObjectTag[],
    completed: boolean,
    phase: 1 | 2 | 3
}

export const tasksList: Task[] = [];

function addTask(task: Task) {
    tasksList.push(task);
}

export function populateTasks() {
    addTask({
        description: 'Photograph a tree',
        objectNeeded: ['tree'],
        completed: false,
        phase: 1,
    });
    addTask({
        description: 'Photograph a duck',
        objectNeeded: ['duck'], 
        completed: false,
        phase: 1,
    });
    addTask({
        description: 'Photograph a rabbit',
        objectNeeded: ['rabbit'], 
        completed: false,
        phase: 1,
    });
    addTask({
        description: 'Photograph a pond',
        objectNeeded: ['pond'],
        completed: false,
        phase: 1,
    });
    addTask({
        description: 'Photograph a bench',
        objectNeeded: ['bench'], 
        completed: false,
        phase: 1,
    });
    addTask({
        description: 'Photograph a duck near a pond',
        objectNeeded: ['duck', 'pond'],
        completed: false,
        phase: 2,
    });
    addTask({
        description: 'Photograph a duck and a rabbit',
        objectNeeded: ['duck', 'rabbit'],
        completed: false,
        phase: 2,
    });
    addTask({
        description: 'Photograph a human near a bench',
        objectNeeded: ['human', 'bench'],
        completed: false,
        phase: 2,
    })
    addTask({
        description: 'Photograph the hot air balloon with 3+ birds',
        objectNeeded: ['balloon', 'bird', 'bird', 'bird'],
        completed: false,
        phase: 3,
    });
    addTask({
        description: 'Photograph a bird with a rabbit',
        objectNeeded: ['bird', 'rabbit'],
        completed: false,
        phase: 3,
    })
}

export function resetTasks() {
    tasksList.length = 0;
    populateTasks();
}

export function getActivePhase(tasks: Task[] = tasksList): Task["phase"] | null {
    const phases: Task["phase"][] = [1, 2, 3];

    return phases.find((phase) =>
        tasks.some((task) => task.phase === phase && !task.completed)
    ) ?? null;
}

export function completeTask(task: Task) {
    task.description = task.description + ' (done)';
    task.completed = true;
}