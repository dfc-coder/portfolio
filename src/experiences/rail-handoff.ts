/**
 * Rail checkpoints open their entry with a handoff: the entry in front leaves and the chosen one
 * arrives, exactly like two neighbouring entries do while scrolling, however far apart they are.
 * Nothing in between is shown, nothing covers the screen, and the chrome never moves.
 *
 * While a handoff runs, the runtime's layer springs travel 0 -> 1 instead of between entry indexes.
 * These helpers translate that progress back into the per-entry offsets the runtimes already draw.
 */
export type RailHandoff = { from: number; to: number };

export const HANDOFF_CLASS = "is-rail-handoff";

/** Offset (index - position) of one entry; the leaving and arriving entries are the only visible ones. */
export const handoffOffset = ({ from, to }: RailHandoff, index: number, progress: number) => {
  const dir = to > from ? 1 : -1;
  if (index === from) return 0 - dir * progress;
  if (index === to) return dir * (1 - progress);
  return dir * 3;
};

/** Position of things that should glide along the rail (checkpoint, counter) rather than swap. */
export const handoffGlide = ({ from, to }: RailHandoff, progress: number) =>
  from + (to - from) * progress;

/**
 * Clicks and the wheel are held while the entries cross, then released a little before the springs
 * finish settling (their tail takes ~2s but is invisible after ~1s), so the page never feels stuck.
 */
const INPUT_LOCK_MS = 800;
let lockTimer = 0;

export const unlockRailInput = () => {
  clearTimeout(lockTimer);
  document.documentElement.classList.remove(HANDOFF_CLASS);
};

export const lockRailInput = () => {
  document.documentElement.classList.add(HANDOFF_CLASS);
  clearTimeout(lockTimer);
  lockTimer = window.setTimeout(unlockRailInput, INPUT_LOCK_MS);
};

type Begin = (to: number) => boolean;
const runtimes = new Map<string, Begin>();

export const registerRailHandoff = (rail: string, begin: Begin) => {
  runtimes.set(rail, begin);
  return () => {
    if (runtimes.get(rail) === begin) runtimes.delete(rail);
  };
};

/** False when the rail cannot hand off (reduced motion, already there, busy): the caller just jumps. */
export const startRailHandoff = (rail: string, to: number) => runtimes.get(rail)?.(to) ?? false;
