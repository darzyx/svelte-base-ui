# Drawer

A touch-friendly panel that slides in from the edge of the screen with swipe-to-dismiss gestures, snap points, nested drawer coordination, background indent effects, and virtual keyboard awareness.

## Import

```ts
import { Drawer } from 'svelte-base-ui/drawer';
```

## Anatomy

```svelte
<Drawer.Provider>
  <Drawer.IndentBackground>
    <Drawer.Indent>
      <Drawer.Root>
        <Drawer.Trigger>Open Drawer</Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Backdrop />
          <Drawer.Viewport>
            <Drawer.Popup>
              <Drawer.Content>
                <Drawer.Title>Notifications</Drawer.Title>
                <Drawer.Description>Recent updates</Drawer.Description>
                <Drawer.Close>Close</Drawer.Close>
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
    </Drawer.Indent>
  </Drawer.IndentBackground>
</Drawer.Provider>
```

## Parts

- `Drawer.Provider`, `Drawer.VirtualKeyboardProvider`, `Drawer.Root`, `Drawer.Trigger`, `Drawer.Portal`, `Drawer.Backdrop`, `Drawer.Viewport`, `Drawer.Popup`, `Drawer.Content`, `Drawer.Title`, `Drawer.Description`, `Drawer.Close`, `Drawer.SwipeArea`, `Drawer.Indent`, `Drawer.IndentBackground`, `Drawer.Handle` / `Drawer.createHandle<Payload>()`.
