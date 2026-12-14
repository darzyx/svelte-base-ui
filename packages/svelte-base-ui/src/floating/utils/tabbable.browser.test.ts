import { afterEach, expect, it } from 'vitest';
import { isTabbable, tabbable } from './tabbable.js';

afterEach(() => {
  document.body.innerHTML = '';
});

it('keeps visible descendants of display: contents ancestors in the tab order', () => {
  const wrapper = document.createElement('div');
  const button = document.createElement('button');

  wrapper.style.display = 'contents';
  wrapper.tabIndex = 0;
  wrapper.append(button);
  document.body.append(wrapper);

  expect(isTabbable(wrapper)).toBe(false);
  expect(isTabbable(button)).toBe(true);
  expect(tabbable(document.body)).toContain(button);
  expect(tabbable(document.body)).not.toContain(wrapper);
});

it('excludes descendants of block content-visibility:hidden ancestors from the tab order', () => {
  const wrapper = document.createElement('div');
  const button = document.createElement('button');

  wrapper.style.setProperty('content-visibility', 'hidden');
  wrapper.append(button);
  document.body.append(wrapper);

  expect(isTabbable(button)).toBe(false);
  expect(tabbable(document.body)).not.toContain(button);
});

it('keeps descendants of display: contents content-visibility:hidden ancestors in the tab order', () => {
  const wrapper = document.createElement('div');
  const button = document.createElement('button');

  wrapper.style.display = 'contents';
  wrapper.style.setProperty('content-visibility', 'hidden');
  wrapper.append(button);
  document.body.append(wrapper);

  expect(isTabbable(button)).toBe(true);
  expect(tabbable(document.body)).toContain(button);
});

it('keeps descendants of inline content-visibility:hidden ancestors in the tab order', () => {
  const wrapper = document.createElement('div');
  const button = document.createElement('button');

  wrapper.style.display = 'inline';
  wrapper.style.setProperty('content-visibility', 'hidden');
  wrapper.append(button);
  document.body.append(wrapper);

  expect(isTabbable(button)).toBe(true);
  expect(tabbable(document.body)).toContain(button);
});

it('keeps content-visibility:hidden candidates in the tab order', () => {
  const button = document.createElement('button');
  button.style.setProperty('content-visibility', 'hidden');
  document.body.append(button);

  expect(isTabbable(button)).toBe(true);
  expect(tabbable(document.body)).toContain(button);
});

it('keeps zero-size elements in the tab order', () => {
  const element = document.createElement('div');
  element.tabIndex = 0;
  element.style.width = '0';
  element.style.height = '0';
  element.style.padding = '0';
  element.style.border = '0';
  document.body.append(element);

  expect(isTabbable(element)).toBe(true);
  expect(tabbable(document.body)).toContain(element);
});
