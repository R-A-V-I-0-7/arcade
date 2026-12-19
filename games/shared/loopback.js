// Same-browser invites can use a tab-to-tab link. Across machines or browser
// profiles this discovery times out and the room uses its normal WebRTC route.
export function localTab(room, host, tag, accept, dial) {
  if (typeof BroadcastChannel === "undefined") {
    dial();
    return () => {};
  }
  const lobby = new BroadcastChannel(room),
    open = new Map();
  let timer,
    found = false;
  function link(id) {
    const channel = new BroadcastChannel(room + "." + id),
      callbacks = {};
    const conn = {
      open: true,
      on(name, fn) {
        callbacks[name] = fn;
      },
      send(value) {
        if (conn.open) channel.postMessage({ value });
      },
      close() {
        if (!conn.open) return;
        conn.open = false;
        open.delete(id);
        clearInterval(beat);
        channel.postMessage({ close: true });
        channel.close();
        callbacks.close?.();
      },
    };
    let last = Date.now();
    const beat = setInterval(() => {
      if (Date.now() - last > 36000) conn.close();
      else channel.postMessage({ pulse: true });
    }, 3500);
    channel.onmessage = ({ data: m }) => {
      last = Date.now();
      if (m.close) conn.close();
      else if (m.value) callbacks.data?.(m.value);
    };
    open.set(id, conn);
    return conn;
  }
  lobby.onmessage = ({ data: m }) => {
    if (host && m.ask && !open.has(m.ask) && open.size < 10) {
      accept(link(m.ask));
      lobby.postMessage({ answer: m.ask });
    } else if (!host && m.answer === tag && !found) {
      found = true;
      clearTimeout(timer);
      accept(link(tag));
    }
  };
  if (host) dial();
  else {
    lobby.postMessage({ ask: tag });
    timer = setTimeout(() => {
      found = true;
      dial();
    }, 350);
  }
  return () => {
    clearTimeout(timer);
    lobby.close();
    for (const c of open.values()) c.close();
  };
}
