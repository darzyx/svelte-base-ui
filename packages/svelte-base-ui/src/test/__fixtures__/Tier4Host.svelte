<script lang="ts">
  import { Slider } from '../../slider/index.js';
  import { NumberField } from '../../number-field/index.js';
  import { OTPField } from '../../otp-field/index.js';
  import { ScrollArea } from '../../scroll-area/index.js';

  interface Props {
    mode?: 'slider-single' | 'slider-range' | 'number-field' | 'otp-field' | 'scroll-area' | 'all';
    onSliderChange?: (val: any, details: any) => void;
    onSliderCommit?: (val: any, details: any) => void;
    onNumberChange?: (val: number | null, details: any) => void;
    onOtpChange?: (val: string, details: any) => void;
    onOtpComplete?: (val: string, details: any) => void;
    onOtpInvalid?: (val: string, details: any) => void;
    thumbCollisionBehavior?: 'push' | 'swap' | 'none';
    minStepsBetweenValues?: number;
    numberFormat?: Intl.NumberFormatOptions;
    numberLocale?: Intl.LocalesArgument;
    numberMin?: number;
    numberMax?: number;
    numberStep?: number;
    snapOnStep?: boolean;
    otpValidationType?: 'numeric' | 'alpha' | 'alphanumeric' | 'none';
    otpMask?: boolean;
  }

  let {
    mode = 'all',
    onSliderChange,
    onSliderCommit,
    onNumberChange,
    onOtpChange,
    onOtpComplete,
    onOtpInvalid,
    thumbCollisionBehavior = 'push',
    minStepsBetweenValues = 0,
    numberFormat,
    numberLocale,
    numberMin = 0,
    numberMax = 100,
    numberStep = 1,
    snapOnStep = false,
    otpValidationType = 'numeric',
    otpMask = false,
  }: Props = $props();
</script>

<div>
  {#if mode === 'slider-single' || mode === 'all'}
    <Slider.Root
      defaultValue={40}
      min={0}
      max={100}
      step={5}
      largeStep={20}
      name="volume"
      onValueChange={onSliderChange}
      onValueCommitted={onSliderCommit}
      data-testid="slider-root"
    >
      <Slider.Label data-testid="slider-label">Volume</Slider.Label>
      <Slider.Value data-testid="slider-value" />
      <Slider.Control data-testid="slider-control" style="width: 200px; height: 24px;">
        <Slider.Track data-testid="slider-track" style="height: 4px; width: 100%;">
          <Slider.Indicator data-testid="slider-indicator" />
          <Slider.Thumb data-testid="slider-thumb" />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  {/if}

  {#if mode === 'slider-range'}
    <Slider.Root
      defaultValue={[20, 80]}
      min={0}
      max={100}
      step={5}
      {minStepsBetweenValues}
      {thumbCollisionBehavior}
      onValueChange={onSliderChange}
      onValueCommitted={onSliderCommit}
      data-testid="range-root"
    >
      <Slider.Value data-testid="range-value" />
      <Slider.Control data-testid="range-control" style="width: 200px; height: 24px;">
        <Slider.Track style="height: 4px; width: 100%;">
          <Slider.Indicator data-testid="range-indicator" />
          <Slider.Thumb index={0} data-testid="range-thumb-0" />
          <Slider.Thumb index={1} data-testid="range-thumb-1" />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  {/if}

  {#if mode === 'number-field' || mode === 'all'}
    <NumberField.Root
      defaultValue={10}
      min={numberMin}
      max={numberMax}
      step={numberStep}
      smallStep={0.5}
      largeStep={10}
      {snapOnStep}
      allowWheelScrub
      format={numberFormat}
      locale={numberLocale}
      name="qty"
      onValueChange={onNumberChange}
      data-testid="nf-root"
    >
      <NumberField.ScrubArea data-testid="nf-scrub">
        <span>Amount</span>
        <NumberField.ScrubAreaCursor data-testid="nf-cursor" />
      </NumberField.ScrubArea>
      <NumberField.Group data-testid="nf-group">
        <NumberField.Decrement data-testid="nf-dec">-</NumberField.Decrement>
        <NumberField.Input data-testid="nf-input" />
        <NumberField.Increment data-testid="nf-inc">+</NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  {/if}

  {#if mode === 'otp-field' || mode === 'all'}
    <OTPField.Root
      length={4}
      name="otp"
      validationType={otpValidationType}
      mask={otpMask}
      onValueChange={onOtpChange}
      onValueComplete={onOtpComplete}
      onValueInvalid={onOtpInvalid}
      data-testid="otp-root"
    >
      <OTPField.Input data-testid="otp-0" />
      <OTPField.Input data-testid="otp-1" />
      <OTPField.Separator data-testid="otp-sep" />
      <OTPField.Input data-testid="otp-2" />
      <OTPField.Input data-testid="otp-3" />
    </OTPField.Root>
  {/if}

  {#if mode === 'scroll-area' || mode === 'all'}
    <ScrollArea.Root data-testid="sa-root" style="width: 200px; height: 120px;">
      <ScrollArea.Viewport data-testid="sa-viewport" style="width: 200px; height: 120px;">
        <ScrollArea.Content data-testid="sa-content">
          <div style="height: 500px; width: 400px;">Long scrollable content</div>
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" keepMounted data-testid="sa-bar-y">
        <ScrollArea.Thumb data-testid="sa-thumb-y" />
      </ScrollArea.Scrollbar>
      <ScrollArea.Scrollbar orientation="horizontal" keepMounted data-testid="sa-bar-x">
        <ScrollArea.Thumb data-testid="sa-thumb-x" />
      </ScrollArea.Scrollbar>
      <ScrollArea.Corner data-testid="sa-corner" />
    </ScrollArea.Root>
  {/if}
</div>
