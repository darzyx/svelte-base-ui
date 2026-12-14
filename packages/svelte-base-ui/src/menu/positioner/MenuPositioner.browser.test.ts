import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { userEvent } from 'vitest/browser';
import type { OffsetFunction } from '../../internals/createAnchorPositioning.svelte.js';
import MenuPositionerHost from '../__fixtures__/MenuPositionerHost.svelte';

describe('<Menu.Positioner /> (browser)', () => {
  beforeEach(() => {
    globalThis.BASE_UI_ANIMATIONS_DISABLED = true;
  });

  afterEach(() => {
    cleanup();
  });

  describe('prop: anchor', () => {
    it('should be placed near the specified element when a ref is passed', async () => {
      render(MenuPositionerHost, { props: { scenario: 'anchor-ref' } });

      const positioner = screen.getByTestId('positioner');
      const anchor = screen.getByTestId('anchor');
      const anchorPosition = anchor.getBoundingClientRect();

      await waitFor(() => {
        expect(positioner.style.getPropertyValue('transform')).toBe(
          `translate(${anchorPosition.left}px, ${anchorPosition.bottom}px)`,
        );
      });
    });

    it('should be placed near the specified element when an element is passed', async () => {
      render(MenuPositionerHost, { props: { scenario: 'anchor-element' } });

      const positioner = screen.getByTestId('positioner');
      const anchor = screen.getByTestId('anchor');
      const anchorPosition = anchor.getBoundingClientRect();

      await waitFor(() => {
        expect(positioner.style.getPropertyValue('transform')).toBe(
          `translate(${anchorPosition.left}px, ${anchorPosition.bottom}px)`,
        );
      });
    });

    it('should be placed near the specified element when a function returning an element is passed', async () => {
      render(MenuPositionerHost, { props: { scenario: 'anchor-function' } });

      const positioner = screen.getByTestId('positioner');
      const anchor = screen.getByTestId('anchor');
      const anchorPosition = anchor.getBoundingClientRect();

      await waitFor(() => {
        expect(positioner.style.getPropertyValue('transform')).toBe(
          `translate(${anchorPosition.left}px, ${anchorPosition.bottom}px)`,
        );
      });
    });

    it('should be placed at the specified position', async () => {
      const boundingRect = {
        x: 200,
        y: 100,
        top: 100,
        left: 200,
        bottom: 100,
        right: 200,
        height: 0,
        width: 0,
        toJSON: () => {},
      };
      const virtualElement = { getBoundingClientRect: () => boundingRect };

      render(MenuPositionerHost, {
        props: { scenario: 'anchor-prop', anchor: virtualElement },
      });

      const positioner = screen.getByTestId('positioner');
      await waitFor(() => {
        expect(positioner.style.getPropertyValue('transform')).toBe('translate(200px, 100px)');
      });
    });

    it('should accept a non-memoized function as an anchor', async () => {
      render(MenuPositionerHost, {
        props: { scenario: 'anchor-prop', anchor: () => null },
      });

      expect(screen.getByTestId('positioner')).toBeInTheDocument();
      expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    });

    it('should react to the anchor changing from a ref to undefined and back', async () => {
      render(MenuPositionerHost, { props: { scenario: 'anchor-toggle' } });

      const positioner = screen.getByTestId('positioner');
      const anchorElement = screen.getByTestId('anchor');
      const setUndefinedButton = screen.getByRole('button', { name: 'undefined' });
      const setRefButton = screen.getByRole('button', { name: 'ref' });
      const trigger = screen.getByRole('button', { name: 'trigger' });

      let anchorRect = anchorElement.getBoundingClientRect();
      await waitFor(() => {
        expect(positioner.style.getPropertyValue('transform')).toBe(
          `translate(${Math.round(anchorRect.left)}px, ${Math.round(anchorRect.bottom)}px)`,
        );
      });

      setUndefinedButton.click();
      const triggerRect = trigger.getBoundingClientRect();
      await waitFor(() => {
        expect(positioner.style.getPropertyValue('transform')).toBe(
          `translate(${Math.round(triggerRect.left)}px, ${Math.round(triggerRect.bottom)}px)`,
        );
      });

      setRefButton.click();
      anchorRect = anchorElement.getBoundingClientRect();
      await waitFor(() => {
        expect(positioner.style.getPropertyValue('transform')).toBe(
          `translate(${Math.round(anchorRect.left)}px, ${Math.round(anchorRect.bottom)}px)`,
        );
      });
    });
  });

  describe('prop: keepMounted', () => {
    it('when keepMounted=true, should keep the content mounted when closed', async () => {
      render(MenuPositionerHost, {
        props: { scenario: 'keep-mounted', modal: false, keepMounted: true },
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });

      const closedMenu = screen.queryByRole('menu', { hidden: true });
      expect(closedMenu).not.toBeNull();
      expect(closedMenu?.closest('[hidden]')).not.toBeNull();

      await userEvent.click(trigger);
      await waitFor(() => {
        expect(screen.queryByRole('menu', { hidden: false })).not.toBeNull();
      });

      await userEvent.click(trigger);
      await waitFor(() => {
        expect(screen.queryByRole('menu', { hidden: false })).toBeNull();
        expect(screen.queryByRole('menu', { hidden: true })).not.toBeNull();
      });
    });

    it('when keepMounted=false, should unmount the content when closed', async () => {
      render(MenuPositionerHost, {
        props: { scenario: 'keep-mounted', modal: false, keepMounted: false },
      });

      const trigger = screen.getByRole('button', { name: 'Toggle' });
      expect(screen.queryByRole('menu', { hidden: true })).toBeNull();

      await userEvent.click(trigger);
      await waitFor(() => {
        expect(screen.queryByRole('menu', { hidden: false })).not.toBeNull();
      });

      await userEvent.click(trigger);
      await waitFor(() => {
        expect(screen.queryByRole('menu', { hidden: true })).toBeNull();
      });
    });
  });

  describe('Menubar parent', () => {
    it('uses bottom as the default side when the menubar is horizontal', async () => {
      let side = 'none';
      render(MenuPositionerHost, {
        props: {
          scenario: 'menubar-parent',
          orientation: 'horizontal',
          sideOffset: (data: Parameters<OffsetFunction>[0]) => {
            side = data.side;
            return 0;
          },
        },
      });

      await waitFor(() => {
        expect(side).toBe('bottom');
      });
    });

    it('uses inline-end as the default side when the menubar is vertical', async () => {
      let side = 'none';
      render(MenuPositionerHost, {
        props: {
          scenario: 'menubar-parent',
          orientation: 'vertical',
          sideOffset: (data: Parameters<OffsetFunction>[0]) => {
            side = data.side;
            return 0;
          },
        },
      });

      await waitFor(() => {
        expect(side).toBe('inline-end');
      });
    });
  });
});
