<script lang="ts">
  import { expectType } from '../../test/expectType.js';
  import { Slider, type SliderRootProps } from '../index.js';
  import { REASONS } from '../../internals/reasons.js';

  const value: number = 25;
  const array = [25];

  // Explicit generic instantiation checks (Svelte templates don't support `<Comp<T>>` syntax)
  const _singleValueExplicitTypeAnnotation: SliderRootProps<number> = {
    onValueChange: (v) => expectType<number, typeof v>(v),
  };
  void _singleValueExplicitTypeAnnotation;

  const _arrayValueExplicitTypeAnnotation: SliderRootProps<number[]> = {
    onValueChange: (v) => expectType<number[], typeof v>(v),
  };
  void _arrayValueExplicitTypeAnnotation;

  type SliderChangeHandler = NonNullable<SliderRootProps['onValueChange']>;
  type SliderCommitHandler = NonNullable<SliderRootProps['onValueCommitted']>;

  type SliderChangeDetails = Parameters<SliderChangeHandler>[1];

  function assertSliderChange(details: SliderChangeDetails) {
    if (details.reason === REASONS.drag) {
      const event: PointerEvent | TouchEvent = details.event;
      void event;
      // @ts-expect-error pointer drag does not emit wheel events
      const wheelEvent: WheelEvent = details.event;
      void wheelEvent;
    }

    if (details.reason === REASONS.keyboard) {
      const event: KeyboardEvent = details.event;
      void event;
    }

    if (details.reason === REASONS.trackPress) {
      const event: PointerEvent | MouseEvent | TouchEvent = details.event;
      void event;
    }
  }

  type SliderCommitDetails = Parameters<SliderCommitHandler>[1];

  function assertSliderCommit(details: SliderCommitDetails) {
    if (details.reason === REASONS.drag) {
      const event: PointerEvent | TouchEvent = details.event;
      void event;
    }

    if (details.reason === REASONS.inputChange) {
      const event: InputEvent | Event = details.event;
      void event;
    }
  }

  const handleSliderChange: SliderChangeHandler = (v, details) => {
    expectType<number | readonly number[], typeof v>(v);
    assertSliderChange(details);
  };

  const handleSliderCommit: SliderCommitHandler = (v, details) => {
    expectType<number | readonly number[], typeof v>(v);
    assertSliderCommit(details);
  };
</script>

<Slider.Root {value} onValueChange={(v) => expectType<number, typeof v>(v)} />
<Slider.Root defaultValue={25} onValueChange={(v) => expectType<number, typeof v>(v)} />

<Slider.Root value={array} onValueChange={(v) => expectType<number[], typeof v>(v)} />
<Slider.Root defaultValue={[25]} onValueChange={(v) => expectType<number[], typeof v>(v)} />

<Slider.Root {value} onValueCommitted={(v) => expectType<number, typeof v>(v)} />
<Slider.Root defaultValue={25} onValueCommitted={(v) => expectType<number, typeof v>(v)} />

<Slider.Root value={array} onValueCommitted={(v) => expectType<number[], typeof v>(v)} />
<Slider.Root defaultValue={[25]} onValueCommitted={(v) => expectType<number[], typeof v>(v)} />

<Slider.Root
  defaultValue={25}
  onValueChange={handleSliderChange}
  onValueCommitted={handleSliderCommit}
/>
