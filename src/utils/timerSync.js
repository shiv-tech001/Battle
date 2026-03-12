let serverRemaining = null;
let lastSyncTime    = null;
let displayInterval = null;

export function syncFromServer(remaining) {
  serverRemaining = remaining;
  lastSyncTime    = Date.now();
}

export function startClientTimer(onTick) {
  if (displayInterval) clearInterval(displayInterval);
  displayInterval = setInterval(() => {
    if (serverRemaining === null) return;
    const elapsed  = (Date.now() - lastSyncTime) / 1000;
    const display  = Math.max(0, Math.round(serverRemaining - elapsed));
    onTick(display);
  }, 100);
}

export function stopClientTimer() {
  if (displayInterval) clearInterval(displayInterval);
  displayInterval = null;
}
