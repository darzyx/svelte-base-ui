<script lang="ts">
  import AnimationsFinishedHost from './AnimationsFinishedHost.svelte';

  interface Props {
    firstGetAnimations: () => Animation[];
    secondGetAnimations: () => Animation[];
    onFirstFinished: () => void;
    onSecondFinished: () => void;
    secondSignal?: AbortSignal;
    batch?: boolean;
  }

  let {
    firstGetAnimations,
    secondGetAnimations,
    onFirstFinished,
    onSecondFinished,
    secondSignal,
    batch = false,
  }: Props = $props();
</script>

<AnimationsFinishedHost {batch} getAnimations={firstGetAnimations} onFinished={onFirstFinished} />
<AnimationsFinishedHost
  {batch}
  getAnimations={secondGetAnimations}
  onFinished={onSecondFinished}
  signal={secondSignal}
/>
