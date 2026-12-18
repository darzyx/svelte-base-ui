<script lang="ts">
  import { PasswordFieldPreview as PasswordField } from '../index.js';
  import type { BaseUIEvent } from '../../types/index.js';

  let {
    scenario = 'basic',
    disabled = false,
    onClick,
  }: {
    scenario?:
      | 'basic'
      | 'untyped-submit-type'
      | 'disabled'
      | 'non-native'
      | 'non-native-disabled'
      | 'prevent-handler'
      | 'consumer-onclick'
      | 'browser-focus-input'
      | 'browser-focus-default';
    disabled?: boolean;
    onClick?: (event: BaseUIEvent<MouseEvent>) => void;
  } = $props();

  const submitProps = { type: 'submit' } as Record<string, any>;
</script>

{#if scenario === 'basic'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'browser-focus-default'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.Toggle>Toggle</PasswordField.Toggle>
  </PasswordField.Root>
{:else if scenario === 'browser-focus-input'}
  <PasswordField.Root>
    <PasswordField.Input defaultValue="hunter2" />
    <PasswordField.Toggle>Toggle</PasswordField.Toggle>
  </PasswordField.Root>
{:else if scenario === 'untyped-submit-type'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.Toggle {...submitProps} />
  </PasswordField.Root>
{:else if scenario === 'disabled'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.Toggle disabled={disabled || true} />
  </PasswordField.Root>
{:else if scenario === 'non-native'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.Toggle nativeButton={false}>
      {#snippet render(props)}
        <span {...props}></span>
      {/snippet}
    </PasswordField.Toggle>
  </PasswordField.Root>
{:else if scenario === 'non-native-disabled'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.Toggle nativeButton={false} disabled>
      {#snippet render(props)}
        <span {...props}></span>
      {/snippet}
    </PasswordField.Toggle>
  </PasswordField.Root>
{:else if scenario === 'prevent-handler'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.Toggle onclick={(event) => event.preventBaseUIHandler()} />
  </PasswordField.Root>
{:else if scenario === 'consumer-onclick'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.Toggle onclick={onClick} />
  </PasswordField.Root>
{/if}
