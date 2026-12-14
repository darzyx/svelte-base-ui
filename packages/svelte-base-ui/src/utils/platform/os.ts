import { lowerUserAgent, lowerPlatform, maxTouchPoints } from './shared.js';

export const ios =
  /^i(os$|p)/.test(lowerPlatform) || (lowerPlatform === 'macintel' && maxTouchPoints > 1);

const ANDROID_STRING = 'android';
export const android = lowerPlatform === ANDROID_STRING || lowerUserAgent.includes(ANDROID_STRING);

export const mac = !ios && lowerPlatform.startsWith('mac');

export const windows = lowerPlatform.startsWith('win');

export const linux = !android && /^(linux|chrome os)/.test(lowerPlatform);

export const apple = mac || ios;
