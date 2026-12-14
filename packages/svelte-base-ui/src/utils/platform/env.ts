import { lowerUserAgent } from './shared.js';

export const jsdom = /jsdom|happydom/.test(lowerUserAgent);
