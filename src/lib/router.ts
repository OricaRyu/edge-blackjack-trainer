import { useSyncExternalStore } from 'react';

const get = () => window.location.hash.replace(/^#/, '') || '/';
const sub = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};

export const useRoute = () => useSyncExternalStore(sub, get, get);
export const navigate = (to: string) => {
  window.location.hash = to;
};
