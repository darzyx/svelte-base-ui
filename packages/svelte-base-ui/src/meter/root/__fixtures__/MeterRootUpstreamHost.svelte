<script lang="ts">
  import { Meter } from '../../index.js';

  interface Props {
    scenario:
      | 'aria-full'
      | 'value-only'
      | 'value-and-indicator'
      | 'root-only';
    value: number;
    min?: number;
    max?: number;
    locale?: Intl.LocalesArgument;
    format?: Intl.NumberFormatOptions;
    getAriaValueText?: (formattedValue: string, value: number) => string;
  }

  let { scenario, value, min, max, locale, format, getAriaValueText }: Props = $props();
</script>

{#if scenario === 'aria-full'}
  <Meter.Root {value} {min} {max} {locale} {format} {getAriaValueText}>
    <Meter.Label>Battery Level</Meter.Label>
    <Meter.Track>
      <Meter.Indicator />
    </Meter.Track>
  </Meter.Root>
{:else if scenario === 'value-only'}
  <Meter.Root {value} {min} {max} {locale} {format} {getAriaValueText}>
    <Meter.Value data-testid="value" />
  </Meter.Root>
{:else if scenario === 'value-and-indicator'}
  <Meter.Root {value} {min} {max} {locale} {format} {getAriaValueText}>
    <Meter.Value data-testid="value" />
    <Meter.Track>
      <Meter.Indicator data-testid="indicator" />
    </Meter.Track>
  </Meter.Root>
{:else if scenario === 'root-only'}
  <Meter.Root {value} {min} {max} {locale} {format} {getAriaValueText} />
{/if}
