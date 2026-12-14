import { lowerUserAgent } from './shared.js';

export const webkit =
  typeof CSS !== 'undefined' && !!CSS.supports?.('-webkit-backdrop-filter:none');

export const gecko = !webkit && lowerUserAgent.includes('firefox');

export const blink = !webkit && lowerUserAgent.includes('chrom');
