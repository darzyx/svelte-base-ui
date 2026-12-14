<script lang="ts">
  import { DirectionProvider } from '../../direction-provider/index.js';
  import { Menu } from '../../menu/index.js';
  import { Popover } from '../../popover/index.js';
  import { PreviewCard } from '../../preview-card/index.js';
  import { Tooltip } from '../../tooltip/index.js';

  export type ViewportConformanceKind = 'popover' | 'tooltip' | 'preview-card' | 'menu';

  export interface ViewportTriggerSpec {
    key?: string;
    id: string;
    testId: string;
    payload?: unknown;
    label: string;
    style?: string;
  }

  let {
    kind,
    direction = 'ltr',
    rootProps = {},
    portalProps = {},
    positionerProps = {},
    customStyle = '',
    triggers = [
      { id: 'trigger-1', testId: 'trigger1', payload: 'first', label: 'Trigger 1', style: '' },
      { id: 'trigger-2', testId: 'trigger2', payload: 'second', label: 'Trigger 2', style: '' },
    ],
  }: {
    kind: ViewportConformanceKind;
    direction?: 'ltr' | 'rtl';
    rootProps?: Record<string, any>;
    portalProps?: Record<string, any>;
    positionerProps?: Record<string, any>;
    customStyle?: string;
    triggers?: ViewportTriggerSpec[];
  } = $props();
</script>

{#if customStyle}
  {@html `<style>${customStyle}</style>`}
{/if}

<DirectionProvider {direction}>
  {#if kind === 'popover'}
    <Popover.Root {...rootProps}>
      {#snippet children({ payload })}
        <div style="display: flex; gap: 80px;">
          {#each triggers as t (t.key ?? t.id)}
            <Popover.Trigger id={t.id} data-testid={t.testId} payload={t.payload} style={t.style}>
              {t.label}
            </Popover.Trigger>
          {/each}
        </div>
        <Popover.Portal {...portalProps}>
          <Popover.Positioner data-testid="positioner" {...positionerProps}>
            <Popover.Popup data-testid="popup">
              <Popover.Viewport data-testid="viewport">
                <div data-testid="content" data-payload={String(payload ?? '')}>
                  {payload !== undefined ? `Content: ${String(payload)}` : 'Content'}
                </div>
              </Popover.Viewport>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      {/snippet}
    </Popover.Root>
  {:else if kind === 'tooltip'}
    <Tooltip.Root {...rootProps}>
      {#snippet children({ payload })}
        <div style="display: flex; gap: 80px;">
          {#each triggers as t (t.key ?? t.id)}
            <Tooltip.Trigger
              delay={0}
              id={t.id}
              data-testid={t.testId}
              payload={t.payload}
              style={t.style}
            >
              {t.label}
            </Tooltip.Trigger>
          {/each}
        </div>
        <Tooltip.Portal {...portalProps}>
          <Tooltip.Positioner data-testid="positioner" {...positionerProps}>
            <Tooltip.Popup data-testid="popup">
              <Tooltip.Viewport data-testid="viewport">
                <div data-testid="content" data-payload={String(payload ?? '')}>
                  {payload !== undefined ? `Content: ${String(payload)}` : 'Content'}
                </div>
              </Tooltip.Viewport>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      {/snippet}
    </Tooltip.Root>
  {:else if kind === 'preview-card'}
    <PreviewCard.Root {...rootProps}>
      {#snippet children({ payload })}
        <div style="display: flex; gap: 80px;">
          {#each triggers as t (t.key ?? t.id)}
            <PreviewCard.Trigger
              href={`#${t.id}`}
              delay={0}
              id={t.id}
              data-testid={t.testId}
              payload={t.payload}
              style={t.style}
            >
              {t.label}
            </PreviewCard.Trigger>
          {/each}
        </div>
        <PreviewCard.Portal {...portalProps}>
          <PreviewCard.Positioner data-testid="positioner" {...positionerProps}>
            <PreviewCard.Popup data-testid="popup">
              <PreviewCard.Viewport data-testid="viewport">
                <div data-testid="content" data-payload={String(payload ?? '')}>
                  {payload !== undefined ? `Content: ${String(payload)}` : 'Content'}
                </div>
              </PreviewCard.Viewport>
            </PreviewCard.Popup>
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      {/snippet}
    </PreviewCard.Root>
  {:else if kind === 'menu'}
    <Menu.Root {...rootProps}>
      {#snippet children({ payload })}
        <div style="display: flex; gap: 80px;">
          {#each triggers as t (t.key ?? t.id)}
            <Menu.Trigger id={t.id} data-testid={t.testId} payload={t.payload} style={t.style}>
              {t.label}
            </Menu.Trigger>
          {/each}
        </div>
        <Menu.Portal {...portalProps}>
          <Menu.Positioner data-testid="positioner" {...positionerProps}>
            <Menu.Popup data-testid="popup">
              <Menu.Viewport data-testid="viewport">
                <Menu.Item data-testid="content" data-payload={String(payload ?? '')}>
                  {payload !== undefined ? `Content: ${String(payload)}` : 'Content'}
                </Menu.Item>
              </Menu.Viewport>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      {/snippet}
    </Menu.Root>
  {/if}
</DirectionProvider>
