// Several accounts of the same card (CC-MULTI-01): keys are 'summit', 'summit#2', 'summit#3'…
// The first account keeps the plain card id, so data saved before this feature still works.

export function baseCardId(key: string): string {
  return key.split('#')[0];
}

/** 1 for 'summit', 2 for 'summit#2'. */
export function instanceNumber(key: string): number {
  const n = Number(key.split('#')[1]);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

/** The next free key for another account of `base`. */
export function nextInstanceKey(keys: string[], base: string): string {
  const used = keys.filter((k) => baseCardId(k) === base).map(instanceNumber);
  if (used.length === 0) return base;
  return `${base}#${Math.max(...used) + 1}`;
}
