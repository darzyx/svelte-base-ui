<script lang="ts">
  import { Field } from '../../index.js';
  import { Form } from '../../../form/index.js';

  let {
    scenario,
    errorId,
    onTransitionEnd,
  }: {
    scenario:
      | 'auto-describedby'
      | 'default-show'
      | 'match-constraint'
      | 'match-custom'
      | 'match-false-form-errors'
      | 'match-omitted-form-errors'
      | 'control-name-fallback'
      | 'inherited-form-error'
      | 'form-error-array'
      | 'form-error-single-array'
      | 'client-error-array'
      | 'empty-id'
      | 'custom-id'
      | 'empty-form-error-array'
      | 'match-false-client-error'
      | 'specific-match-with-form-errors'
      | 'match-true'
      | 'anim-enter'
      | 'anim-exit';
    errorId?: string | undefined;
    onTransitionEnd?: () => void;
  } = $props();

  let showEnter = $state(false);
  let showExit = $state(true);

  const enterStyle = `
    .animation-test-error {
      transition: opacity 1ms;
    }
    .animation-test-error[data-starting-style],
    .animation-test-error[data-ending-style] {
      opacity: 0;
    }
  `;

  const exitStyle = `
    @keyframes test-anim {
      to {
        opacity: 0;
      }
    }
    .animation-test-error[data-ending-style] {
      animation: test-anim 1ms;
    }
  `;
</script>

{#if scenario === 'auto-describedby'}
  <Field.Root invalid>
    <Field.Control />
    <Field.Error match>Message</Field.Error>
  </Field.Root>
{:else if scenario === 'default-show'}
  <Form>
    <Field.Root>
      <Field.Control required />
      <Field.Error>Message</Field.Error>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'match-constraint'}
  <Form>
    <Field.Root>
      <Field.Control required minlength={2} />
      <Field.Error match="valueMissing">Message</Field.Error>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'match-custom'}
  <Form>
    <Field.Root validate={() => 'error'}>
      <Field.Control />
      <Field.Error match="customError">Message</Field.Error>
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'match-false-form-errors'}
  <Form errors={{ username: 'Username is reserved' }}>
    <Field.Root name="username">
      <Field.Control defaultValue="admin" required minlength={8} pattern="[a-z]+" />
      <Field.Error match="valueMissing">Username is required.</Field.Error>
      <Field.Error match="tooShort">Username must be at least 8 characters.</Field.Error>
      <Field.Error match="patternMismatch">
        Username can only include lowercase letters.
      </Field.Error>
      <Field.Error data-testid="default-error" match={false} />
    </Field.Root>
  </Form>
{:else if scenario === 'match-omitted-form-errors'}
  <Form errors={{ username: 'Username is reserved' }}>
    <Field.Root name="username">
      <Field.Control defaultValue="admin" required minlength={8} pattern="[a-z]+" />
      <Field.Error match="valueMissing">Username is required.</Field.Error>
      <Field.Error match="tooShort">Username must be at least 8 characters.</Field.Error>
      <Field.Error match="patternMismatch">
        Username can only include lowercase letters.
      </Field.Error>
      <Field.Error data-testid="default-error" />
    </Field.Root>
  </Form>
{:else if scenario === 'control-name-fallback'}
  <Form errors={{ email: 'Email is already taken' }}>
    <Field.Root>
      <Field.Control name="email" />
      <Field.Error data-testid="default-error" />
    </Field.Root>
  </Form>
{:else if scenario === 'inherited-form-error'}
  <Form errors={{}}>
    <Field.Root name="constructor">
      <Field.Control />
      <Field.Error data-testid="default-error" />
    </Field.Root>
  </Form>
{:else if scenario === 'form-error-array'}
  <Form errors={{ username: ['Username is reserved', 'Username is too short'] }}>
    <Field.Root name="username">
      <Field.Control defaultValue="admin" />
      <Field.Error data-testid="default-error" />
    </Field.Root>
  </Form>
{:else if scenario === 'form-error-single-array'}
  <Form errors={{ username: ['Username is reserved'] }}>
    <Field.Root name="username">
      <Field.Control defaultValue="admin" />
      <Field.Error data-testid="default-error" />
    </Field.Root>
  </Form>
{:else if scenario === 'client-error-array'}
  <Form>
    <Field.Root validate={() => ['First error', 'Second error']}>
      <Field.Control />
      <Field.Error data-testid="default-error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'empty-id'}
  <Field.Root invalid>
    <Field.Control aria-describedby="external-description" />
    <Field.Error id="">Message</Field.Error>
  </Field.Root>
{:else if scenario === 'empty-form-error-array'}
  <Form errors={{ username: [] }}>
    <Field.Root name="username">
      <Field.Control defaultValue="admin" />
      <Field.Error data-testid="default-error" />
    </Field.Root>
  </Form>
{:else if scenario === 'match-false-client-error'}
  <Form>
    <Field.Root>
      <Field.Control required />
      <Field.Error data-testid="default-error" match={false} />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'specific-match-with-form-errors'}
  <Form errors={{ username: 'Username is reserved' }}>
    <Field.Root name="username" validate={() => 'Client validation error'}>
      <Field.Control />
      <Field.Error data-testid="custom-error" match="customError" />
      <Field.Error data-testid="default-error" />
    </Field.Root>
    <button type="submit">submit</button>
  </Form>
{:else if scenario === 'match-true'}
  <Field.Root>
    <Field.Control required />
    <Field.Error match>Message</Field.Error>
  </Field.Root>
{:else if scenario === 'anim-enter'}
  <div>
    {@html `<style>${enterStyle}</style>`}
    <button type="button" onclick={() => (showEnter = true)}>Show</button>
    <Field.Root>
      <Field.Control required />
      <Field.Error
        class="animation-test-error"
        data-testid="error"
        match={showEnter}
        ontransitionend={() => onTransitionEnd?.()}
      >
        Message
      </Field.Error>
    </Field.Root>
  </div>
{:else if scenario === 'custom-id'}
  <Field.Root invalid>
    <Field.Control />
    <Field.Error match id={errorId}>Message</Field.Error>
  </Field.Root>
{:else if scenario === 'anim-exit'}
  <div>
    {@html `<style>${exitStyle}</style>`}
    <button type="button" onclick={() => (showExit = false)}>Hide</button>
    <Field.Root>
      <Field.Control required />
      <Field.Error class="animation-test-error" data-testid="error" match={showExit}>
        Message
      </Field.Error>
    </Field.Root>
  </div>
{/if}
