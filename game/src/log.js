// The discovery log: every find the expedition records, newest first,
// each with the expedition clock time it happened at. The log is the
// game's memory and the judge's proof that things were found.

export function createLog() {
  return { entries: [], maxEntries: 9 };
}

export function formatClock(secondsLeft) {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function elapsedClock(totalSeconds, secondsLeft) {
  const elapsed = Math.max(0, totalSeconds - secondsLeft);
  const m = Math.floor(elapsed / 60);
  const s = Math.floor(elapsed % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function addLog(log, clock, text, kind) {
  log.entries.unshift({ clock, text, kind: kind || 'info' });
  if (log.entries.length > log.maxEntries) log.entries.length = log.maxEntries;
  return log.entries[0];
}

export function latestLog(log) {
  return log.entries[0] || null;
}
