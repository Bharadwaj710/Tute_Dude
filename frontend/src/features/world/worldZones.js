import { PLAYER_RADIUS } from "../../utils/constants.js";

export const WALKABLE_ZONES = [
  { id: "dropship-office", label: "Dropship", x: 250, y: 210, width: 470, height: 290 },
  { id: "dropship-main", label: "Dropship", x: 430, y: 180, width: 500, height: 320 },
  { id: "dropship-corridor", label: "Dropship", x: 430, y: 410, width: 760, height: 220 },
  { id: "dropship-lounge", label: "Dropship", x: 250, y: 560, width: 980, height: 300 },
  { id: "bridge", label: "Bridge", x: 720, y: 530, width: 980, height: 190 },
  { id: "skeld", label: "Skeld", x: 1510, y: 190, width: 2130, height: 1340 },
];

export function isPointInsideZone(x, y, zone, radius = PLAYER_RADIUS) {
  return (
    x >= zone.x + radius &&
    x <= zone.x + zone.width - radius &&
    y >= zone.y + radius &&
    y <= zone.y + zone.height - radius
  );
}

export function isWalkablePosition(position) {
  return WALKABLE_ZONES.some((zone) =>
    isPointInsideZone(position.x, position.y, zone)
  );
}

export function findZoneByPosition(position) {
  return (
    WALKABLE_ZONES.find((zone) =>
      isPointInsideZone(position.x, position.y, zone)
    ) ?? null
  );
}
