import { messages, type Message } from './messages';
import { formatDecimal } from './values';

// Procurement explains a deviation in English. These English messages are its
// sentences word for word, so each one also tells how to read the values out;
// a sentence not listed here is shown as it came.
const sentences = [
  'siDeviationLineAmount',
  'siDeviationLineTotal',
  'siDeviationNetTotal',
  'siDeviationVatAmount',
  'siDeviationVatRate',
  'siDeviationVatBasis',
  'siDeviationVatMissing',
  'siDeviationVatTotal',
  'siDeviationGrossTotal',
  'siDeviationAmountDue',
  'siDeviationCreditNote',
  'siDeviationNoOrder',
  'siDeviationOrderNotFound',
  'siDeviationOrderNotSent',
  'siDeviationOrderCancelled',
  'siDeviationSupplier',
  'siDeviationCurrency',
  'siDeviationNotOrdered',
  'siDeviationUnit',
  'siDeviationPrice',
  'siDeviationOverOrderBefore',
  'siDeviationOverOrder',
  'siDeviationNotReceivedBefore',
  'siDeviationNotReceived',
] satisfies Message[];

// Figures are written in the reader's way; names and numbers of records stay.
const figures = new Set(
  'percent quantity price orderPrice before ordered received basis expected stated'.split(
    ' ',
  ),
);

const rules = sentences.map((message) => {
  const pattern = messages.en[message]
    .replace(/[.()?]/g, '\\$&')
    .replace(/\{(\w+)\}/g, (_, name: string) =>
      figures.has(name)
        ? `(?<${name}>-?[\\d.]+(?: per [\\d.]+)?)`
        : `(?<${name}>.+)`,
    );
  return { message, pattern: new RegExp(`^${pattern}$`) };
});

/** What a check found, in the reader's language. */
export function deviationText(
  sentence: string,
  locale: string,
  t: (key: Message) => string,
) {
  for (const { message, pattern } of rules) {
    const values = pattern.exec(sentence)?.groups;
    if (!values && !pattern.test(sentence)) continue;
    return t(message).replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = values?.[name] ?? '';
      return figures.has(name)
        ? value
            .replace(/-?\d+(?:\.(\d+))?/g, (figure, decimals?: string) =>
              formatDecimal(locale, figure, { min: decimals?.length ?? 0 }),
            )
            .replace(' per ', ` ${t('siDeviationPer')} `)
        : value;
    });
  }
  return sentence;
}
