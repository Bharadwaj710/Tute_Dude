const resolveSocketUrl = () => {
  const configuredUrl = import.meta.env.VITE_SOCKET_URL?.trim();

  if (configuredUrl) {
    return configuredUrl;
  }

  if (import.meta.env.DEV) {
    return "http://localhost:4000";
  }

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return "http://localhost:4000";
};

export const SOCKET_URL = resolveSocketUrl();
export const WORLD_WIDTH = 4000;
export const WORLD_HEIGHT = 2000;
export const PLAYER_RADIUS = 20;
export const PLAYER_SPEED = 4;
export const TICK_RATE_MS = 50;
