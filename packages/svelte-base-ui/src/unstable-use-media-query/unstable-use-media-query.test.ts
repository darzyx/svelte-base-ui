import { describe, expect, it } from 'vitest';
import { useMediaQuery } from './index.js';

describe('useMediaQuery', () => {
  it('returns a reactive handle with boolean current value', () => {
    const mq = useMediaQuery('(min-width: 1px)');
    expect(typeof mq.current).toBe('boolean');
  });
});
