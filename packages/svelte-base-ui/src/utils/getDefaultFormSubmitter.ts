export type DefaultFormSubmitter = HTMLButtonElement | HTMLInputElement;

export function getDefaultFormSubmitter(form: HTMLFormElement | null): DefaultFormSubmitter | null {
  if (!form) {
    return null;
  }

  for (const candidate of form.elements) {
    const tagName = candidate.tagName;

    if (tagName === 'BUTTON' || tagName === 'INPUT') {
      const button = candidate as HTMLButtonElement | HTMLInputElement;

      if (button.type === 'submit') {
        return button;
      }
    }
  }

  return null;
}
