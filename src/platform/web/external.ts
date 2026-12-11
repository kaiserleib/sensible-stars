/** A keyboard is plausible: a browser on a device whose main pointer isn't a finger. */
export function likelyHasKeyboard(native: boolean, g: unknown = globalThis): boolean {
  if (native) return false;
  const mm = (g as { matchMedia?: (q: string) => { matches: boolean } }).matchMedia;
  try {
    return typeof mm !== 'function' || !mm.call(g, '(pointer: coarse)').matches;
  } catch {
    return true;
  }
}

/** Opens `url` outside the game: a new tab on the web, the system browser from the apps. */
export function openExternal(url: string, g: unknown = globalThis): void {
  const open = (g as { open?: (u: string, target: string, features: string) => unknown }).open;
  try {
    if (typeof open === 'function') open.call(g, url, '_blank', 'noopener');
  } catch (e) {
    console.warn('Could not open', url, e);
  }
}

export type ShareOutcome = 'shared' | 'cancelled' | 'unavailable';

interface ShellBridge {
  isPluginAvailable?: (name: string) => boolean;
  nativePromise?: (plugin: string, method: string, options: unknown) => Promise<unknown>;
}

/**
 * Android's web view has no `navigator.share`, so the Android shell carries a small
 * plugin of its own (`ShareFilePlugin.java`) that writes the text to the app's cache and
 * opens the system share sheet on it. Reached through the bridge the shell injects, so
 * the web build loads no Capacitor code for it. Android does not say whether the sheet
 * was used or closed: it reports 'shared' once the sheet is up.
 */
async function shareThroughShell(name: string, text: string, g: unknown): Promise<ShareOutcome> {
  const cap = (g as { Capacitor?: ShellBridge }).Capacitor;
  try {
    if (typeof cap?.nativePromise !== 'function' || !cap.isPluginAvailable?.('ShareFile')) {
      return 'unavailable';
    }
    await cap.nativePromise('ShareFile', 'share', { name, text });
    return 'shared';
  } catch {
    return 'unavailable';
  }
}

interface ShareNavigator {
  canShare?: (data: { files: File[] }) => boolean;
  share?: (data: { files: File[] }) => Promise<void>;
}

/**
 * Hands `text` to the system share sheet as a file called `name` (Save to Files, AirDrop,
 * Mail: wherever the person sends it). The apps use this where a browser would download:
 * a web view has nowhere to download to. Call it inside the tap that asked for it.
 */
export async function shareTextFile(
  name: string,
  text: string,
  g: unknown = globalThis,
): Promise<ShareOutcome> {
  const nav = (g as { navigator?: ShareNavigator }).navigator;
  if (typeof nav?.share !== 'function' || typeof File !== 'function') {
    return shareThroughShell(name, text, g);
  }
  try {
    const files = [new File([text], name, { type: 'text/plain' })];
    if (typeof nav.canShare === 'function' && !nav.canShare({ files })) return 'unavailable';
    await nav.share({ files });
    return 'shared';
  } catch (e) {
    // Closing the sheet without choosing anything rejects with AbortError.
    return (e as { name?: string } | null)?.name === 'AbortError' ? 'cancelled' : 'unavailable';
  }
}
