// The Android app's voice: the system speaks each phrase into a file, which the game then plays itself. In a browser there is none, and the browser's own voice is used.
interface Bridge { say(id: number, text: string): void }
const w = window as unknown as { CabinaVoice?: Bridge; cabinaVoice?: (id: number, ok: boolean) => void };
const waiting = new Map<number, (ok: boolean) => void>(); let last = 0;
if (w.CabinaVoice) w.cabinaVoice = (id, ok) => { waiting.get(id)?.(ok); waiting.delete(id); };
/** Up to 40 phrases, one file each, used in turn. */
export const nativeVoice = w.CabinaVoice && ((text: string) => new Promise<ArrayBuffer>((res, rej) => {
  const id = last = last % 40 + 1, t = setTimeout(() => { waiting.delete(id); rej(new Error('no voice')); }, 15000);
  waiting.set(id, ok => { clearTimeout(t); if (ok) fetch(`voice/${id}.wav`, { cache: 'no-store' }).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('no file'))).then(res, rej); else rej(new Error('no voice')); });
  w.CabinaVoice!.say(id, text);
}));
