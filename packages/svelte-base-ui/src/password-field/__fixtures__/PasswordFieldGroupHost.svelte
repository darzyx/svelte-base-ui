<script lang="ts">
  import { PasswordFieldPreview as PasswordField } from '../index.js';
  import { Field } from '../../field/index.js';

  let {
    scenario = 'revealed-state',
  }: {
    scenario?: 'revealed-state' | 'root-disabled' | 'field-disabled' | 'field-state';
  } = $props();
</script>

{#if scenario === 'revealed-state'}
  <PasswordField.Root defaultRevealed>
    <PasswordField.Group
      data-testid="group"
      class={(state) => (state.revealed ? 'revealed' : 'hidden')}
    >
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Group>
  </PasswordField.Root>
{:else if scenario === 'root-disabled'}
  <PasswordField.Root disabled>
    <PasswordField.Group data-testid="group">
      <PasswordField.Input />
    </PasswordField.Group>
  </PasswordField.Root>
{:else if scenario === 'field-disabled'}
  <Field.Root disabled>
    <PasswordField.Root>
      <PasswordField.Group data-testid="group">
        <PasswordField.Input />
      </PasswordField.Group>
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-state'}
  <Field.Root invalid>
    <PasswordField.Root>
      <PasswordField.Group data-testid="group">
        <PasswordField.Input />
        <PasswordField.Toggle />
      </PasswordField.Group>
    </PasswordField.Root>
  </Field.Root>
{/if}
