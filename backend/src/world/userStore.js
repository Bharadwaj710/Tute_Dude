import { User } from "../models/User.js";
import { isWalkablePosition } from "./worldZones.js";

const WORLD_WIDTH = 4000;
const WORLD_HEIGHT = 2000;
const PLAYER_RADIUS = 20;
const activeUsers = new Map();

export function clampPosition(position = {}) {
  const fallbackPosition = { x: 690, y: 500 };
  const x = Number.isFinite(position?.x) ? position.x : fallbackPosition.x;
  const y = Number.isFinite(position?.y) ? position.y : fallbackPosition.y;
  const boundedPosition = {
    x: Math.max(PLAYER_RADIUS, Math.min(WORLD_WIDTH - PLAYER_RADIUS, x)),
    y: Math.max(PLAYER_RADIUS, Math.min(WORLD_HEIGHT - PLAYER_RADIUS, y))
  };

  return isWalkablePosition(boundedPosition) ? boundedPosition : fallbackPosition;
}

export function createUser({ socketId, name, spawnPosition }) {
  return {
    userId: socketId,
    socketId,
    name: String(name || "Guest").trim().slice(0, 24) || "Guest",
    x: spawnPosition.x,
    y: spawnPosition.y
  };
}

export function upsertUser(user) {
  activeUsers.set(user.userId, user);
  return user;
}

export function getUser(userId) {
  return activeUsers.get(userId) ?? null;
}

export function getAllUsers() {
  return Array.from(activeUsers.values());
}

export function updateUserPosition(userId, position) {
  const existingUser = activeUsers.get(userId);

  if (!existingUser) {
    return null;
  }

  const nextUser = {
    ...existingUser,
    ...clampPosition(position)
  };

  activeUsers.set(userId, nextUser);
  return nextUser;
}

export function removeUser(userId) {
  const existingUser = activeUsers.get(userId) ?? null;

  if (!existingUser) {
    return null;
  }

  activeUsers.delete(userId);
  return existingUser;
}

export async function persistOnlineUserSession(user) {
  try {
    await User.findOneAndUpdate(
      { userId: user.userId },
      {
        userId: user.userId,
        socketId: user.socketId,
        name: user.name,
        x: user.x,
        y: user.y,
        isOnline: true,
        lastActive: new Date()
      },
      {
        upsert: true,
        returnDocument: "after",
        setDefaultsOnInsert: true
      }
    );
  } catch (error) {
    console.error(`[mongo:user_upsert] ${error.message}`);
  }
}

export async function persistOfflineUserSession(user) {
  try {
    await User.findOneAndUpdate(
      { userId: user.userId },
      {
        socketId: user.socketId,
        name: user.name,
        x: user.x,
        y: user.y,
        isOnline: false,
        lastActive: new Date()
      },
      {
        returnDocument: "after"
      }
    );
  } catch (error) {
    console.error(`[mongo:user_disconnect] ${error.message}`);
  }
}
