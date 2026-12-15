<script lang="ts" generics="Value = any">
  import type { Component } from 'svelte';
  import { expectType } from '../../test/expectType.js';
  import { NavigationMenu, type NavigationMenuRootProps } from '../index.js';

  let wrapperProps: NavigationMenuRootProps<Value> = $props();

  const stringValue = 'item-1';
  const nullableValue: string | null = 'item-1';

  type NavigationMenuRootExports = { close(): void; unmount(): void };
  const TypedRootAB: Component<
    NavigationMenuRootProps<'a' | 'b'>,
    NavigationMenuRootExports
  > = NavigationMenu.Root;
  const TypedRootNullable: Component<
    NavigationMenuRootProps<string | null>,
    NavigationMenuRootExports
  > = NavigationMenu.Root;
  const TypedRootA: Component<
    NavigationMenuRootProps<'a'>,
    NavigationMenuRootExports
  > = NavigationMenu.Root;

  const invalidValueProps: NavigationMenuRootProps<'a' | 'b'> = {
    // @ts-expect-error value must match explicit generic type
    value: 'c',
  };
  void invalidValueProps;

  type NavigationMenuChangeHandler = NonNullable<NavigationMenuRootProps<'a'>['onValueChange']>;
  type NavigationMenuDefaultChangeHandler = NonNullable<NavigationMenuRootProps['onValueChange']>;

  const handleValueChange: NavigationMenuChangeHandler = (value) => {
    expectType<'a' | null, typeof value>(value);
  };

  const handleDefaultValueChange: NavigationMenuDefaultChangeHandler = (value) => {
    expectType<any, typeof value>(value);
  };
</script>

<NavigationMenu.Root
  value={stringValue}
  onValueChange={(value) => {
    expectType<string | null, typeof value>(value);
  }}
/>

<NavigationMenu.Root
  defaultValue={1}
  onValueChange={(value) => {
    expectType<number | null, typeof value>(value);
  }}
/>

<TypedRootAB value="a" />

<TypedRootAB
  onValueChange={(value) => {
    expectType<'a' | 'b' | null, typeof value>(value);
  }}
/>

<TypedRootNullable
  value={nullableValue}
  onValueChange={(value) => {
    expectType<string | null, typeof value>(value);
  }}
/>

<NavigationMenu.Root
  onValueChange={(value) => {
    // Backward-compatible default: no explicit generic keeps permissive `any`.
    expectType<any, typeof value>(value);
  }}
/>

<TypedRootA onValueChange={handleValueChange} />

<NavigationMenu.Root onValueChange={handleDefaultValueChange} />

<NavigationMenu.Root {...wrapperProps} />
