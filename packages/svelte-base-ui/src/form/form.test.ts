import { describe } from 'vitest';
import { Form } from './index.js';
import { describeConformance } from '../test/describeConformance.js';

describe('<Form />', () => {
  describeConformance(Form, () => ({
    refInstanceof: HTMLFormElement,
  }));
});
