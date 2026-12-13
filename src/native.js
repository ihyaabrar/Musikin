// Android glue: system bars, the back button, haptics, the share sheet, Custom Tabs and files.
// Every call is guarded so the dev server (npm run dev) still loads without the native layer.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { Browser } from '@capacitor/browser';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

export const isNative = Capacitor.isNativePlatform();

// Status and navigation bar icons follow the app theme, not only the system one.
export function setBars(theme) {
  if (!isNative) return;
  SystemBars.setStyle({ style: theme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
}

// A short tick for taps that change something (like, play, long-press, drop).
export function tick(strong = false) {
  if (!isNative) return;
  Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
}

// Android's back button or gesture. `handler` returns true when it used the press;
// otherwise the app goes to the background and the music keeps playing.
export function onBack(handler) {
  if (!isNative) return;
  App.addListener('backButton', () => { if (!handler()) App.minimizeApp(); });
}

// The system share sheet. Resolves false only when sharing failed, not when it was cancelled.
export async function share({ title, text, url }) {
  try {
    await Share.share({ title, text, url, dialogTitle: 'Share' });
    return true;
  } catch (err) {
    return /cancel/i.test(err?.message || '');
  }
}

// Web pages (Audius links) open in a Custom Tab over the app, not inside it.
export function openUrl(url) {
  if (isNative) Browser.open({ url }).catch(() => window.open(url, '_blank'));
  else window.open(url, '_blank', 'noopener');
}

// Writes the backup to Documents/Musikin and returns the shown path.
export async function saveTextFile(name, text) {
  await Filesystem.writeFile({ path: `Musikin/${name}`, data: text, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
  return `Documents/Musikin/${name}`;
}

export async function appVersion() {
  if (!isNative) return null;
  try { return (await App.getInfo()).version; } catch { return null; }
}
