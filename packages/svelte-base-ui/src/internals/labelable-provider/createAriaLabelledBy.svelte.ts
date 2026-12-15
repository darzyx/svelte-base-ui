type LabelSource = HTMLElement & { labels?: NodeListOf<HTMLLabelElement> | null | undefined };

function findAssociatedLabel(labelSource?: LabelSource | null): HTMLLabelElement | undefined {
  if (!labelSource) {
    return undefined;
  }

  const parent = labelSource.parentElement;
  if (parent && parent.tagName === 'LABEL') {
    return parent as HTMLLabelElement;
  }

  const controlId = labelSource.id;
  if (controlId) {
    const nextSibling = labelSource.nextElementSibling as HTMLLabelElement | null;
    if (nextSibling && nextSibling.htmlFor === controlId) {
      return nextSibling;
    }
  }

  const labels = labelSource.labels;
  return labels?.[0];
}

function getAriaLabelledBy(
  labelSource?: LabelSource | null,
  generatedLabelId?: string,
): string | undefined {
  const label = findAssociatedLabel(labelSource);
  if (!label) {
    return undefined;
  }

  if (!label.id && generatedLabelId) {
    label.id = generatedLabelId;
  }

  return label.id || undefined;
}

export interface CreateAriaLabelledByParameters {
  explicitAriaLabelledBy: () => string | undefined;
  labelId: () => string | undefined;
  getLabelSource: () => LabelSource | null;
  enableFallback: () => boolean;
  labelSourceId: () => string | undefined;
  ariaLabel: () => string | undefined;
  baseId: string;
}

export function createAriaLabelledBy(
  parameters: CreateAriaLabelledByParameters,
): () => string | undefined {
  let fallbackAriaLabelledBy = $state<string | undefined>(undefined);

  $effect(() => {
    const explicit = parameters.explicitAriaLabelledBy();
    const labelId = parameters.labelId();
    const ariaLabel = parameters.ariaLabel();
    const enableFallback = parameters.enableFallback();
    const labelSource = parameters.getLabelSource();
    const labelSourceId = parameters.labelSourceId();

    const hasAriaLabel = Boolean(ariaLabel?.trim());
    const generatedLabelId = labelSourceId
      ? `${labelSourceId}-label`
      : `${parameters.baseId}-label`;

    const next =
      explicit || labelId || hasAriaLabel || !enableFallback
        ? undefined
        : getAriaLabelledBy(labelSource, generatedLabelId);

    if (fallbackAriaLabelledBy !== next) {
      fallbackAriaLabelledBy = next;
    }
  });

  return () => {
    const explicit = parameters.explicitAriaLabelledBy();
    const ariaLabel = parameters.ariaLabel();
    const hasAriaLabel = Boolean(ariaLabel?.trim());
    const implicitLabelId = hasAriaLabel ? undefined : parameters.labelId();
    return explicit ?? implicitLabelId ?? fallbackAriaLabelledBy;
  };
}
