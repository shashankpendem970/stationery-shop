import { useEffect } from 'react';

/**
 * Marks the current route with <meta name="robots" content="noindex, nofollow">
 * while mounted, restoring the previous value on unmount.
 */
export function useNoIndex() {
  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const created = !meta;
    const prevContent = meta?.content ?? '';

    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = 'noindex, nofollow';

    return () => {
      if (!meta) return;
      if (created) {
        meta.remove();
      } else {
        meta.content = prevContent;
      }
    };
  }, []);
}
