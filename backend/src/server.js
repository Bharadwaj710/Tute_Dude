import "dotenv/config";
import cors from "cors";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { connectDB } from "./db/connect.js";
import {
  clampPosition,
  createUser,
  getAllUsers,
  getUser,
  persistOfflineUserSession,
  persistOnlineUserSession,
  removeUser,
  updateUserPosition,
  upsertUser
} from "./world/userStore.js";
import {
  getProximityRadius,
  reconcileConnectionsForUser,
  removeConnectionsForUser
} from "./world/proximityStore.js";
import { buildChatMessage, canSendMessage, resolveRoomId } from "./world/chatService.js";

const PORT = Number(process.env.PORT) || 4000;
const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const isAllowedOrigin = (origin) => {
  if (!origin) {
    return true;
  }

  return CLIENT_ORIGINS.includes(origin);
};

const corsOriginHandler = (origin, callback) => {
  if (isAllowedOrigin(origin)) {
    callback(null, true);
    return;
  }

  callback(new Error("Origin not allowed by CORS"));
};

const app = express();

app.use(
  cors({
    origin: corsOriginHandler
  })
);
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json({
    ok: true
  });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: corsOriginHandler
  }
});

io.on("connection", (socket) => {
  socket.on("world:join", async ({ name, spawnPosition }) => {
    const user = upsertUser(
      createUser({
        socketId: socket.id,
        name,
        spawnPosition: clampPosition(spawnPosition)
      })
    );

    console.log(`[world:join] ${user.name} joined with id ${user.userId}`);
    await persistOnlineUserSession(user);

    socket.data.userId = user.userId;

    socket.emit("world:joined", {
      user,
      users: getAllUsers(),
      world: {
        width: 960,
        height: 640,
        proximityRadius: getProximityRadius()
      }
    });

    socket.broadcast.emit("world:user_joined", {
      user
    });
  });

  socket.on("player:move", (position) => {
    const userId = socket.data.userId;

    if (!userId) {
      return;
    }

    const updatedUser = updateUserPosition(userId, position);

    if (!updatedUser) {
      return;
    }

    socket.broadcast.emit("world:player_moved", {
      userId: updatedUser.userId,
      x: updatedUser.x,
      y: updatedUser.y
    });

    const allUsers = getAllUsers();
    const { entered, left } = reconcileConnectionsForUser(updatedUser, allUsers);

    for (const connection of entered) {
      console.log(
        `[proximity:entered] ${connection.userIdA} <-> ${connection.userIdB}`
      );

      io.sockets.sockets.get(connection.userIdA)?.join(connection.roomId);
      io.sockets.sockets.get(connection.userIdB)?.join(connection.roomId);

      io.emit("proximity:entered", connection);
    }

    for (const connection of left) {
      console.log(`[proximity:left] ${connection.userIdA} <-> ${connection.userIdB}`);

      io.sockets.sockets.get(connection.userIdA)?.leave(connection.roomId);
      io.sockets.sockets.get(connection.userIdB)?.leave(connection.roomId);

      io.emit("proximity:left", connection);
    }
  });

  socket.on("chat:send", ({ recipientId, text }) => {
    const senderId = socket.data.userId;
    const sender = getUser(senderId);
    const recipient = getUser(recipientId);
    const sanitizedText = String(text || "").trim();

    if (!senderId || !sender || !recipient || !sanitizedText) {
      return;
    }

    if (!canSendMessage(senderId, recipientId)) {
      socket.emit("system:error", {
        code: "CHAT_NOT_AVAILABLE",
        message: "You can only chat with users in proximity."
      });
      return;
    }

    const roomId = resolveRoomId(senderId, recipientId);
    const message = buildChatMessage({
      senderId,
      senderName: sender.name,
      roomId,
      text: sanitizedText
    });

    console.log(`[chat:message] ${sender.name} -> ${recipient.name}: ${sanitizedText}`);
    io.to(roomId).emit("chat:message", message);
  });

  socket.on("chat:typing_start", ({ recipientId }) => {
    const senderId = socket.data.userId;
    if (!senderId || !recipientId) return;
    if (!canSendMessage(senderId, recipientId)) return;
    const roomId = resolveRoomId(senderId, recipientId);
    io.to(roomId).emit("chat:typing_start", { senderId });
  });

  socket.on("chat:typing_stop", ({ recipientId }) => {
    const senderId = socket.data.userId;
    if (!senderId || !recipientId) return;
    if (!canSendMessage(senderId, recipientId)) return;
    const roomId = resolveRoomId(senderId, recipientId);
    io.to(roomId).emit("chat:typing_stop", { senderId });
  });

  socket.on("disconnect", async () => {
    const userId = socket.data.userId;

    if (!userId) {
      return;
    }

    const removedUser = removeUser(userId);

    if (!removedUser) {
      return;
    }

    await persistOfflineUserSession(removedUser);

    const removedConnections = removeConnectionsForUser(removedUser.userId);

    for (const connection of removedConnections) {
      io.sockets.sockets.get(connection.userIdA)?.leave(connection.roomId);
      io.sockets.sockets.get(connection.userIdB)?.leave(connection.roomId);
      io.emit("proximity:left", connection);
    }

    socket.broadcast.emit("world:user_left", {
      userId: removedUser.userId
    });
  });
});

connectDB().finally(() => {
  httpServer.listen(PORT, () => {
    console.log(`Backend listening on http://localhost:${PORT}`);
  });
});
