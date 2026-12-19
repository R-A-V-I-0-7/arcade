import { localTab } from "./loopback.js";
// Small star-shaped WebRTC rooms. Only the room owner accepts inbound channels.
// PeerJS handles signaling, the game owns admission and simulation.
const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const token = (n = 6) =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(n)),
    (b) => letters[b % 32],
  ).join("");
export const validCode = (s) =>
  typeof s === "string" &&
  s.length === 6 &&
  [...s].every((x) => letters.includes(x));
export function send(link, data) {
  if (!link?.open) return;
  try {
    link.send(data);
  } catch {
    link.close();
  }
}
export function connect({ game, code, host, ready, accept, lost, notice }) {
  let peer,
    stopLocal,
    closed = false,
    live = false;
  const id = "arcade-" + game + "-v1-" + code;
  const timer = setTimeout(
    () => fail("Connection timed out. Check your network or try another room."),
    25000,
  );
  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    stopLocal?.();
    peer?.destroy();
  }
  function fail(message) {
    if (!closed) {
      close();
      lost(message);
    }
  }
  function attach(link) {
    link.on("error", () => link.close());
    link.on("open", () => {
      if (closed) {
        link.close();
        return;
      }
      if (!host) {
        clearTimeout(timer);
        live = true;
      }
      accept(link);
    });
  }
  stopLocal = localTab(
    id,
    host,
    token(14),
    (link) => {
      if (!host) {
        clearTimeout(timer);
        live = true;
      }
      accept(link);
    },
    dial,
  );
  function dial() {
    import("./peerjs.min.js")
      .then(() => {
        if (closed) return;
        peer = new window.Peer(host ? id : "guest-" + token(16), {
          secure: true,
          debug: 0,
        });
        peer.on("connection", (link) => {
          if (host) attach(link);
          else link.close();
        });
        peer.on("open", () => {
          if (closed) return;
          if (live) {
            notice("");
            return;
          }
          if (host) {
            clearTimeout(timer);
            live = true;
            ready();
          } else
            attach(peer.connect(id, { reliable: true, serialization: "json" }));
        });
        peer.on("error", (e) => {
          if (closed) return;
          if (e.type === "unavailable-id")
            return fail(
              "That room code is already taken. Create another room.",
            );
          if (e.type === "peer-unavailable" && !host)
            return fail(
              "Room not found. Check the code and ask the host to keep the room open.",
            );
          if (!live)
            return fail(
              "Could not connect to the room service. Check your network and try again.",
            );
          if (host && e.type === "server-error")
            notice("Invites temporarily offline");
        });
        peer.on("disconnected", () => {
          if (!live || closed) return;
          if (host) notice("Restoring invites…");
          setTimeout(() => {
            if (!closed && peer.disconnected && !peer.destroyed)
              peer.reconnect();
          }, 2100);
        });
      })
      .catch(() =>
        fail(
          "Multiplayer needs a browser with WebRTC support. Practice is available without a room.",
        ),
      );
  }
  return close;
}
