import { useState } from "react";

function JoinForm({ defaultName, connectionState, onJoin }) {
  const [name, setName] = useState(defaultName);
  const normalizedConnectionState = connectionState.toLowerCase();

  const handleSubmit = (event) => {
    event.preventDefault();
    onJoin(name);
  };

  return (
    <section className="join-screen">
      <div className="join-backdrop">
        <div className="join-nebula join-nebula-left" />
        <div className="join-nebula join-nebula-right" />
        <div className="join-grid-glow" />
        <div className="join-orbit join-orbit-large" />
        <div className="join-orbit join-orbit-small" />
      </div>

      <div className="join-layout">
        <section className="join-story">
          <p className="join-kicker">Tutedude Cosmos</p>
          <h1 className="join-title">Board The Virtual Campus</h1>
          <p className="join-copy">
            Enter a pilot name and step into a shared virtual station where
            realtime movement, proximity chat, and multiplayer presence feel like
            one connected space.
          </p>

          <div className="join-feature-list">
            <span className="join-feature-chip">Realtime Movement</span>
            <span className="join-feature-chip">Proximity Chat</span>
            <span className="join-feature-chip">Shared Multiplayer World</span>
          </div>

          <div className="join-map-preview">
            <p className="join-map-preview-title">Virtual Demo Map</p>
            <div className="join-map-preview-inner">
              <div className="join-map-route join-map-route-horizontal" />
              <div className="join-map-stop join-map-stop-dropship">
                <span>Dropship</span>
              </div>
              <div className="join-map-stop join-map-stop-hub">
                <span>Bridge</span>
              </div>
              <div className="join-map-stop join-map-stop-skeld">
                <span>Skeld</span>
              </div>
              <div className="join-map-chat-pill">
                <strong>Live Chat</strong>
                <span>Unlocks when players move close</span>
              </div>
            </div>
          </div>
        </section>

        <section className="join-console">
          <div className="join-console-header">
            <div>
              <p className="join-console-kicker">Virtual Campus Entry</p>
              <h2 className="join-console-title">Launch Terminal</h2>
            </div>
            <div className={`join-status-chip ${normalizedConnectionState}`}>
              {connectionState}
            </div>
          </div>

          <p className="join-console-copy">
            Choose a display name, then enter the cosmos.
          </p>

          <form className="join-form" onSubmit={handleSubmit}>
            <label className="field">
              <span>Display name</span>
              <input
                autoFocus
                maxLength={24}
                placeholder="Ada"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>

            <button type="submit">Enter Cosmos</button>
          </form>

          <div className="join-console-footer">
            <div className="connection-pill">
              Socket status: <strong>{connectionState}</strong>
            </div>
            <p className="join-console-hint">
              Tip: open another tab to simulate another player and test live chat.
            </p>
          </div>
        </section>
      </div>
    </section>
  );
}

export default JoinForm;
