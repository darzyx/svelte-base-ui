<script lang="ts">
  import { Select } from '../index.js';

  let {
    defaultValue = null,
    multiple = false,
    disabled = false,
    name = 'fruit',
    inForm = false,
    triggerStyle,
    onValueChange,
  }: {
    defaultValue?: any;
    multiple?: boolean;
    disabled?: boolean;
    name?: string;
    inForm?: boolean;
    triggerStyle?: string;
    onValueChange?: (val: any, details: any) => void;
  } = $props();
</script>

{#snippet widget()}
  <Select.Root
    {defaultValue}
    {multiple}
    {disabled}
    {name}
    {onValueChange}
    items={{ lemon: 'Lemon', orange: 'Orange', mango: 'Mango' }}
  >
    <Select.Trigger data-testid="sel-trigger" style={triggerStyle}>
      <Select.Value placeholder="Choose fruit" data-testid="sel-value" />
    </Select.Trigger>
    <Select.Portal>
      <Select.Positioner data-testid="sel-pos">
        <Select.Popup data-testid="sel-popup">
          <Select.Group data-testid="sel-group-citrus">
            <Select.GroupLabel data-testid="sel-label-citrus">Citrus</Select.GroupLabel>
            <Select.Item value="lemon" data-testid="sel-lemon">
              <Select.ItemIndicator data-testid="sel-ind-lemon">✓</Select.ItemIndicator>
              <Select.ItemText>Lemon</Select.ItemText>
            </Select.Item>
            <Select.Item value="orange" data-testid="sel-orange">
              <Select.ItemIndicator data-testid="sel-ind-orange">✓</Select.ItemIndicator>
              <Select.ItemText>Orange</Select.ItemText>
            </Select.Item>
          </Select.Group>
          <Select.Item value="mango" data-testid="sel-mango">
            <Select.ItemIndicator data-testid="sel-ind-mango">✓</Select.ItemIndicator>
            <Select.ItemText>Mango</Select.ItemText>
          </Select.Item>
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
{/snippet}

{#if inForm}
  <form data-testid="sel-form">
    {@render widget()}
  </form>
{:else}
  {@render widget()}
{/if}
