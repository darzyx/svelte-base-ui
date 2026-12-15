<script lang="ts">
  import type { Component } from 'svelte';
  import { expectType } from '../test/expectType.js';
  import { Form, type FormActions, type FormProps } from './index.js';

  interface Values {
    name: string;
    age: number;
  }

  const TypedForm: Component<FormProps<Values>, FormActions> = Form;

  type TypedFormSubmit = NonNullable<FormProps<Values>['onFormSubmit']>;
  const handleTypedSubmit: TypedFormSubmit = (values) => {
    expectType<string, typeof values.name>(values.name);
    expectType<number, typeof values.age>(values.age);
    // @ts-expect-error email does not exist on Values
    values.email.startsWith('a');
  };
</script>

<TypedForm
  onFormSubmit={(values) => {
    expectType<string, typeof values.name>(values.name);
    expectType<number, typeof values.age>(values.age);
    // @ts-expect-error email does not exist on Values
    values.email.startsWith('a');
  }}
/>

<Form onFormSubmit={handleTypedSubmit} />

<!-- `Form` exposes the native `<form>` props in its `render` snippet. -->
<Form>
  {#snippet render(props)}
    {@const _checkNovalidate = expectType<boolean | null | undefined, typeof props.novalidate>(
      props.novalidate,
    )}
    <form {...props}></form>
  {/snippet}
</Form>
