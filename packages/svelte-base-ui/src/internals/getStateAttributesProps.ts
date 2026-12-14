export type StateAttributesMapping<State> = {
  [Property in keyof State]?: (
    state: State[Property],
  ) => Record<string, string | undefined> | null;
};

export function getStateAttributesProps<State extends Record<string, any>>(
  state: State,
  customMapping?: StateAttributesMapping<State>,
): Record<string, string> {
  const props: Record<string, string> = {};

  for (const key in state) {
    if (!Object.prototype.hasOwnProperty.call(state, key)) {
      continue;
    }
    const value = state[key];

    if (customMapping && Object.prototype.hasOwnProperty.call(customMapping, key)) {
      const customProps = customMapping[key]!(value);
      if (customProps != null) {
        for (const attr in customProps) {
          if (Object.prototype.hasOwnProperty.call(customProps, attr)) {
            const attrVal = customProps[attr];
            if (attrVal !== undefined) {
              props[attr] = attrVal;
            }
          }
        }
      }
      continue;
    }

    if (value === true) {
      props[`data-${key.toLowerCase()}`] = '';
    } else if (value) {
      props[`data-${key.toLowerCase()}`] = String(value);
    }
  }

  return props;
}
