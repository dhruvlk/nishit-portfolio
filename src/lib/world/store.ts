"use client";

import { useSyncExternalStore } from "react";
import type { World } from "./engine";

/*
 * Tiny shared state for the cinematic world: the live engine, its load status and
 * whether the intro has finished. Components subscribe with useSyncExternalStore,
 * so nothing re-renders except the components that read a changed value.
 */
export type WorldStatus = "idle" | "loading" | "ready" | "fallback";
type State = { world: World | null; status: WorldStatus; loaded: number; introDone: boolean };

let state: State = { world: null, status: "idle", loaded: 0, introDone: false };
const subs = new Set<() => void>();

export function patchWorld(p: Partial<State>) {
  state = { ...state, ...p };
  subs.forEach((f) => f());
}
export function getWorldState(): State {
  return state;
}
function subscribe(cb: () => void) {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
}
const SERVER: State = { world: null, status: "idle", loaded: 0, introDone: false };

export function useWorldState<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(SERVER));
}

/** Runs `fn` whenever a world becomes available; its return value is called as cleanup. */
export function withWorld(fn: (w: World) => void | (() => void)): () => void {
  let cleanup: void | (() => void);
  let current: World | null = null;
  const check = () => {
    if (state.world === current) return;
    if (typeof cleanup === "function") cleanup();
    cleanup = undefined;
    current = state.world;
    if (current) cleanup = fn(current);
  };
  check();
  const off = subscribe(check);
  return () => {
    off();
    if (typeof cleanup === "function") cleanup();
  };
}
