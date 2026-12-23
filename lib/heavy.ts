let stopCurrent: (() => void) | null = null;

/** Hanya satu prototype berat yang berjalan. Yang baru mulai menghentikan yang sebelumnya. */
export function takeTurn(stop: () => void): void {
  if (stopCurrent !== stop) stopCurrent?.();
  stopCurrent = stop;
}
