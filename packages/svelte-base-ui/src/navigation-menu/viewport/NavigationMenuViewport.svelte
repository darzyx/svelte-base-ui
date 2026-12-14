<script lang="ts">
  import { untrack } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import { Render } from '../../use-render/index.js';
  import {
    contains,
    FocusGuard,
    getNextTabbable,
    getPreviousTabbable,
    isOutsideEvent,
  } from '../../floating/index.js';
  import {
    useNavigationMenuPositionerContext,
    useNavigationMenuRootContext,
  } from '../NavigationMenuContext.svelte.js';
  import type { NavigationMenuViewportProps, NavigationMenuViewportState } from '../types.js';

  let {
    id: idProp,
    class: classProp,
    style: styleProp,
    render,
    ref = $bindable<HTMLElement | null | undefined>(),
    children,
    ...restProps
  }: NavigationMenuViewportProps = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);

  const root = useNavigationMenuRootContext();
  const positioning = useNavigationMenuPositionerContext(true);
  const hasPositioner = Boolean(positioning);

  const domReference = $derived(root.floatingRootContext?.domReferenceElement ?? null);

  $effect.pre(() => {
    if (domReference) {
      root.prevTriggerElementRef.current = domReference;
    }
  });

  const referenceElement = $derived(root.positionerElement || root.viewportElement);
  const showGuards = $derived(Boolean(root.floatingRootContext) || hasPositioner);

  const viewportAttachment: Attachment<HTMLElement> = (node) => {
    untrack(() => {
      root.setViewportElement(node);
    });
    return () => {
      untrack(() => {
        if (root.viewportElement === node) {
          root.setViewportElement(null);
        }
      });
    };
  };

  const targetAttachment: Attachment<HTMLDivElement> = (node) => {
    untrack(() => {
      root.setViewportTargetElement(node);
    });
    return () => {
      untrack(() => {
        if (root.viewportTargetElement === node) {
          root.setViewportTargetElement(null);
        }
      });
    };
  };

  function handleBeforeInsideFocus(event: FocusEvent): void {
    if (referenceElement && isOutsideEvent(event, referenceElement)) {
      getNextTabbable(referenceElement)?.focus();
    } else {
      root.beforeOutsideRef.current?.focus();
    }
  }

  function handleAfterInsideFocus(event: FocusEvent): void {
    if (referenceElement && isOutsideEvent(event, referenceElement)) {
      getPreviousTabbable(referenceElement)?.focus();
    } else {
      root.afterOutsideRef.current?.focus();
    }
  }

  function onblur(event: FocusEvent): void {
    const relatedTarget = event.relatedTarget as Element | null;
    const currentTarget = event.currentTarget as Element;

    if (
      relatedTarget &&
      !contains(currentTarget, relatedTarget) &&
      relatedTarget !== domReference
    ) {
      root.setViewportInert(true);
    }
  }

  const viewportStateMapping = {
    activationDirection(value: unknown) {
      return value ? { 'data-activation-direction': String(value) } : null;
    },
  };

  const componentState = $derived<NavigationMenuViewportState>({
    activationDirection: root.activationDirection,
  });

  const renderProps = $derived([
    {
      id,
      onblur,
      ...(!hasPositioner && root.viewportInert ? { inert: true } : {}),
    },
    restProps,
  ]);
</script>

{#if hasPositioner}
  {#if showGuards}
    <FocusGuard
      bind:ref={
        () => root.beforeInsideRef.current,
        (v) => {
          root.beforeInsideRef.current = v ?? null;
        }
      }
      onfocus={handleBeforeInsideFocus}
    />
  {/if}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={viewportStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={viewportAttachment}
    props={renderProps}
  >
    {@render children?.()}
  </Render>
  {#if showGuards}
    <FocusGuard
      bind:ref={
        () => root.afterInsideRef.current,
        (v) => {
          root.afterInsideRef.current = v ?? null;
        }
      }
      onfocus={handleAfterInsideFocus}
    />
  {/if}
{:else}
  <Render
    defaultTagName="div"
    {render}
    state={componentState}
    stateAttributesMapping={viewportStateMapping}
    class={classProp}
    style={styleProp}
    bind:ref
    attachment={viewportAttachment}
    props={renderProps}
  >
    {#if showGuards}
      <FocusGuard
        bind:ref={
          () => root.beforeInsideRef.current,
          (v) => {
            root.beforeInsideRef.current = v ?? null;
          }
        }
        onfocus={handleBeforeInsideFocus}
      />
      <div {@attach targetAttachment}>{@render children?.()}</div>
      <FocusGuard
        bind:ref={
          () => root.afterInsideRef.current,
          (v) => {
            root.afterInsideRef.current = v ?? null;
          }
        }
        onfocus={handleAfterInsideFocus}
      />
    {:else}
      <div {@attach targetAttachment}>{@render children?.()}</div>
    {/if}
  </Render>
{/if}
