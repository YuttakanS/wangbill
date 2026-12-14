"use client";

import { useSyncExternalStore } from "react";
import { listSubscriptions, subscribeSubscriptions } from "./storage";
import type { Subscription } from "./types";

const EMPTY: Subscription[] = [];

export function useSubscriptions(): Subscription[] {
  return useSyncExternalStore(
    subscribeSubscriptions,
    () => listSubscriptions(),
    () => EMPTY,
  );
}
