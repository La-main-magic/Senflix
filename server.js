const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_req, res) => res.json({ ok: true, app: "Cine-Salon 2.0" }));

const rooms = new Map();
const cleanText = (v, max = 300) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, max);
const makeCode = () => crypto.randomBytes(3).toString("hex").toUpperCase();

function roomUsers(room) {
  return [...room.users.values()].map(u => ({
    id: u.id, name: u.name, isHost: u.isHost
  }));
}
function emitState(code) {
  const room = rooms.get(code);
  if (!room) return;
  io.to(code).emit("room:state", {
    code, users: roomUsers(room), hostId: room.hostId,
    currentUrl: room.currentUrl, mode: room.mode
  });
}
function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;
  room.users.delete(socket.id);
  if (room.hostId === socket.id) {
    const next = room.users.values().next().value;
    room.hostId = next ? next.id : null;
    if (next) next.isHost = true;
  }
  if (room.users.size === 0) rooms.delete(code);
  else emitState(code);
}

io.on("connection", socket => {
  socket.on("room:create", ({ name } = {}, ack = () => {}) => {
    leaveRoom(socket);
    const code = makeCode();
    const user = { id: socket.id, name: cleanText(name, 24) || "Hôte", isHost: true };
    const room = { hostId: socket.id, users: new Map([[socket.id, user]]), currentUrl: "", mode: "browser" };
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    ack({ ok: true, code, userId: socket.id });
    emitState(code);
  });

  socket.on("room:join", ({ code, name } = {}, ack = () => {}) => {
    leaveRoom(socket);
    code = cleanText(code, 8).toUpperCase();
    const room = rooms.get(code);
    if (!room) return ack({ ok: false, error: "Salle introuvable. Vérifie le code." });
    if (room.users.size >= 12) return ack({ ok: false, error: "Cette salle est complète (12 personnes maximum)." });
    room.users.set(socket.id, { id: socket.id, name: cleanText(name, 24) || "Invité", isHost: false });
    socket.join(code);
    socket.data.roomCode = code;
    ack({ ok: true, code, userId: socket.id });
    emitState(code);
    socket.emit("room:navigate", { url: room.currentUrl, by: "host" });
  });

  socket.on("room:navigate", ({ url } = {}) => {
    const code = socket.data.roomCode, room = rooms.get(code);
    if (!room || room.hostId !== socket.id) return;
    url = cleanText(url, 2000);
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) return;
    } catch { return; }
    room.currentUrl = url;
    io.to(code).emit("room:navigate", { url, by: socket.id });
  });

  socket.on("room:mode", ({ mode } = {}) => {
    const code = socket.data.roomCode, room = rooms.get(code);
    if (!room || room.hostId !== socket.id || !["browser", "screen"].includes(mode)) return;
    room.mode = mode;
    emitState(code);
  });

  socket.on("chat:send", ({ message } = {}) => {
    const code = socket.data.roomCode, room = rooms.get(code);
    if (!room || !room.users.has(socket.id)) return;
    message = cleanText(message, 500);
    if (!message) return;
    const user = room.users.get(socket.id);
    io.to(code).emit("chat:message", {
      id: crypto.randomUUID(), name: user.name, message,
      at: new Date().toISOString()
    });
  });

  // WebRTC signaling: the server relays connection setup only; media stays peer-to-peer.
  socket.on("rtc:signal", ({ to, data } = {}) => {
    const code = socket.data.roomCode, room = rooms.get(code);
    if (!room || !room.users.has(socket.id) || !room.users.has(to)) return;
    io.to(to).emit("rtc:signal", { from: socket.id, data });
  });

  socket.on("disconnect", () => leaveRoom(socket));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Cine-Salon 2.0 prêt sur le port ${PORT}`));
