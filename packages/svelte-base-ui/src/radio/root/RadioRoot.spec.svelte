<script lang="ts">
  import type { Component } from 'svelte';
  import { Radio, type RadioRootProps } from '../index.js';

  const value = 'a';

  const RadioRootNullable: Component<RadioRootProps<string | null>> = Radio.Root;

  const explicitNullableProps: RadioRootProps<string | null> = { value: null };
  void explicitNullableProps;

  // @ts-expect-error value must match explicit generic type
  const invalidExplicitProps: RadioRootProps<'a' | 'b'> = { value: 'c' };
  void invalidExplicitProps;
</script>

<Radio.Root {value} />
<Radio.Root value={1} />
<Radio.Root value={null} />

<RadioRootNullable value={null} />
