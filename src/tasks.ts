import type { ObjectTag } from "./detection";

export type Task = {
    description: string,
    objectNeeded: ObjectTag[],
    completed: boolean
}

export const tasksList: Task[] = [];

function addTask(task: Task) {
    tasksList.push(task);
}

export function populateTasks() {
    addTask({
        description: 'Photograph a tree',
        objectNeeded: ['tree'],
        completed: false
    });
    addTask({
        description: 'Photograph a duck',
        objectNeeded: ['duck'], 
        completed: false
    });
    addTask({
        description: 'Photograph a rabbit',
        objectNeeded: ['rabbit'], 
        completed: false
    });
    addTask({
        description: 'Photograph a pond',
        objectNeeded: ['pond'],
        completed: false
    });
    addTask({
        description: 'Photograph a bench',
        objectNeeded: ['bench'], 
        completed: false
    });
    addTask({
        description: 'Photograph a duck and a rabbit',
        objectNeeded: ['duck', 'rabbit'],
        completed: false
    });
    addTask({
        description: 'Photograph the hot air balloon with 3+ birds',
        objectNeeded: ['balloon', 'bird', 'bird', 'bird'],
        completed: false
    });
}

export function completeTask(task: Task) {
    task.description = task.description + ' (done)';
    task.completed = true;
}