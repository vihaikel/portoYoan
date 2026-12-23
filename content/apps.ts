import type { WindowId } from '../lib/windows.ts';
import { PROFILE } from './profile.ts';

/** Isi bagian Apps di menu dan di File Explorer. Yang tanpa href membuka jendela. */
export const APPS: readonly ({ id: 'linkedin' | 'github' | 'email'; name: string } & ({ href: string } | { opens: WindowId }))[] = [
  { id: 'linkedin', name: 'LinkedIn', href: PROFILE.linkedin },
  { id: 'github', name: 'GitHub', href: PROFILE.github },
  { id: 'email', name: 'Email', opens: 'email' },
];
