import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import AutocompleteValueHost from '../__fixtures__/AutocompleteValueHost.svelte';

describe('<Autocomplete.Value />', () => {
  describe('prop: children', () => {
    it('renders current input value via snippet child', () => {
      render(AutocompleteValueHost, { scenario: 'snippet-default' });
      expect(screen.getByTestId('value')).toHaveTextContent('hel');
    });

    it('renders snippet child with empty string when no value typed', () => {
      render(AutocompleteValueHost, { scenario: 'snippet-empty' });
      expect(screen.getByTestId('value')).toHaveTextContent('empty');
    });

    it('overrides the display when children is static content', () => {
      render(AutocompleteValueHost, { scenario: 'static-text' });
      expect(screen.getByText('Custom Display Text')).not.toBe(null);
    });

    it('renders complex static children', () => {
      render(AutocompleteValueHost, { scenario: 'static-complex' });
      const element = screen.getByTestId('complex');
      expect(element.querySelector('strong')).toHaveTextContent('Bold');
      expect(element.querySelector('em')).toHaveTextContent('italic');
    });
  });
});
