export function stringifyLocale(locale: Intl.LocalesArgument | undefined): string {
  if (locale == null) {
    return '';
  }
  if (typeof locale === 'string') {
    return locale;
  }
  if (Array.isArray(locale)) {
    return locale.map((l) => String(l)).join(',');
  }
  return String(locale);
}
