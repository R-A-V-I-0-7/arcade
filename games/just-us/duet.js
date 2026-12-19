import { token, connect, send } from "../shared/rooms.js";
import { clamp } from "./journey.js?v=lanterns";
import { profile, reaction, message } from "./players.js?v=lanterns";
const alphabet = /^[A-HJ-NP-Z2-9]+$/;
export function parseInvite(s) {
  const [room, ticket, ...rest] = s.split(".");
  if (
    !rest.length &&
    room?.length === 12 &&
    ticket?.length === 26 &&
    alphabet.test(room) &&
    alphabet.test(ticket)
  )
    return { room, ticket };
  return null;
}
// A guest needs the secret half of the URL and explicit host approval.
// Only the room ID is used for discovery. Neither party sends a password.
export function duet(invite, callbacks) {
  const guest = !!invite,
    { room, ticket } = invite || { room: token(12), ticket: token(26) };
  let channel,
    paired = false,
    closed = false,
    cancel;
  const pending = new Set();
  function close() {
    if (closed) return;
    closed = true;
    cancel?.();
    channel?.close();
    for (const l of pending) l.close();
  }
  function fail(message) {
    if (closed) return;
    close();
    callbacks.fail(message);
  }
  function transmit(data) {
    if (!closed && paired) send(channel, data);
  }
  function admit() {
    if (!channel?.open || closed || guest || paired) return;
    paired = true;
    transmit({ type: "ok" });
    callbacks.joined();
  }
  function accept(l) {
    if (closed || channel || pending.size >= 4) {
      l.close();
      return;
    }
    pending.add(l);
    const timeout = setTimeout(() => {
      if (channel !== l) l.close();
    }, 8000);
    l.on("close", () => {
      pending.delete(l);
      clearTimeout(timeout);
      if (channel === l || guest)
        fail("The other player left. Use a fresh invitation to play again.");
    });
    l.on("data", (data) => {
      if (closed || !data || typeof data !== "object") return;
      if (channel !== l) {
        if (
          channel ||
          guest ||
          data.type !== "knock" ||
          data.ticket !== ticket
        ) {
          l.close();
          return;
        }
        channel = l;
        pending.delete(l);
        clearTimeout(timeout);
        callbacks.knock(admit);
        return;
      }
      if (!paired && guest && data.type === "ok") {
        paired = true;
        callbacks.joined();
        return;
      }
      if (!paired) return;
      if (guest) callbacks.receive(data);
      else if (data.type === "ready")
        callbacks.receive({ type: "ready", player: profile(data.player, 1) });
      else if (data.type === "say") {
        const body = message(data.body);
        if (body) callbacks.receive({ type: "say", round: data.round, body });
      } else if (data.type === "react" && reaction(data.code))
        callbacks.receive({
          type: "react",
          round: data.round,
          code: data.code,
        });
      else if (data.type === "control") {
        callbacks.receive({
          type: "control",
          round: data.round,
          jump: data.jump === true,
          axis: Number.isFinite(data.axis) ? clamp(data.axis, -1, 1) : 0,
        });
      } else if (data.type === "pause") callbacks.receive({ type: "pause" });
    });
    if (guest) {
      channel = l;
      pending.delete(l);
      clearTimeout(timeout);
      send(l, { type: "knock", ticket });
      callbacks.waiting();
    }
  }
  cancel = connect({
    game: "twohearts",
    host: !guest,
    code: room,
    accept,
    lost: fail,
    notice: () => {},
    ready: () =>
      callbacks.ready(
        location.origin +
          location.pathname +
          "?v=lanterns#play=" +
          room +
          "." +
          ticket,
      ),
  });
  return {
    close,
    transmit,
    sendFrame(data) {
      if ((channel?.dataChannel?.bufferedAmount || 0) < 24000) transmit(data);
    },
  };
}
