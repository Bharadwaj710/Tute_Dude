import { createRoomId, hasActiveConnection } from "./proximityStore.js";

export function buildChatMessage({ senderId, senderName, roomId, text }) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    roomId,
    senderId,
    senderName,
    text,
    createdAt: new Date().toISOString()
  };
}

export function resolveRoomId(userIdA, userIdB) {
  return createRoomId(userIdA, userIdB);
}

export function canSendMessage(senderId, recipientId) {
  return hasActiveConnection(senderId, recipientId);
}
