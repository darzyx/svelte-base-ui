<script lang="ts">
  import { PasswordFieldPreview as PasswordField } from '../index.js';

  let {
    scenario = 'basic',
    rootDisabled = false,
    toggleDisabled = false,
    match,
    onRenderCalled,
  }: {
    scenario?:
      | 'basic'
      | 'aria-hidden'
      | 'inside-toggle-disabled'
      | 'outside-toggle-disabled'
      | 'match'
      | 'match-lazy-render'
      | 'browser-starting-style'
      | 'browser-ending-style';
    rootDisabled?: boolean;
    toggleDisabled?: boolean;
    match?: 'on' | 'off';
    onRenderCalled?: () => void;
  } = $props();

  const animationStyle = `
    @keyframes pw-indicator-test-anim {
      to {
        opacity: 0;
      }
    }

    .animation-test-indicator[data-ending-style] {
      animation: pw-indicator-test-anim 1ms;
    }
  `;
</script>

{#if scenario === 'aria-hidden'}
  <PasswordField.Root defaultRevealed>
    <PasswordField.ToggleIndicator data-testid="indicator" />
  </PasswordField.Root>
{:else if scenario === 'basic'}
  <PasswordField.Root>
    <PasswordField.Toggle />
    <PasswordField.ToggleIndicator data-testid="indicator" />
  </PasswordField.Root>
{:else if scenario === 'inside-toggle-disabled'}
  <PasswordField.Root disabled={rootDisabled}>
    <PasswordField.Toggle disabled={toggleDisabled}>
      <PasswordField.ToggleIndicator
        data-testid="indicator"
        class={(state) => (state.disabled ? 'disabled' : 'enabled')}
      />
    </PasswordField.Toggle>
  </PasswordField.Root>
{:else if scenario === 'outside-toggle-disabled'}
  <PasswordField.Root disabled={rootDisabled}>
    <PasswordField.ToggleIndicator data-testid="indicator" />
  </PasswordField.Root>
{:else if scenario === 'match'}
  <PasswordField.Root>
    <PasswordField.Toggle />
    <PasswordField.ToggleIndicator data-testid="indicator" {match} />
  </PasswordField.Root>
{:else if scenario === 'match-lazy-render'}
  <PasswordField.Root>
    <PasswordField.Input />
    <PasswordField.ToggleIndicator match="on">
      {#snippet render(props)}
        {@const _ = onRenderCalled?.()}
        <span {...props} data-testid="indicator"></span>
      {/snippet}
    </PasswordField.ToggleIndicator>
  </PasswordField.Root>
{:else if scenario === 'browser-starting-style'}
  <PasswordField.Root>
    <PasswordField.Toggle />
    <PasswordField.ToggleIndicator data-testid="indicator" match="on" />
  </PasswordField.Root>
{:else if scenario === 'browser-ending-style'}
  <div>
    {@html `<style>${animationStyle}</style>`}
    <PasswordField.Root defaultRevealed>
      <PasswordField.Toggle />
      <PasswordField.ToggleIndicator
        class="animation-test-indicator"
        data-testid="indicator"
        match="on"
      />
    </PasswordField.Root>
  </div>
{/if}
