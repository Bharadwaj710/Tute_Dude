const CONNECT_RADIUS = 140;
const DISCONNECT_RADIUS = 160;
const activeConnections = new Set();

export function createPairKey(userIdA, userIdB) {
  return [userIdA, userIdB].sort().join(":");
}

export function createRoomId(userIdA, userIdB) {
  return `room:${createPairKey(userIdA, userIdB)}`;
}

function parsePairKey(pairKey) {
  const [userIdA, userIdB] = pairKey.split(":");

  return {
    userIdA,
    userIdB
  };
}

function calculateDistance(userA, userB) {
  const deltaX = userA.x - userB.x;
  const deltaY = userA.y - userB.y;

  return Math.hypot(deltaX, deltaY);
}

export function getProximityRadius() {
  return CONNECT_RADIUS;
}

export function reconcileConnectionsForUser(user, allUsers) {
  const entered = [];
  const left = [];

  for (const otherUser of allUsers) {
    if (otherUser.userId === user.userId) {
      continue;
    }

    const pairKey = createPairKey(user.userId, otherUser.userId);
    const isConnected = activeConnections.has(pairKey);
    const distance = calculateDistance(user, otherUser);

    if (distance <= CONNECT_RADIUS && !isConnected) {
      activeConnections.add(pairKey);
      entered.push({
        pairKey,
        userIdA: user.userId,
        userIdB: otherUser.userId,
        roomId: createRoomId(user.userId, otherUser.userId)
      });
    }

    if (distance > DISCONNECT_RADIUS && isConnected) {
      activeConnections.delete(pairKey);
      left.push({
        pairKey,
        userIdA: user.userId,
        userIdB: otherUser.userId,
        roomId: createRoomId(user.userId, otherUser.userId)
      });
    }
  }

  return { entered, left };
}

export function removeConnectionsForUser(userId) {
  const removedConnections = [];

  for (const pairKey of Array.from(activeConnections)) {
    if (!pairKey.includes(userId)) {
      continue;
    }

    activeConnections.delete(pairKey);
    removedConnections.push({
      pairKey,
      ...parsePairKey(pairKey),
      roomId: `room:${pairKey}`
    });
  }

  return removedConnections;
}

export function hasActiveConnection(userIdA, userIdB) {
  return activeConnections.has(createPairKey(userIdA, userIdB));
}
