import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import JoinForm from "./components/JoinForm.jsx";
import WorldScreen from "./features/world/WorldScreen.jsx";
import {
  clampPosition,
  createSpawnPosition,
  getCurrentZone,
  movePosition,
} from "./features/world/worldMath.js";
import { SOCKET_URL, TICK_RATE_MS, WORLD_HEIGHT, WORLD_WIDTH } from "./utils/constants.js";

const createRoomId = (userIdA, userIdB) => `room:${[userIdA, userIdB].sort().join(":")}`;

const createSocket = () =>
  io(SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket"]
  });

function App() {
  const [socket] = useState(createSocket);
  const [phase, setPhase] = useState("join");
  const [connectionState, setConnectionState] = useState("disconnected");
  const [playerName, setPlayerName] = useState("");
  const [self, setSelf] = useState(null);
  const [usersById, setUsersById] = useState({});
  const [activeConnectionIds, setActiveConnectionIds] = useState([]);
  const [activeRoomsById, setActiveRoomsById] = useState({});
  const [messagesByRoomId, setMessagesByRoomId] = useState({});
  const [currentRoomId, setCurrentRoomId] = useState(null);
  const [isChatFocused, setIsChatFocused] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [typingUserIds, setTypingUserIds] = useState([]);
  const [floatingMessages, setFloatingMessages] = useState([]);
  const animationFrameRef = useRef(null);
  const pressedKeysRef = useRef(new Set());
  const lastSentAtRef = useRef(0);
  const selfRef = useRef(null);

  useEffect(() => {
    const handleConnect = () => setConnectionState("connected");
    const handleDisconnect = () => {
      setConnectionState("disconnected");
      setUsersById({});
      setActiveConnectionIds([]);
      setActiveRoomsById({});
      setMessagesByRoomId({});
      setCurrentRoomId(null);
      setIsChatFocused(false);
      setIsChatOpen(false);
      setTypingUserIds([]);
      setFloatingMessages([]);
    };
    const handleJoined = ({ user, users = [] }) => {
      const normalizedUsers = Array.isArray(users) ? users : [];
      const nextUsersById = normalizedUsers.reduce((accumulator, currentUser) => {
        accumulator[currentUser.userId] = currentUser;
        return accumulator;
      }, {});

      if (user?.userId) {
        nextUsersById[user.userId] = user;
      }

      console.log(`[world:joined] You joined as ${user.name} (${user.userId})`);

      setSelf(user);
      setUsersById(nextUsersById);
      setPhase("world");
    };
    const handleUserJoined = ({ user }) => {
      console.log(`[world:user_joined] ${user.name} joined the world`);

      setUsersById((currentUsers) => ({
        ...currentUsers,
        [user.userId]: user
      }));
    };
    const handleUserMoved = ({ userId, x, y }) => {
      setUsersById((currentUsers) => {
        if (!currentUsers[userId]) {
          return currentUsers;
        }

        return {
          ...currentUsers,
          [userId]: {
            ...currentUsers[userId],
            x,
            y
          }
        };
      });
    };
    const handleUserLeft = ({ userId }) => {
      setUsersById((currentUsers) => {
        if (!currentUsers[userId]) {
          return currentUsers;
        }

        const nextUsers = { ...currentUsers };
        delete nextUsers[userId];
        return nextUsers;
      });
    };
    const handleProximityEntered = ({ userIdA, userIdB }) => {
      const selfUserId = selfRef.current?.userId;

      if (!selfUserId) {
        return;
      }

      if (userIdA !== selfUserId && userIdB !== selfUserId) {
        return;
      }

      const connectedUserId = userIdA === selfUserId ? userIdB : userIdA;

      console.log(`[proximity:entered] connected to ${connectedUserId}`);

      setActiveConnectionIds((currentIds) =>
        currentIds.includes(connectedUserId) ? currentIds : [...currentIds, connectedUserId]
      );
      setActiveRoomsById((currentRooms) => {
        const roomId = createRoomId(selfUserId, connectedUserId);

        return {
          ...currentRooms,
          [roomId]: {
            roomId,
            connectedUserId
          }
        };
      });
      setCurrentRoomId((currentRoomIdValue) => currentRoomIdValue ?? createRoomId(selfUserId, connectedUserId));
      setIsChatOpen(true);
    };
    const handleProximityLeft = ({ userIdA, userIdB }) => {
      const selfUserId = selfRef.current?.userId;

      if (!selfUserId) {
        return;
      }

      if (userIdA !== selfUserId && userIdB !== selfUserId) {
        return;
      }

      const disconnectedUserId = userIdA === selfUserId ? userIdB : userIdA;

      console.log(`[proximity:left] disconnected from ${disconnectedUserId}`);

      setActiveConnectionIds((currentIds) => currentIds.filter((userId) => userId !== disconnectedUserId));
      setActiveRoomsById((currentRooms) => {
        const roomId = createRoomId(selfUserId, disconnectedUserId);

        if (!currentRooms[roomId]) {
          return currentRooms;
        }

        const nextRooms = { ...currentRooms };
        delete nextRooms[roomId];
        return nextRooms;
      });
      setCurrentRoomId((currentRoomIdValue) => {
        const disconnectedRoomId = createRoomId(selfUserId, disconnectedUserId);

        return currentRoomIdValue === disconnectedRoomId ? null : currentRoomIdValue;
      });
      setIsChatFocused(false);
    };
    const handleChatMessage = (message) => {
      setMessagesByRoomId((currentMessages) => ({
        ...currentMessages,
        [message.roomId]: [...(currentMessages[message.roomId] ?? []), message]
      }));
      setCurrentRoomId((currentRoomIdValue) => currentRoomIdValue ?? message.roomId);
      
      const floatingMsg = { ...message, expiresAt: Date.now() + 3500 };
      setFloatingMessages((current) => [...current, floatingMsg]);
    };
    const handleSystemError = ({ message }) => {
      console.error(`[system:error] ${message}`);
    };
    const handleTypingStart = ({ senderId }) => {
      setTypingUserIds((current) => Array.from(new Set([...current, senderId])));
    };
    const handleTypingStop = ({ senderId }) => {
      setTypingUserIds((current) => current.filter((id) => id !== senderId));
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("world:joined", handleJoined);
    socket.on("world:user_joined", handleUserJoined);
    socket.on("world:player_moved", handleUserMoved);
    socket.on("world:user_left", handleUserLeft);
    socket.on("proximity:entered", handleProximityEntered);
    socket.on("proximity:left", handleProximityLeft);
    socket.on("chat:message", handleChatMessage);
    socket.on("system:error", handleSystemError);
    socket.on("chat:typing_start", handleTypingStart);
    socket.on("chat:typing_stop", handleTypingStop);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("world:joined", handleJoined);
      socket.off("world:user_joined", handleUserJoined);
      socket.off("world:player_moved", handleUserMoved);
      socket.off("world:user_left", handleUserLeft);
      socket.off("proximity:entered", handleProximityEntered);
      socket.off("proximity:left", handleProximityLeft);
      socket.off("chat:message", handleChatMessage);
      socket.off("system:error", handleSystemError);
      socket.off("chat:typing_start", handleTypingStart);
      socket.off("chat:typing_stop", handleTypingStop);
      socket.disconnect();
    };
  }, [socket]);

  useEffect(() => {
    selfRef.current = self;
  }, [self]);

  useEffect(() => {
    if (phase !== "world" || !self) {
      return undefined;
    }

    const step = (timestamp) => {
      const currentSelf = selfRef.current;

      if (!currentSelf || isChatFocused) {
        animationFrameRef.current = window.requestAnimationFrame(step);
        return;
      }

      const nextPosition = movePosition(currentSelf, pressedKeysRef.current);
      
      if (nextPosition.x !== currentSelf.x || nextPosition.y !== currentSelf.y) {
        const clampedPosition = clampPosition(nextPosition);

        setSelf((currentSelf) => {
          if (!currentSelf) {
            return currentSelf;
          }

          return {
            ...currentSelf,
            ...clampedPosition
          };
        });
        setUsersById((currentUsers) => {
          if (!currentSelf?.userId) {
            return currentUsers;
          }

          return {
            ...currentUsers,
            [currentSelf.userId]: {
              ...currentSelf,
              ...clampedPosition
            }
          };
        });

        if (timestamp - lastSentAtRef.current >= TICK_RATE_MS) {
          socket.emit("player:move", clampedPosition);
          lastSentAtRef.current = timestamp;
        }
      }

      animationFrameRef.current = window.requestAnimationFrame(step);
    };

    animationFrameRef.current = window.requestAnimationFrame(step);

    return () => {
      if (animationFrameRef.current) {
        window.cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isChatFocused, phase, self, socket]);

  useEffect(() => {
    if (phase !== "world") {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (isChatFocused) {
        return;
      }

      pressedKeysRef.current.add(event.key.toLowerCase());
    };

    const handleKeyUp = (event) => {
      pressedKeysRef.current.delete(event.key.toLowerCase());
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isChatFocused, phase]);

  useEffect(() => {
    if (!currentRoomId || !activeRoomsById[currentRoomId]) return;
    const recipientId = activeRoomsById[currentRoomId].connectedUserId;

    if (isChatFocused) {
      socket.emit("chat:typing_start", { recipientId });
    } else {
      socket.emit("chat:typing_stop", { recipientId });
    }

    return () => {
      socket.emit("chat:typing_stop", { recipientId });
    };
  }, [isChatFocused, currentRoomId, activeRoomsById, socket]);

  const worldMeta = useMemo(
    () => ({
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT
    }),
    [WORLD_WIDTH, WORLD_HEIGHT]
  );

  const handleJoin = (name) => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    setPlayerName(trimmedName);

    if (!socket.connected) {
      socket.connect();
    }

    socket.emit("world:join", {
      name: trimmedName,
      spawnPosition: createSpawnPosition()
    });
  };

  const users = useMemo(() => Object.values(usersById), [usersById]);
  const activeConnections = useMemo(
    () =>
      activeConnectionIds
        .map((userId) => usersById[userId]?.name)
        .filter(Boolean),
    [activeConnectionIds, usersById]
  );
  const activeRooms = useMemo(() => {
    return Object.values(activeRoomsById).map((room) => ({
      ...room,
      name: usersById[room.connectedUserId]?.name ?? "Unknown"
    }));
  }, [activeRoomsById, usersById]);
  const currentZone = useMemo(
    () => (self ? getCurrentZone(self)?.label ?? "Open Space" : "Unknown"),
    [self]
  );

  const chatAnchor = useMemo(() => {
    if (!self || !activeRooms.length) {
      return "bottom-right";
    }

    const connectedUsers = activeRooms
      .map((room) => usersById[room.connectedUserId])
      .filter(Boolean);

    if (!connectedUsers.length) {
      return "bottom-right";
    }

    const averageX =
      connectedUsers.reduce((sum, user) => sum + user.x, 0) / connectedUsers.length;
    const averageY =
      connectedUsers.reduce((sum, user) => sum + user.y, 0) / connectedUsers.length;
    const usersAreBottomRight =
      averageX > WORLD_WIDTH * 0.58 && averageY > WORLD_HEIGHT * 0.58;

    return usersAreBottomRight ? "top-left" : "bottom-right";
  }, [activeRooms, self, usersById]);

  useEffect(() => {
    if (!activeRooms.length) {
      if (currentRoomId !== null) {
        setCurrentRoomId(null);
      }
      if (isChatOpen) {
        setIsChatOpen(false);
      }
      return;
    }

    const hasCurrentRoom = activeRooms.some((room) => room.roomId === currentRoomId);

    if (!hasCurrentRoom) {
      setCurrentRoomId(activeRooms[0].roomId);
    }
  }, [activeRooms, currentRoomId, isChatOpen]);

  const handleSelectRoom = (roomId) => {
    setCurrentRoomId(roomId);
  };

  const handleSendMessage = ({ recipientId, text }) => {
    socket.emit("chat:send", {
      recipientId,
      text
    });
  };

  const handleChatFocusChange = (isFocused) => {
    setIsChatFocused(isFocused);

    if (isFocused) {
      pressedKeysRef.current.clear();
    }
  };

  const handleChatClose = () => {
    setIsChatOpen(false);
    setIsChatFocused(false);
    pressedKeysRef.current.clear();
  };

  const handleChatOpen = () => {
    setIsChatOpen(true);
  };

  return (
    <main className="app-shell">
      {phase === "join" ? (
        <JoinForm
          defaultName={playerName}
          connectionState={connectionState}
          onJoin={handleJoin}
        />
      ) : (
        <WorldScreen
          activeConnectionIds={activeConnectionIds}
          activeConnections={activeConnections}
          activeRooms={activeRooms}
          chatAnchor={chatAnchor}
          connectionState={connectionState}
          currentRoomId={currentRoomId}
          currentZone={currentZone}
          floatingMessages={floatingMessages}
          isChatOpen={isChatOpen}
          messagesByRoomId={messagesByRoomId}
          onChatClose={handleChatClose}
          onChatFocusChange={handleChatFocusChange}
          onChatOpen={handleChatOpen}
          onSelectRoom={handleSelectRoom}
          onSendMessage={handleSendMessage}
          player={self}
          typingUserIds={typingUserIds}
          users={users}
          world={worldMeta}
        />
      )}
    </main>
  );
}

export default App;
