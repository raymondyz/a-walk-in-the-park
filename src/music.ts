import * as THREE from 'three';
import { audioListener } from './core';

export const music = new THREE.Audio(audioListener);

new THREE.AudioLoader().load(
    '/audio/bg_music.wav',
    (buffer) => {
        music.setBuffer(buffer);
        music.setLoop(true);
        music.setVolume(0.5);
    },
    undefined,
    (error) => console.error('Unable to load bg_music.wav', error),
);