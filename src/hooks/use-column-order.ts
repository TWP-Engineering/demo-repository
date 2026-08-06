"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function notifyListeners() {
  for (const listener of listeners) listener();
}

const snapshotCache = new Map<string, { raw: string | null; defaultOrderKey: string; order: string[] }>();

// Inserts columns from defaultOrder that are missing from `known` back in
// at their original relative position, rather than always at the end -
// otherwise a newly added column silently lands off-screen for anyone
// with a previously saved order.
function mergeWithDefaultOrder<T extends string>(known: T[], defaultOrder: T[]): T[] {
  const result = [...known];

  for (const key of defaultOrder) {
    if (result.includes(key)) continue;

    const defaultIndex = defaultOrder.indexOf(key);
    let insertBeforeIndex = result.length;
    for (let i = defaultIndex + 1; i < defaultOrder.length; i++) {
      const anchorIndex = result.indexOf(defaultOrder[i]);
      if (anchorIndex !== -1) {
        insertBeforeIndex = anchorIndex;
        break;
      }
    }
    result.splice(insertBeforeIndex, 0, key);
  }

  return result;
}

function getSnapshot<T extends string>(storageKey: string, defaultOrder: T[]): T[] {
  const raw = window.localStorage.getItem(storageKey);
  // Included in the cache key so a code change to defaultOrder (columns
  // added/renamed/removed) invalidates any snapshot computed under the old
  // shape, even though the underlying localStorage string hasn't changed.
  const defaultOrderKey = defaultOrder.join(",");
  const cached = snapshotCache.get(storageKey);
  if (cached && cached.raw === raw && cached.defaultOrderKey === defaultOrderKey) {
    return cached.order as T[];
  }

  let order = defaultOrder;
  if (raw) {
    try {
      const parsed: string[] = JSON.parse(raw);
      const known = parsed.filter((key): key is T => defaultOrder.includes(key as T));
      order = mergeWithDefaultOrder(known, defaultOrder);
    } catch {
      order = defaultOrder;
    }
  }

  snapshotCache.set(storageKey, { raw, defaultOrderKey, order });
  return order;
}

export function useColumnOrder<T extends string>(storageKey: string, defaultOrder: T[]) {
  const order = useSyncExternalStore(
    subscribe,
    () => getSnapshot(storageKey, defaultOrder),
    () => defaultOrder
  );

  function moveColumn(from: T, to: T) {
    if (from === to) return;

    const fromIndex = order.indexOf(from);
    const toIndex = order.indexOf(to);
    if (fromIndex === -1 || toIndex === -1) return;

    const next = [...order];
    next.splice(fromIndex, 1);
    next.splice(toIndex, 0, from);
    window.localStorage.setItem(storageKey, JSON.stringify(next));
    notifyListeners();
  }

  return { order, moveColumn };
}
