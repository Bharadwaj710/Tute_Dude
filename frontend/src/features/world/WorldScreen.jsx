import PixiWorld from "./PixiWorld.jsx";

import ChatPanel from "../../components/ChatPanel.jsx";

function WorldScreen({
  activeConnectionIds,
  activeConnections,
  activeRooms,
  chatAnchor,
  connectionState,
  currentRoomId,
  currentZone,
  floatingMessages,
  isChatOpen,
  messagesByRoomId,
  onChatClose,
  onChatFocusChange,
  onChatOpen,
  onSelectRoom,
  onSendMessage,
  player,
  typingUserIds,
  users,
  world
}) {
  const activeUsers = users.filter((user) => user.userId !== player?.userId);
  const hasActiveChat = activeRooms.length > 0;
  const primaryRoomName = activeRooms[0]?.name ?? "Player";

  return (
    <section className="world-layout fullscreen-layout">
      <div className="hud-header">
        <div className="hud-topline">
          <div>
            <div className="hud-brand">Virtual Cosmos</div>
            <div className="hud-title">Pilot Console</div>
          </div>
          <div className={`hud-connection ${connectionState}`}>{connectionState}</div>
        </div>
        <div className="hud-stats">
          <div className="hud-stat">
            <span className="hud-label">Pilot</span>
            <span className="hud-value">{player?.name}</span>
          </div>
          <div className="hud-stat">
            <span className="hud-label">Online</span>
            <span className="hud-value">{users.length}</span>
          </div>
          <div className="hud-stat">
            <span className="hud-label">Zone</span>
            <span className="hud-value">{currentZone}</span>
          </div>
        </div>
        <div className="hud-help">Use WASD or Arrow Keys to move. Proximity unlocks chat.</div>
      </div>

      <div className="world-canvas-shell">
        <PixiWorld 
          activeConnectionIds={activeConnectionIds} 
          floatingMessages={floatingMessages}
          player={player} 
          typingUserIds={typingUserIds}
          users={users} 
          world={world} 
        />

        {hasActiveChat && !isChatOpen ? (
          <button
            className={`chat-open-button ${chatAnchor === "top-left" ? "anchor-top-left" : "anchor-bottom-right"}`}
            type="button"
            onClick={onChatOpen}
          >
            Open Chat with {primaryRoomName}
          </button>
        ) : null}

        {hasActiveChat && isChatOpen ? (
          <ChatPanel
            activeRooms={activeRooms}
            anchor={chatAnchor}
            currentRoomId={currentRoomId}
            messagesByRoomId={messagesByRoomId}
            onClose={onChatClose}
            onFocusChange={onChatFocusChange}
            onSelectRoom={onSelectRoom}
            onSendMessage={onSendMessage}
            player={player}
          />
        ) : null}
      </div>
    </section>
  );
}

export default WorldScreen;
