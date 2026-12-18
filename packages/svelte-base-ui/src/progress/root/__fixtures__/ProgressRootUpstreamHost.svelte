<script lang="ts">
  import { Progress } from '../../index.js';

  interface Props {
    scenario:
      | 'aria-full'
      | 'composed'
      | 'value-and-indicator'
      | 'value-only'
      | 'track-only'
      | 'root-only';
    value: number | null;
    min?: number;
    max?: number;
    locale?: Intl.LocalesArgument;
    format?: Intl.NumberFormatOptions;
    getAriaValueText?: (formattedValue: string | null, value: number | null) => string;
  }

  let { scenario, value, min, max, locale, format, getAriaValueText }: Props = $props();
</script>

{#if scenario === 'aria-full'}
  <Progress.Root {value} {min} {max} {locale} {format} {getAriaValueText}>
    <Progress.Label>Downloading</Progress.Label>
    <Progress.Value />
    <Progress.Track>
      <Progress.Indicator />
    </Progress.Track>
  </Progress.Root>
{:else if scenario === 'composed'}
  <Progress.Root {value} {min} {max} {locale} {format} {getAriaValueText}>
    <Progress.Label data-testid="label">Upload progress</Progress.Label>
    <Progress.Value data-testid="value" />
    <Progress.Track data-testid="track">
      <Progress.Indicator data-testid="indicator" />
    </Progress.Track>
  </Progress.Root>
{:else if scenario === 'value-and-indicator'}
  <Progress.Root {value} {min} {max} {locale} {format} {getAriaValueText}>
    <Progress.Value data-testid="value" />
    <Progress.Track>
      <Progress.Indicator data-testid="indicator" />
    </Progress.Track>
  </Progress.Root>
{:else if scenario === 'value-only'}
  <Progress.Root {value} {min} {max} {locale} {format} {getAriaValueText}>
    <Progress.Value data-testid="value" />
  </Progress.Root>
{:else if scenario === 'track-only'}
  <Progress.Root {value} {min} {max} {locale} {format} {getAriaValueText}>
    <Progress.Track>
      <Progress.Indicator />
    </Progress.Track>
  </Progress.Root>
{:else if scenario === 'root-only'}
  <Progress.Root {value} {min} {max} {locale} {format} {getAriaValueText} />
{/if}
