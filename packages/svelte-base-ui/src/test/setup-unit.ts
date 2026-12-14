import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/svelte';
import { afterEach } from 'vitest';
import { resetAnimationFrameScheduler } from '../utils/animationFrame.svelte.js';
import { clearLoggedMessages } from '../utils/log.js';

if (typeof window !== 'undefined' && window?.navigator?.userAgent?.includes('jsdom')) {
  globalThis.requestAnimationFrame = (cb) => {
    setTimeout(() => cb(0), 0);
    return 0;
  };
}

afterEach(() => {
  cleanup();
  clearLoggedMessages();
  resetAnimationFrameScheduler();
});
