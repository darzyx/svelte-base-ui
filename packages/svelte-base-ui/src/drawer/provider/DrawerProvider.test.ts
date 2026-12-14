import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import DrawerProviderHost from './__fixtures__/DrawerProviderHost.svelte';

const manualDrawer = {};
const missingDrawer = {};

interface NodeProcess {
  getBuiltinModule(id: 'node:v8'): { setFlagsFromString: (flags: string) => void };
  getBuiltinModule(id: 'node:vm'): { runInNewContext: (code: string) => () => void };
}

async function collectGarbage() {
  const nodeProcess = process as unknown as NodeProcess;
  nodeProcess.getBuiltinModule('node:v8').setFlagsFromString('--expose-gc');
  const gc = nodeProcess.getBuiltinModule('node:vm').runInNewContext('gc');

  for (let i = 0; i < 3; i += 1) {
    await new Promise((resolve) => {
      setTimeout(resolve);
    });
    gc();
  }
}

describe('<Drawer.Provider />', () => {
  it('stays active until every open drawer is closed or removed', async () => {
    const { rerender } = render(DrawerProviderHost, {
      mode: 'multiple',
      firstOpen: false,
      secondOpen: false,
      showSecond: true,
    });
    const background = screen.getByTestId('background');

    expect(background).toHaveAttribute('data-inactive', '');

    await rerender({
      mode: 'multiple',
      firstOpen: true,
      secondOpen: false,
      showSecond: true,
    });
    await tick();
    expect(background).toHaveAttribute('data-active', '');

    await rerender({
      mode: 'multiple',
      firstOpen: false,
      secondOpen: true,
      showSecond: true,
    });
    await tick();
    expect(background).toHaveAttribute('data-active', '');

    await rerender({
      mode: 'multiple',
      firstOpen: false,
      secondOpen: true,
      showSecond: false,
    });
    await tick();
    expect(background).toHaveAttribute('data-inactive', '');
  });

  it('ignores redundant registry updates without disturbing active state', async () => {
    render(DrawerProviderHost, {
      mode: 'controls',
      manualDrawer,
      missingDrawer,
    });
    const background = screen.getByTestId('background');

    await fireEvent.click(screen.getByRole('button', { name: 'Register open' }));
    await tick();
    expect(background).toHaveAttribute('data-active', '');

    await fireEvent.click(screen.getByRole('button', { name: 'Register open' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Remove missing' }));
    await tick();
    expect(background).toHaveAttribute('data-active', '');

    await fireEvent.click(screen.getByRole('button', { name: 'Register closed' }));
    await tick();
    expect(background).toHaveAttribute('data-inactive', '');

    await fireEvent.click(screen.getByRole('button', { name: 'Remove registered' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Remove registered' }));
    await tick();
    expect(background).toHaveAttribute('data-inactive', '');
  });

  it('releases closed drawers once they are removed', async () => {
    const drawerRefs: Array<WeakRef<object>> = [];

    render(DrawerProviderHost, {
      mode: 'leak',
      drawerRefs,
    });

    await fireEvent.click(screen.getByRole('button', { name: 'Register closed drawers' }));
    expect(drawerRefs).toHaveLength(10);

    await collectGarbage();

    expect(drawerRefs.filter((ref) => ref.deref() !== undefined)).toHaveLength(0);
  });

  it('synchronizes and restores visual state on Drawer.Indent', async () => {
    const { rerender } = render(DrawerProviderHost, {
      mode: 'visual',
      showIndent: true,
      manualDrawer,
      missingDrawer,
    });
    const indent = screen.getByTestId('indent');

    await fireEvent.click(screen.getByRole('button', { name: 'Set visual state' }));
    expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0.5');
    expect(indent.style.getPropertyValue('--drawer-height')).toBe('120px');

    await fireEvent.click(screen.getByRole('button', { name: 'Clear progress' }));
    expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
    expect(indent.style.getPropertyValue('--drawer-height')).toBe('120px');

    await fireEvent.click(screen.getByRole('button', { name: 'Clear height' }));
    expect(indent.style.getPropertyValue('--drawer-height')).toBe('');

    await fireEvent.click(screen.getByRole('button', { name: 'Set invalid visual state' }));
    expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
    expect(indent.style.getPropertyValue('--drawer-height')).toBe('');

    await fireEvent.click(screen.getByRole('button', { name: 'Set visual state' }));
    await rerender({
      mode: 'visual',
      showIndent: false,
      manualDrawer,
      missingDrawer,
    });
    await tick();
    expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
    expect(indent.style.getPropertyValue('--drawer-height')).toBe('');
  });

  it('allows indent parts to render without a provider', () => {
    render(DrawerProviderHost, { mode: 'no-provider' });

    expect(screen.getByTestId('indent')).toHaveAttribute('data-inactive', '');
    expect(screen.getByTestId('background')).toHaveAttribute('data-inactive', '');
  });
});
