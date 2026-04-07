# Virtual Cosmos

A real-time 2D multiplayer virtual environment built with the MERN stack. Users enter a shared world, move freely across a themed PixiJS canvas, and automatically unlock chat when they come within proximity of another player.

## What It Does

- Real-time multiplayer movement with Socket.IO
- PixiJS-rendered 2D virtual world
- Server-side proximity detection
- Automatic proximity-based chat connect and disconnect
- Walkable-zone based map movement
- MongoDB-backed user/session persistence
- Custom themed UI, HUD, chat panel, and map overlays

## Core Technical Decisions

### Hybrid MERN persistence

Realtime movement is kept in memory for speed. MongoDB is used only for user/session persistence on join and disconnect.

Why:
- writing every `player:move` event to MongoDB would add unnecessary latency
- in-memory state keeps movement and proximity checks fast
- MongoDB still satisfies the persistent session layer of the MERN stack

### Server-side proximity logic

Proximity detection runs on the backend so all clients receive the same connection state and chat access cannot diverge client-to-client.

### Hysteresis for stable proximity

The backend uses two thresholds:
- `CONNECT_RADIUS = 140`
- `DISCONNECT_RADIUS = 160`

This prevents chat flicker when users hover near the connection boundary.

## Tech Stack

- Frontend: React, Vite, PixiJS, Socket.IO Client
- Backend: Node.js, Express, Socket.IO
- Database: MongoDB with Mongoose

## Project Structure

```text
frontend/
  src/
    App.jsx
    components/
      ChatPanel.jsx
      JoinForm.jsx
    features/world/
      PixiWorld.jsx
      WorldScreen.jsx
      worldMath.js
      worldZones.js
    utils/
      constants.js

backend/
  src/
    server.js
    db/connect.js
    models/User.js
    world/
      chatService.js
      proximityStore.js
      userStore.js
      worldZones.js
```

## Environment Variables

### Backend

Copy `backend/.env.example` to `backend/.env` and fill in real values:

```env
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
```

`CLIENT_ORIGIN` can be a comma-separated list if you need multiple allowed frontend origins.

### Frontend

Copy `frontend/.env.example` to `frontend/.env` if you want to override the socket server URL:

```env
VITE_SOCKET_URL=http://localhost:4000
```

Behavior:
- in local development, frontend defaults to `http://localhost:4000`
- in production, frontend falls back to `window.location.origin` unless `VITE_SOCKET_URL` is set

## Local Setup

Install dependencies from the repo root:

```bash
npm install
```

Start both apps:

```bash
npm run dev
```

Or run them separately:

```bash
npm run dev:backend
npm run dev:frontend
```

## Production Build

Build the frontend:

```bash
npm run build
```

Run the backend:

```bash
npm run start
```

## How To Test

1. Start frontend and backend.
2. Open `http://localhost:5173`.
3. Join with a display name.
4. Open a second tab and join with another name.
5. Move both users near each other.
6. Confirm:
   - both users see each other move in real time
   - proximity activates
   - chat opens when nearby
   - chat closes when users move apart

## Deployment Notes

For separate frontend/backend deployment:

- deploy backend and set:
  - `PORT`
  - `CLIENT_ORIGIN`
  - `MONGODB_URI`
- deploy frontend and set:
  - `VITE_SOCKET_URL` to your backend URL

For same-origin deployment behind a single host:

- backend still needs `MONGODB_URI`
- frontend can omit `VITE_SOCKET_URL` and use the same origin automatically

## Known Limitations

- chat history is session-scoped and not stored in MongoDB
- no automated test suite is included
- bundle size can still be optimized further with code-splitting

## Submission Summary

This project focuses on the core engineering requirements of the assignment:

- realtime multiplayer behavior
- proximity-driven chat logic
- maintainable MERN architecture
- a themed virtual world with a stronger interaction experience than a minimal prototype
