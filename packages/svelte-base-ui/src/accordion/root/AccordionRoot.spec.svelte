<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { Accordion, type AccordionRootProps } from '../index.js';

  const stringValues = ['a'];
  let boundStringValues = $state(['a']);
  const nullableValues: (string | null)[] = ['a', null];

  const explicitValueProps: AccordionRootProps<'a' | 'b'> = {
    value: ['a'],
  };

  const explicitChangeProps: AccordionRootProps<'a' | 'b'> = {
    onValueChange: (value) => {
      expectType<('a' | 'b')[], typeof value>(value);
    },
  };

  const explicitNullableProps: AccordionRootProps<string | null> = {
    value: nullableValues,
    onValueChange: (value) => {
      expectType<(string | null)[], typeof value>(value);
    },
  };

  const invalidExplicitValueProps: AccordionRootProps<'a' | 'b'> = {
    // @ts-expect-error value must match explicit generic type
    value: ['c'],
  };
  void invalidExplicitValueProps;

  type AccordionChangeHandler = NonNullable<AccordionRootProps<'a'>['onValueChange']>;
  type AccordionDefaultChangeHandler = NonNullable<AccordionRootProps['onValueChange']>;

  const handleValueChange: AccordionChangeHandler = (value) => {
    expectType<'a'[], typeof value>(value);
  };

  const explicitSingleValueProps: AccordionRootProps<'a'> = {
    onValueChange: handleValueChange,
  };

  const handleDefaultValueChange: AccordionDefaultChangeHandler = (value) => {
    expectType<any[], typeof value>(value);
  };

  export function assertWrapperProps<Value>(
    props: AccordionRootProps<Value>,
  ): AccordionRootProps<Value> {
    return props;
  }
</script>

<Accordion.Root
  value={stringValues}
  onValueChange={(value) => {
    expectType<string[], typeof value>(value);
  }}
/>

<Accordion.Root
  bind:value={boundStringValues}
  onValueChange={(value) => {
    expectType<string[], typeof value>(value);
  }}
/>

<Accordion.Root
  defaultValue={[1]}
  onValueChange={(value) => {
    expectType<number[], typeof value>(value);
  }}
/>

<Accordion.Root {...explicitValueProps} />

<Accordion.Root {...explicitChangeProps} />

<Accordion.Root {...explicitNullableProps} />

<Accordion.Root
  value={nullableValues}
  onValueChange={(value) => {
    expectType<(string | null)[], typeof value>(value);
  }}
/>

<Accordion.Root
  onValueChange={(value) => {
    // Backward-compatible default: no explicit generic keeps permissive `any[]`.
    expectType<any[], typeof value>(value);
  }}
/>

<Accordion.Root {...explicitSingleValueProps} />

<Accordion.Root onValueChange={handleDefaultValueChange} />
