import { Image } from 'react-native';

// Share in-flight requests across screens; let the native image cache own files.
const pending = new Map<string, Promise<boolean>>();

export function warmImageCache(uris: string[]) {
  let cancelled = false;
  const queue = [...new Set(uris)].slice(0, 6);
  const run = async () => {
    const cached = await Image.queryCache(queue).catch(() => ({} as Record<string, string>));
    for (const uri of queue) {
      if (cancelled) return;
      if (cached[uri]) continue;
      let request = pending.get(uri);
      if (!request) {
        request = Image.prefetch(uri).catch(() => false).finally(() => pending.delete(uri));
        pending.set(uri, request);
      }
      await request;
    }
  };
  void run();
  return () => { cancelled = true; };
}
