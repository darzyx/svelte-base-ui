<script lang="ts">
  import { useComboboxFilter } from '../useFilter.js';

  let {
    mode,
    multiple = false,
  }: {
    mode: 'default' | 'start-end' | 'single-multiple';
    multiple?: boolean;
  } = $props();

  const defaultFilter = useComboboxFilter();
  const enFilter = useComboboxFilter({ locale: 'en' });
  const modeFilter = $derived(useComboboxFilter({ locale: 'en', multiple, value: 'Apple' }));
</script>

{#if mode === 'default'}
  <span>{String(defaultFilter.contains('Apple', 'app'))}</span>
{:else if mode === 'start-end'}
  <div>
    <span data-testid="starts-match">{String(enFilter.startsWith('Éclair', 'ec'))}</span>
    <span data-testid="starts-inner">{String(enFilter.startsWith('Éclair', 'clair'))}</span>
    <span data-testid="starts-empty">{String(enFilter.startsWith('Éclair', ''))}</span>
    <span data-testid="starts-longer">{String(enFilter.startsWith('Tea', 'teapot'))}</span>
    <span data-testid="ends-match">{String(enFilter.endsWith('Crème brûlée', 'BRULEE'))}</span>
    <span data-testid="ends-inner">{String(enFilter.endsWith('Crème brûlée', 'crème'))}</span>
    <span data-testid="ends-empty">{String(enFilter.endsWith('Crème brûlée', ''))}</span>
    <span data-testid="ends-longer">{String(enFilter.endsWith('Tea', 'iced tea'))}</span>
    <span data-testid="object-item">
      {String(enFilter.startsWith({ label: 'Banana' }, 'ban', (item) => item.label))}
    </span>
  </div>
{:else if mode === 'single-multiple'}
  <div>
    <span data-testid="selected-match">{String(modeFilter.contains('Banana', 'apple'))}</span>
    <span data-testid="item-match">{String(modeFilter.contains('Banana', 'nan'))}</span>
  </div>
{/if}
