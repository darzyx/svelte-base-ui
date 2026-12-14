# Tabs

A set of layered sections of content (`Tabs.Panel`) switched via an accessible tablist (`Tabs.List` + `Tabs.Tab`) with an animated `Tabs.Indicator`.

## Anatomy

```svelte
<script lang="ts">
  import { Tabs } from 'svelte-base-ui/tabs';
</script>

<Tabs.Root defaultValue="overview">
  <Tabs.List>
    <Tabs.Tab value="overview">Overview</Tabs.Tab>
    <Tabs.Tab value="details">Details</Tabs.Tab>
    <Tabs.Indicator />
  </Tabs.List>
  <Tabs.Panel value="overview">Overview panel</Tabs.Panel>
  <Tabs.Panel value="details">Details panel</Tabs.Panel>
</Tabs.Root>
```

## Parts

- `Tabs.Root`: `value` (`$bindable`), `defaultValue`, `orientation`, `onValueChange` (includes `eventDetails.activationDirection`)
- `Tabs.List`: `activateOnFocus`, `loopFocus`
- `Tabs.Tab`: `value`, `disabled`, `nativeButton`
- `Tabs.Indicator`: `renderBeforeHydration` (via `PrehydrationScript`), `--active-tab-left`, `--active-tab-right`, `--active-tab-top`, `--active-tab-bottom`, `--active-tab-width`, `--active-tab-height`
- `Tabs.Panel`: `value`, `keepMounted`
