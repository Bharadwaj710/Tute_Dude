import { useEffect, useMemo, useRef, useState } from "react";

function getAvatarSeed(name = "") {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = name.charCodeAt(index) + ((hash << 5) - hash);
  }

  const hues = [18, 42, 138, 162, 196, 262, 338];
  return hues[Math.abs(hash) % hues.length];
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);

  if (!parts.length) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function ChatPanel({
  activeRooms,
  anchor,
  currentRoomId,
  messagesByRoomId,
  onClose,
  onFocusChange,
  onSelectRoom,
  onSendMessage,
  player
}) {
  const [draft, setDraft] = useState("");
  const [position, setPosition] = useState(null);
  const popupRef = useRef(null);
  const dragStateRef = useRef(null);

  const currentRoom = useMemo(
    () => activeRooms.find((room) => room.roomId === currentRoomId) ?? null,
    [activeRooms, currentRoomId]
  );

  const messages = currentRoom ? messagesByRoomId[currentRoom.roomId] ?? [] : [];

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!currentRoom || !draft.trim()) {
      return;
    }

    onSendMessage({
      recipientId: currentRoom.connectedUserId,
      text: draft
    });
    setDraft("");
  };

  useEffect(() => {
    setPosition(null);
  }, [anchor, currentRoomId]);

  useEffect(() => {
    const handlePointerMove = (event) => {
      const dragState = dragStateRef.current;

      if (!dragState || !popupRef.current) {
        return;
      }

      const nextLeft =
        event.clientX - dragState.containerLeft - dragState.pointerOffsetX;
      const nextTop =
        event.clientY - dragState.containerTop - dragState.pointerOffsetY;
      const maxLeft = dragState.containerWidth - dragState.popupWidth;
      const maxTop = dragState.containerHeight - dragState.popupHeight;

      setPosition({
        left: Math.max(0, Math.min(maxLeft, nextLeft)),
        top: Math.max(0, Math.min(maxTop, nextTop))
      });
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const handleDragStart = (event) => {
    const target = event.target;

    if (
      target instanceof HTMLElement &&
      ["BUTTON", "INPUT", "TEXTAREA"].includes(target.tagName)
    ) {
      return;
    }

    if (!popupRef.current || !(popupRef.current.offsetParent instanceof HTMLElement)) {
      return;
    }

    const popupRect = popupRef.current.getBoundingClientRect();
    const containerRect = popupRef.current.offsetParent.getBoundingClientRect();

    dragStateRef.current = {
      containerHeight: containerRect.height,
      containerWidth: containerRect.width,
      containerLeft: containerRect.left,
      containerTop: containerRect.top,
      pointerOffsetX: event.clientX - popupRect.left,
      pointerOffsetY: event.clientY - popupRect.top,
      popupHeight: popupRect.height,
      popupWidth: popupRect.width
    };
  };

  const inlineStyle = position
    ? {
        left: `${position.left}px`,
        top: `${position.top}px`,
        right: "auto",
        bottom: "auto"
      }
    : undefined;

  return (
    <aside
      className={`chat-popup ${anchor === "top-left" ? "anchor-top-left" : "anchor-bottom-right"}`}
      ref={popupRef}
      style={inlineStyle}
    >
      <div className="chat-popup-header" onPointerDown={handleDragStart}>
        <div className="chat-popup-heading">
          <p className="chat-kicker">Realtime Link</p>
          <h3>Comms Channel</h3>
          <p className="chat-subtle">Drag this panel anywhere inside the scene.</p>
        </div>
        <button className="chat-close-button" type="button" onClick={onClose}>
          Close
        </button>
      </div>

      {activeRooms.length > 1 ? (
        <div className="room-tabs">
          {activeRooms.map((room) => (
            <button
              key={room.roomId}
              className={room.roomId === currentRoomId ? "room-tab active" : "room-tab"}
              type="button"
              onClick={() => onSelectRoom(room.roomId)}
            >
              {room.name}
            </button>
          ))}
        </div>
      ) : null}

      {currentRoom ? (
        <>
          <div className="chat-room-label">
            <span className="chat-room-badge">Live</span>
            <span>Linked to {currentRoom.name}</span>
          </div>
          <div className="chat-messages-shell">
            <div className="chat-messages-backdrop" />
            <div className="chat-messages">
            {messages.length ? (
              messages.map((message) => {
                const isSelfMessage = message.senderId === player?.userId;
                const hue = getAvatarSeed(message.senderName);

                return (
                  <div
                    className={isSelfMessage ? "chat-message-row is-self" : "chat-message-row"}
                    key={message.id}
                  >
                    <div
                      className="chat-message-avatar"
                      style={{
                        background: `linear-gradient(180deg, hsl(${hue} 88% 68%), hsl(${hue} 72% 42%))`
                      }}
                    >
                      {getInitials(message.senderName)}
                    </div>
                    <div className="chat-message-card">
                      <div className="chat-message-meta">
                        <strong>{message.senderName}</strong>
                        <span>{isSelfMessage ? "You" : "Nearby Player"}</span>
                      </div>
                      <p>{message.text}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="help-copy">No messages yet. Say hello while you are nearby.</p>
            )}
            </div>
          </div>

          <form className="chat-form" onSubmit={handleSubmit}>
            <div className="chat-compose-shell">
              <input
                maxLength={240}
                placeholder={`Message ${currentRoom.name}`}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => onFocusChange(false)}
                onFocus={() => onFocusChange(true)}
              />
              <button type="submit">Transmit</button>
            </div>
          </form>
        </>
      ) : (
        <p className="help-copy">Move near another player to unlock chat.</p>
      )}
    </aside>
  );
}

export default ChatPanel;
