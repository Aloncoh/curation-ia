/** Simulation minimale de Worklets pour Jest : le rappel s'exécute tout de suite. */
export function scheduleOnRN<A extends unknown[]>(fonction: (...args: A) => unknown, ...args: A): void {
  fonction(...args);
}
