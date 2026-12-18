<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { Menu, type MenuRadioGroupProps } from '../index.js';
  import { ContextMenu } from '../../context-menu/index.js';

  type Sort = 'name' | 'date';

  const sort = 'name' as Sort;
  let groupRef: HTMLDivElement | null = $state(null);

  // @ts-expect-error defaultValue must match the explicit group value type
  const invalidDefaultProps: MenuRadioGroupProps<Sort> = { defaultValue: 'other' };
  void invalidDefaultProps;
</script>

<Menu.RadioGroup bind:ref={groupRef} value={sort} />

<Menu.RadioGroup
  value={sort}
  onValueChange={(value) => {
    expectType<Sort, typeof value>(value);
    // @ts-expect-error value must match the inferred group value type
    const invalid: 'other' = value;
    void invalid;
  }}
/>

<Menu.RadioGroup
  defaultValue={'name' as const}
  onValueChange={(value) => {
    expectType<'name', typeof value>(value);
  }}
/>

<ContextMenu.RadioGroup
  value={sort}
  onValueChange={(value) => {
    expectType<Sort, typeof value>(value);
  }}
/>

<Menu.RadioGroup
  onValueChange={(value) => {
    expectType<any, typeof value>(value);
  }}
/>
