// Countries offered for an address: the EU, EFTA and the usual trading
// partners; the owners accept any ISO 3166 code.
const countryCodes: readonly string[] = [
  'AT',
  'AU',
  'BE',
  'BG',
  'BR',
  'CA',
  'CH',
  'CN',
  'CY',
  'CZ',
  'DE',
  'DK',
  'EE',
  'ES',
  'FI',
  'FR',
  'GB',
  'GR',
  'HR',
  'HU',
  'IE',
  'IN',
  'IS',
  'IT',
  'JP',
  'KR',
  'LI',
  'LT',
  'LU',
  'LV',
  'MT',
  'MX',
  'NL',
  'NO',
  'NZ',
  'PL',
  'PT',
  'RO',
  'RS',
  'SE',
  'SG',
  'SI',
  'SK',
  'TR',
  'UA',
  'US',
  'ZA',
];

/** The languages documents are printed in; another saved one stays choosable. */
export function languageChoices(locale: string, saved = '') {
  const names = new Intl.DisplayNames([locale], { type: 'language' });
  return [...new Set(['de', 'en', saved])]
    .filter((code) => /^[a-z]{2}$/u.test(code))
    .map((code) => ({ code, name: names.of(code) ?? code }));
}

/** The countries to choose from, by name in the reader's language; a saved
 * one outside the list stays choosable. */
export function countryChoices(locale: string, saved: string) {
  const names = new Intl.DisplayNames([locale], { type: 'region' });
  const codes = countryCodes.includes(saved)
    ? countryCodes
    : [...countryCodes, saved].filter((code) => /^[A-Z]{2}$/u.test(code));
  return codes
    .map((code) => ({ code, name: names.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}
