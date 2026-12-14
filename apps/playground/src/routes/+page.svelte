<script lang="ts">
  import { Switch } from 'svelte-base-ui/switch';
  import { Popover } from 'svelte-base-ui/popover';

  let enabled = $state(false);
  let popoverOpen = $state(false);
</script>

<main style="font-family: system-ui, sans-serif; padding: 2rem; display: grid; gap: 2rem;">
  <h1>svelte-base-ui playground</h1>

  <section>
    <h2>Switch ({enabled ? 'ON' : 'OFF'})</h2>
    <label style="display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer;">
      <Switch.Root
        bind:checked={enabled}
        style="display: inline-flex; width: 44px; height: 24px; border-radius: 999px; background: {enabled ? '#2563eb' : '#cbd5e1'}; padding: 2px;"
      >
        <Switch.Thumb
          style="display: block; width: 20px; height: 20px; border-radius: 999px; background: white; transform: translateX({enabled ? '20px' : '0px'}); transition: transform 150ms;"
        />
      </Switch.Root>
      Enable notifications
    </label>
  </section>

  <section>
    <h2>Popover ({popoverOpen ? 'OPEN' : 'CLOSED'})</h2>
    <Popover.Root bind:open={popoverOpen}>
      <Popover.Trigger>Toggle Popover</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" sideOffset={8}>
          <Popover.Popup
            style="background: white; border: 1px solid #cbd5e1; border-radius: 8px; padding: 1rem; box-shadow: 0 8px 24px rgb(0 0 0 / 0.12);"
          >
            <Popover.Title>Notifications</Popover.Title>
            <Popover.Description>You are all caught up.</Popover.Description>
            <Popover.Close>Close</Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  </section>
</main>
