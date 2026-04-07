import { PLAYER_RADIUS, PLAYER_SPEED, WORLD_HEIGHT, WORLD_WIDTH } from "../../utils/constants.js";
import { findZoneByPosition, isWalkablePosition } from "./worldZones.js";

export function createSpawnPosition() {
  return {
    x: 690,
    y: 500
  };
}

export function clampPosition(position) {
  return {
    x: Math.max(PLAYER_RADIUS, Math.min(WORLD_WIDTH - PLAYER_RADIUS, position.x)),
    y: Math.max(PLAYER_RADIUS, Math.min(WORLD_HEIGHT - PLAYER_RADIUS, position.y))
  };
}

export function movePosition(position, pressedKeys) {
  let deltaX = 0;
  let deltaY = 0;

  if (pressedKeys.has("arrowup") || pressedKeys.has("w")) {
    deltaY -= PLAYER_SPEED;
  }

  if (pressedKeys.has("arrowdown") || pressedKeys.has("s")) {
    deltaY += PLAYER_SPEED;
  }

  if (pressedKeys.has("arrowleft") || pressedKeys.has("a")) {
    deltaX -= PLAYER_SPEED;
  }

  if (pressedKeys.has("arrowright") || pressedKeys.has("d")) {
    deltaX += PLAYER_SPEED;
  }

  if (!deltaX && !deltaY) {
    return position;
  }

  const nextPosition = {
    ...position,
    x: position.x + deltaX,
    y: position.y + deltaY
  };

  return isWalkablePosition(nextPosition) ? nextPosition : position;
}

export function getCurrentZone(position) {
  return findZoneByPosition(position);
}
