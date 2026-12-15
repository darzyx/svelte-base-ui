export type OTPValidationType = 'numeric' | 'alpha' | 'alphanumeric' | 'none';

interface OTPValidationConfig {
  slotPattern: string;
  getRootPattern: (length: number) => string;
  regexp: RegExp;
  inputMode: 'numeric' | 'text';
}

const OTP_VALIDATION_CONFIG: Record<Exclude<OTPValidationType, 'none'>, OTPValidationConfig> = {
  numeric: {
    slotPattern: '\\d{1}',
    getRootPattern: (length) => `\\d{${length}}`,
    regexp: /[^\d]/g,
    inputMode: 'numeric',
  },
  alpha: {
    slotPattern: '[a-zA-Z]{1}',
    getRootPattern: (length) => `[a-zA-Z]{${length}}`,
    regexp: /[^a-zA-Z]/g,
    inputMode: 'text',
  },
  alphanumeric: {
    slotPattern: '[a-zA-Z0-9]{1}',
    getRootPattern: (length) => `[a-zA-Z0-9]{${length}}`,
    regexp: /[^a-zA-Z0-9]/g,
    inputMode: 'text',
  },
};

export function getOTPValidationConfig(
  validationType: OTPValidationType,
): OTPValidationConfig | null {
  if (validationType === 'none') {
    return null;
  }
  return OTP_VALIDATION_CONFIG[validationType];
}

export function stripOTPWhitespace(value: string | null | undefined): string {
  return (value ?? '').replace(/\s/g, '');
}

function applyOTPValidation(value: string, validation: OTPValidationConfig | null): string {
  return validation ? value.replace(validation.regexp, '') : value;
}

export function normalizeOTPValueWithDetails(
  value: string | null | undefined,
  length: number,
  validationType: OTPValidationType,
  normalizeValue?: ((value: string) => string) | undefined,
): readonly [value: string, didRejectCharacters: boolean] {
  const strippedValue = stripOTPWhitespace(value);
  const validation = getOTPValidationConfig(validationType);
  let normalizedValue = applyOTPValidation(strippedValue, validation);
  let didRejectCharacters = strippedValue.length > normalizedValue.length;

  if (normalizeValue) {
    const customNormalizedValue = normalizeValue(normalizedValue);
    didRejectCharacters ||= normalizedValue.length > customNormalizedValue.length;
    normalizedValue = applyOTPValidation(customNormalizedValue, validation);
    didRejectCharacters ||= customNormalizedValue.length > normalizedValue.length;
  }

  const maxLength = length < 0 ? 0 : length;
  const normalizedCharacters = Array.from(normalizedValue);

  return [
    normalizedCharacters.slice(0, maxLength).join(''),
    didRejectCharacters || normalizedCharacters.length > maxLength,
  ];
}

export function normalizeOTPValue(
  value: string | null | undefined,
  length: number,
  validationType: OTPValidationType,
  normalizeValue?: ((value: string) => string) | undefined,
): string {
  return normalizeOTPValueWithDetails(value, length, validationType, normalizeValue)[0];
}

export function replaceOTPValue(
  currentValue: string,
  index: number,
  nextValue: string,
  length: number,
  validationType: OTPValidationType,
  normalizeValue?: ((value: string) => string) | undefined,
): string {
  const normalizedValue = normalizeOTPValue(nextValue, length, validationType, normalizeValue);
  const chars = Array.from(currentValue);
  const nextChars = Array.from(normalizedValue);
  const prefix = chars.slice(0, index).join('');
  const suffix = chars.slice(index + nextChars.length).join('');
  return normalizeOTPValue(
    `${prefix}${normalizedValue}${suffix}`,
    length,
    validationType,
    normalizeValue,
  );
}

export function removeOTPCharacter(currentValue: string, index: number): string {
  const chars = Array.from(currentValue);
  if (index < 0 || index >= chars.length) {
    return currentValue;
  }
  return `${chars.slice(0, index).join('')}${chars.slice(index + 1).join('')}`;
}
