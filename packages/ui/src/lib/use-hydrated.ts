"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;
const clientReady = () => true;
const serverReady = () => false;

/** Expose editable controls once the client can handle their first interaction. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, clientReady, serverReady);
}
