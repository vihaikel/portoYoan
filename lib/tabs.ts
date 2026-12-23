import type { Project } from '../content/projects.ts';

export type TabId = 'deskripsi' | 'tampilan' | 'trial';

export function projectTabs(project: Project): readonly TabId[] {
  const tabs: TabId[] = ['deskripsi'];
  if (project.images.length > 0) tabs.push('tampilan');
  if (project.demo) tabs.push('trial');
  return tabs;
}

/** Tab tujuan untuk tombol keyboard, atau null jika tombolnya bukan untuk tab. */
export function tabAfterKey(tabs: readonly TabId[], current: TabId, key: string): TabId | null {
  const at = tabs.indexOf(current);
  const last = tabs.length - 1;
  switch (key) {
    case 'ArrowRight': return tabs[at === last ? 0 : at + 1];
    case 'ArrowLeft': return tabs[at === 0 ? last : at - 1];
    case 'Home': return tabs[0];
    case 'End': return tabs[last];
    default: return null;
  }
}
