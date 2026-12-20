// A source is either a pointer ID or a keyboard code. Map insertion order
// makes the most recently pressed direction win until that source lets go.
export function playerInput() {
  const sources = new Map();
  let direction = 0;
  let jumping = false;
  let jumpPending = false;
  let centerTilt = true;

  function update(source, action) {
    if (sources.get(source) === action) return;
    sources.delete(source);
    if (action !== undefined) {
      sources.set(source, action);
      if (action === "jump") jumpPending = true;
      else centerTilt = true;
    }
    direction = 0;
    jumping = false;
    for (const held of sources.values()) {
      if (held === "jump") jumping = true;
      else direction = held === "left" ? -1 : 1;
    }
  }

  function reset() {
    sources.clear();
    direction = 0;
    jumpPending = jumping = false;
    centerTilt = true;
  }

  function sample(tilt = 0, panelOpen = false) {
    // A held lean must not take over the instant a thumb is lifted.
    const centered = Math.abs(tilt) < 0.12;
    if (panelOpen) centerTilt = true;
    else if (!direction && centered) centerTilt = false;
    const axis = direction || (centerTilt || centered ? 0 : tilt);
    const jump = jumpPending;
    jumpPending = false;
    return { axis, jump };
  }

  return {
    update,
    sample,
    reset,
    pressed(action) {
      return action === "jump"
        ? jumping
        : direction === (action === "left" ? -1 : 1);
    },
  };
}
