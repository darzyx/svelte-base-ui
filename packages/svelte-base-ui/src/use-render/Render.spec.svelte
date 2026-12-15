<script lang="ts">
  import { expectType } from '../test/expectType.js';
  import {
    Render,
    useRender,
    type RenderProps,
    type UseRenderReturnValue,
  } from './index.js';
  import { Button } from '../button/index.js';

  interface CustomState {
    open: boolean;
  }

  const customState: CustomState = { open: true };
  let buttonRef = $state<HTMLButtonElement | null>(null);

  const rendered1 = useRender();
  expectType<UseRenderReturnValue<Record<string, any>>, typeof rendered1>(rendered1);
  expectType<Record<PropertyKey, any>, typeof rendered1.props>(rendered1.props);

  const rendered2 = useRender({
    state: () => customState,
    class: () => (state) => {
      expectType<CustomState, typeof state>(state);
      return state.open ? 'open' : 'closed';
    },
    style: () => (state) => {
      expectType<CustomState, typeof state>(state);
      return { opacity: state.open ? 1 : 0 };
    },
    props: () => [
      {
        class: 'btn-primary',
        onclick: () => console.log('clicked'),
      },
    ],
  });
  expectType<UseRenderReturnValue<CustomState>, typeof rendered2>(rendered2);
  expectType<CustomState, typeof rendered2.state>(rendered2.state);
  expectType<Record<PropertyKey, any>, typeof rendered2.props>(rendered2.props);

  const _invalidRenderProps: RenderProps = {
    // @ts-expect-error - defaultTagName must be a valid ElementTagName string
    defaultTagName: 123,
  };
  void _invalidRenderProps;

  const _invalidEnabledProp: RenderProps = {
    // @ts-expect-error - enabled must be boolean | undefined
    enabled: 'yes',
  };
  void _invalidEnabledProp;
</script>

<!-- Render with custom render snippet -->
<Render>
  {#snippet render(props)}
    <div {...props}>Test</div>
  {/snippet}
</Render>

<!-- Render with enabled={true} -->
<Render enabled={true}>
  {#snippet render(props)}
    <div {...props}>Test</div>
  {/snippet}
</Render>

<!-- Render with enabled={false} -->
<Render enabled={false}>
  {#snippet render(props)}
    <div {...props}>Test</div>
  {/snippet}
</Render>

<!-- Render with dynamic boolean enabled -->
<Render enabled={Math.random() > 0.5}>
  {#snippet render(props)}
    <div {...props}>Test</div>
  {/snippet}
</Render>

<!-- Render with button snippet -->
<Render>
  {#snippet render(props)}
    <button type="button" {...props}>Click</button>
  {/snippet}
</Render>

<!-- Render with defaultTagName -->
<Render defaultTagName="div" />

<!-- Render with button props and click handler -->
<Render
  defaultTagName="button"
  bind:ref={buttonRef}
  props={{
    type: 'button',
    'aria-label': 'Submit',
    class: 'btn-primary',
    onclick: () => console.log('clicked'),
  }}
/>

<!-- Render with typed state inference -->
<Render
  state={customState}
  class={(state) => {
    expectType<CustomState, typeof state>(state);
    return state.open ? 'open' : undefined;
  }}
  style={(state) => {
    expectType<CustomState, typeof state>(state);
    return { display: state.open ? 'block' : 'none' };
  }}
>
  {#snippet render(props, state)}
    {@const _checkState = expectType<CustomState, typeof state>(state)}
    <div {...props}>Typed</div>
  {/snippet}
</Render>

<!-- Composing Render / render snippet with Button -->
<Button>
  {#snippet render(props)}
    <div {...props} {...rendered2.props}>Composed</div>
  {/snippet}
</Button>
