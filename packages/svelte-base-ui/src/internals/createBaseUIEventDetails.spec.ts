import { expectType } from '../test/expectType.js';
import { createGenericEventDetails } from './createBaseUIEventDetails.js';
import { REASONS } from './reasons.js';

const incrementDetails = createGenericEventDetails(REASONS.incrementPress);
expectType<typeof REASONS.incrementPress, typeof incrementDetails.reason>(incrementDetails.reason);

const keyboardDetails = createGenericEventDetails(REASONS.keyboard);
expectType<typeof REASONS.keyboard, typeof keyboardDetails.reason>(keyboardDetails.reason);

// @ts-expect-error reason must exist in REASONS
createGenericEventDetails('invalid-reason');
