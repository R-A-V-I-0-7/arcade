// Menus replace their contents between rounds. Each one gets a real link,
// so the same destination also works from a directly opened invitation.
export function addExit(container) {
  const link = document.createElement("a");
  link.href = "../../";
  link.className = "exit-link";
  link.textContent = "Close game";
  link.title = "Return to arcade";
  container.append(link);
}
