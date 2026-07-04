"use client";

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

/**
 * Build the target URL for the socket.io game service.
 *
 * In dev (browser running on localhost), connect directly to
 * `http://<host>:3003` (the game-service has CORS wide-open).
 *
 * In production behind a reverse proxy that supports the
 * `XTransformPort` query convention (Caddy), use the same-origin
 * URL with the `XTransformPort=3003` query so the proxy routes it
 * to the game-service.
 */
function buildSocketUrl(): string {
  if (typeof window === "undefined") return "/";
  const { hostname, port, protocol } = window.location;
  // Dev: localhost / 127.0.0.1 on any port → direct to 3003
  const isDevLocal =
    hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0";
  if (isDevLocal) {
    return `${protocol}//${hostname}:3003`;
  }
  // Production: same origin + transform port hint
  return `${protocol}//${hostname}${port ? `:${port}` : ""}/?XTransformPort=3003`;
}

/**
 * Returns a singleton socket.io client connected to the game-service.
 * Must only be called client-side.
 */
export function getSocket(): Socket | null {
  if (typeof window === "undefined") return null;
  if (socket) return socket;

  const url = buildSocketUrl();
  socket = io(url, {
    transports: ["websocket", "polling"],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
  });

  socket.on("connect", () => {
     
    console.log("[socket] connected", socket?.id, "→", url);
  });
  socket.on("disconnect", (reason) => {
     
    console.log("[socket] disconnected", reason);
  });
  socket.on("connect_error", (err) => {
     
    console.warn("[socket] connect_error", err.message);
  });

  return socket;
}

/**
 * React hook variant. Returns null until the socket has connected.
 */
export function useSocket(): Socket | null {
  const [s, setS] = useState<Socket | null>(null);
  useEffect(() => {
    const sock = getSocket();
    if (!sock) return;
    const sync = () => setS(sock.connected ? sock : null);
    sync();
    sock.on("connect", sync);
    sock.on("disconnect", sync);
    if (!sock.connected) sock.connect();
    return () => {
      sock.off("connect", sync);
      sock.off("disconnect", sync);
    };
  }, []);
  return s;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
