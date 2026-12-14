import { afterEach } from 'vitest';
import { resetAnimationFrameScheduler } from '../utils/animationFrame.svelte.js';
import { clearLoggedMessages } from '../utils/log.js';

afterEach(() => {
  document.body.innerHTML = '';
  clearLoggedMessages();
  resetAnimationFrameScheduler();
});
