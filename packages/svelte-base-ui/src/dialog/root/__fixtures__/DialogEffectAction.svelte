<script lang="ts">
  interface Props {
    onMountEffect: () => void;
  }

  let { onMountEffect }: Props = $props();

  $effect(() => {
    onMountEffect();
  });
</script>
