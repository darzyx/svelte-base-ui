<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { Field } from '../../../field/index.js';
  import { Slider } from '../../index.js';

  export type SliderLabelScenario =
    | 'field-unrelated-range'
    | 'shadow-portal-field'
    | 'shadow-label-light-thumb'
    | 'detached-field'
    | 'no-thumb'
    | 'render-custom-id'
    | 'render-remove-id';

  export interface SliderLabelHostProps {
    scenario: SliderLabelScenario;
    portalTarget?: HTMLElement | undefined;
  }

  let { scenario, portalTarget }: SliderLabelHostProps = $props();

  const moveIntoTarget: Attachment<HTMLElement> = (node) => {
    if (!portalTarget) {
      return undefined;
    }
    portalTarget.appendChild(node);
    return () => {
      node.remove();
    };
  };
</script>

{#if scenario === 'field-unrelated-range'}
  <Field.Root>
    <Slider.Root defaultValue={50}>
      <Slider.Label data-testid="label">Volume</Slider.Label>
      <Slider.Control>
        <input aria-label="Unrelated range" type="range" />
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'shadow-portal-field'}
  <input aria-label="Unrelated control" />
  <div {@attach moveIntoTarget}>
    <Field.Root>
      <Slider.Root defaultValue={50}>
        <Slider.Label>Volume</Slider.Label>
        <Slider.Control>
          <Slider.Thumb />
        </Slider.Control>
      </Slider.Root>
    </Field.Root>
  </div>
{:else if scenario === 'shadow-label-light-thumb'}
  <Field.Root>
    <Slider.Root defaultValue={50}>
      <div {@attach moveIntoTarget}>
        <Slider.Label>Volume</Slider.Label>
      </div>
      <Slider.Control>
        <input aria-label="Unrelated range" type="range" />
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'detached-field'}
  <Field.Root>
    <Slider.Root defaultValue={50}>
      <Slider.Label>Volume</Slider.Label>
      <Slider.Control>
        <Slider.Thumb />
      </Slider.Control>
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'no-thumb'}
  <Field.Root>
    <Slider.Root defaultValue={50}>
      <Slider.Label data-testid="label">Volume</Slider.Label>
      <Slider.Control />
    </Slider.Root>
  </Field.Root>
{:else if scenario === 'render-custom-id'}
  <Slider.Root defaultValue={50}>
    <Slider.Label>
      {#snippet render(props)}
        <div {...props} id="custom">Volume</div>
      {/snippet}
    </Slider.Label>
    <Slider.Control>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{:else if scenario === 'render-remove-id'}
  <Slider.Root defaultValue={50}>
    <Slider.Label>
      {#snippet render(props)}
        <div {...props} id={undefined}>Volume</div>
      {/snippet}
    </Slider.Label>
    <Slider.Control>
      <Slider.Thumb />
    </Slider.Control>
  </Slider.Root>
{/if}
