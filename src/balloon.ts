import type { Group } from 'three';

let balloonObject: Group | null = null;
let balloonBaseY = 0;

export function initBalloon(balloon: Group, baseY: number): void {
  balloonObject = balloon;
  balloonBaseY = baseY;
}

export function updateBalloon(time: number): void {
  if (!balloonObject) return;

  const amplitude = 2;
  const speed = 0.75;
  balloonObject.position.y = balloonBaseY + Math.sin(time * speed) * amplitude;
}