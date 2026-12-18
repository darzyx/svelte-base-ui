<script lang="ts">
  import { PasswordFieldPreview as PasswordField } from '../index.js';
  import { Field } from '../../field/index.js';
  import { Fieldset } from '../../fieldset/index.js';
  import { Portal } from '../../internals/portal/index.js';
  import { REASONS } from '../../internals/reasons.js';
  import type { PasswordFieldRootChangeEventDetails } from '../types.js';

  let {
    scenario = 'basic',
    defaultRevealed = false,
    revealedProp = false,
    disabled = false,
    id = 'first',
    formAttr = 'a',
    showInput = false,
    showLateForm = false,
    portalContainer,
    onRevealedChange,
    onReset,
    onSubmit,
    cancelSubmit = false,
    stopSubmitPropagation = false,
    onApplyReveal,
    onChanges,
    browserTrigger = 'submit-button',
    browserUpdateOnSubmit = false,
    browserControlled = false,
  }: {
    scenario?:
      | 'basic'
      | 'default-revealed'
      | 'controlled-prop'
      | 'controlled-locked'
      | 'bind-revealed'
      | 'disabled'
      | 'id-prop'
      | 'fieldset-disabled'
      | 'field-disabled'
      | 'field-ssr'
      | 'field-explicit-id'
      | 'form-reset'
      | 'form-reset-cancel'
      | 'form-reset-handler'
      | 'form-reset-controlled'
      | 'form-attr-change'
      | 'form-late-mount'
      | 'form-portal-shadow'
      | 'form-submit'
      | 'form-submit-cancel'
      | 'form-submit-stop-prop'
      | 'form-late-input'
      | 'form-deferred-render-input'
      | 'form-portal-shadow-submit'
      | 'form-reset-then-submit'
      | 'form-controlled-already-matches'
      | 'form-uncontrolled-reset-noop'
      | 'form-toggle-then-submit'
      | 'form-controlled-ignore-reset-then-submit'
      | 'form-controlled-pending-reveal-submit'
      | 'form-portal-moved-into-form'
      | 'browser-submission';
    defaultRevealed?: boolean;
    revealedProp?: boolean;
    disabled?: boolean;
    id?: string;
    formAttr?: string;
    showInput?: boolean;
    showLateForm?: boolean;
    portalContainer?: HTMLElement | ShadowRoot | null;
    onRevealedChange?: (revealed: boolean, details: PasswordFieldRootChangeEventDetails) => void;
    onReset?: (event: Event) => void;
    onSubmit?: (event: SubmitEvent) => void;
    cancelSubmit?: boolean;
    stopSubmitPropagation?: boolean;
    onApplyReveal?: (fn: () => void) => void;
    onChanges?: (entry: string) => void;
    browserTrigger?: 'submit-button' | 'request-submit' | 'submit-method';
    browserUpdateOnSubmit?: boolean;
    browserControlled?: boolean;
  } = $props();

  let boundRevealed = $state(false);
  let controlledRevealed = $state(false);
  let browserRevealed = $state(true);
  let submitCount = $state(0);
  let browserFormEl = $state<HTMLFormElement | null>(null);
  let movedFormEl = $state<HTMLFormElement | null>(null);
  const detachedPortalContainer =
    typeof document !== 'undefined' ? document.createElement('div') : null;

  $effect.pre(() => {
    if (scenario === 'form-portal-moved-into-form' && movedFormEl && detachedPortalContainer) {
      // eslint-disable-next-line svelte/no-dom-manipulating
      movedFormEl.appendChild(detachedPortalContainer);
      return () => {
        detachedPortalContainer.remove();
      };
    }
    return undefined;
  });

  function preventSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (stopSubmitPropagation) {
      event.stopPropagation();
    }
    onSubmit?.(event);
  }
</script>

{#if scenario === 'basic'}
  <PasswordField.Root {onRevealedChange}>
    <PasswordField.Input />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'default-revealed'}
  <PasswordField.Root defaultRevealed={defaultRevealed || true} {onRevealedChange}>
    <PasswordField.Input />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'controlled-prop'}
  <PasswordField.Root bind:revealed={() => revealedProp, () => {}} {onRevealedChange}>
    <PasswordField.Input />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'controlled-locked'}
  <PasswordField.Root bind:revealed={() => false, () => {}} {onRevealedChange}>
    <PasswordField.Input />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'bind-revealed'}
  <PasswordField.Root bind:revealed={boundRevealed} {onRevealedChange}>
    <PasswordField.Input />
    <PasswordField.Toggle />
  </PasswordField.Root>
  <output data-testid="bound-revealed">{String(boundRevealed)}</output>
{:else if scenario === 'disabled'}
  <PasswordField.Root disabled={disabled || true} {onRevealedChange}>
    <PasswordField.Input />
    <PasswordField.Toggle nativeButton={false}>
      {#snippet render(props)}
        <span {...props}></span>
      {/snippet}
    </PasswordField.Toggle>
  </PasswordField.Root>
{:else if scenario === 'id-prop'}
  <PasswordField.Root {id}>
    <PasswordField.Group data-testid="group">
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Group>
  </PasswordField.Root>
{:else if scenario === 'fieldset-disabled'}
  <Fieldset.Root disabled>
    <PasswordField.Root {onRevealedChange}>
      <PasswordField.Input />
      <PasswordField.Toggle nativeButton={false}>
        {#snippet render(props)}
          <span {...props}></span>
        {/snippet}
      </PasswordField.Toggle>
    </PasswordField.Root>
  </Fieldset.Root>
{:else if scenario === 'field-disabled'}
  <Field.Root disabled>
    <PasswordField.Root>
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-ssr'}
  <Field.Root>
    <Field.Label>Password</Field.Label>
    <PasswordField.Root>
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'field-explicit-id'}
  <Field.Root>
    <Field.Label>Password</Field.Label>
    <PasswordField.Root id="password">
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </Field.Root>
{:else if scenario === 'form-reset'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root {defaultRevealed} {onRevealedChange}>
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-reset-cancel'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root
      onRevealedChange={(_revealed, eventDetails) => {
        if (eventDetails.reason === REASONS.formReset) {
          eventDetails.cancel();
        }
      }}
    >
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-reset-handler'}
  <form onreset={onReset}>
    <PasswordField.Root {onRevealedChange}>
      <PasswordField.Input defaultValue="hunter" />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-reset-controlled'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root
      bind:revealed={() => controlledRevealed, () => {}}
      onRevealedChange={(next) => {
        controlledRevealed = next;
      }}
    >
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-attr-change'}
  <form id="a" onsubmit={preventSubmit}></form>
  <form id="b" onsubmit={preventSubmit}></form>
  <PasswordField.Root {defaultRevealed}>
    <PasswordField.Input form={formAttr} />
    <PasswordField.Toggle />
  </PasswordField.Root>
{:else if scenario === 'form-late-mount'}
  <PasswordField.Root>
    <PasswordField.Input form="late" />
    <PasswordField.Toggle />
  </PasswordField.Root>
  {#if showLateForm}
    <form id="late"></form>
  {/if}
{:else if scenario === 'form-portal-shadow'}
  <PasswordField.Root>
    <Portal container={portalContainer}>
      <form onsubmit={preventSubmit}>
        <PasswordField.Input />
        <PasswordField.Toggle />
      </form>
    </Portal>
  </PasswordField.Root>
{:else if scenario === 'form-submit'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root defaultRevealed {onRevealedChange}>
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-submit-cancel'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root
      defaultRevealed
      onRevealedChange={(_revealed, eventDetails) => {
        if (eventDetails.reason === REASONS.formSubmit) {
          eventDetails.cancel();
        }
      }}
    >
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-submit-stop-prop'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root defaultRevealed>
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-late-input'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root>
      {#if showInput}
        <PasswordField.Input />
      {/if}
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-deferred-render-input'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root>
      <PasswordField.Input>
        {#snippet render(props)}
          {#if showInput}
            <input {...props} />
          {/if}
        {/snippet}
      </PasswordField.Input>
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-portal-shadow-submit'}
  <PasswordField.Root defaultRevealed>
    <Portal container={portalContainer}>
      <form onsubmit={preventSubmit}>
        <PasswordField.Input />
      </form>
    </Portal>
  </PasswordField.Root>
{:else if scenario === 'form-reset-then-submit'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root
      defaultRevealed
      onRevealedChange={(nextRevealed, eventDetails) => {
        onChanges?.(`${nextRevealed} ${eventDetails.reason}`);
        if (cancelSubmit && eventDetails.reason === REASONS.formSubmit) {
          eventDetails.cancel();
        }
      }}
    >
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-controlled-already-matches'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root bind:revealed={() => false, () => {}} {onRevealedChange}>
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-uncontrolled-reset-noop'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root {onRevealedChange}>
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-toggle-then-submit'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root
      onRevealedChange={(nextRevealed, eventDetails) => {
        onChanges?.(`${nextRevealed} ${eventDetails.reason}`);
      }}
    >
      <PasswordField.Input />
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div onclick={(event) => event.currentTarget.closest('form')!.requestSubmit()}>
        <PasswordField.Toggle />
      </div>
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-controlled-ignore-reset-then-submit'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root
      bind:revealed={() => controlledRevealed, () => {}}
      onRevealedChange={(nextRevealed, eventDetails) => {
        onChanges?.(`${nextRevealed} ${eventDetails.reason}`);
        if (eventDetails.reason !== REASONS.formReset) {
          controlledRevealed = nextRevealed;
        }
      }}
    >
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-controlled-pending-reveal-submit'}
  <form onsubmit={preventSubmit}>
    <PasswordField.Root
      bind:revealed={() => controlledRevealed, () => {}}
      onRevealedChange={(nextRevealed, eventDetails) => {
        onChanges?.(`${nextRevealed} ${eventDetails.reason}`);
        if (eventDetails.reason === REASONS.none) {
          onApplyReveal?.(() => {
            controlledRevealed = nextRevealed;
          });
        } else {
          controlledRevealed = nextRevealed;
        }
      }}
    >
      <PasswordField.Input />
      <PasswordField.Toggle />
    </PasswordField.Root>
  </form>
{:else if scenario === 'form-portal-moved-into-form'}
  <form bind:this={movedFormEl} onsubmit={preventSubmit}>
    <PasswordField.Root>
      <Portal container={detachedPortalContainer}>
        <PasswordField.Input />
        <PasswordField.Toggle />
      </Portal>
    </PasswordField.Root>
  </form>
{:else if scenario === 'browser-submission'}
  <iframe name="submit-target" title="submit target"></iframe>
  <form
    bind:this={browserFormEl}
    action="about:blank"
    target="submit-target"
    onsubmit={() => {
      if (browserUpdateOnSubmit) {
        submitCount += 1;
      }
    }}
  >
    {#if browserControlled}
      <PasswordField.Root
        bind:revealed={() => browserRevealed, () => {}}
        onRevealedChange={(next) => {
          browserRevealed = next;
        }}
      >
        <PasswordField.Input name="password" defaultValue="hunter2" />
        <PasswordField.Toggle />
      </PasswordField.Root>
    {:else}
      <PasswordField.Root defaultRevealed>
        <PasswordField.Input name="password" defaultValue="hunter2" />
        <PasswordField.Toggle />
      </PasswordField.Root>
    {/if}
    <output>{submitCount}</output>
    {#if browserTrigger === 'submit-button'}
      <button type="submit">Sign in</button>
    {:else}
      <button
        type="button"
        onclick={() => {
          if (browserTrigger === 'submit-method') {
            browserFormEl!.submit();
          } else {
            browserFormEl!.requestSubmit();
          }
        }}
      >
        Sign in
      </button>
    {/if}
  </form>
{/if}
