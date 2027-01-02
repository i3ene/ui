import { salesOrderRead } from './article-api';
import { readWorkMail, type WorkMail } from './mail-work-api';
import type { Message } from './messages';
import { readPartner } from './partner-api';
import type { QuotationPrefill } from './quotation-offer-form';
import { readSalesDirectory } from './sales-directory-api';
import { isQuotationSku, suggestArticles } from './sales-quotation-api';

type Asked = { article: string; quantity: number; otherQuantity?: number };

/** Articles and quantities a customer's mail asks for: Documents' reading
 * of it, else "2 x MCH-1001" or "2 Stück MCH-1001" in its text. */
function asked(mail: WorkMail): Asked[] {
  const read = mail.analysis?.lines ?? [];
  if (read.length) return read;
  return [
    ...(mail.text ?? '').matchAll(
      /(?:^|[\s|·])(\d{1,4})\s*(?:x|×|stk\.?|stück|pcs\.?|st\.|ea)?(?:\s*[|·:])?\s+([A-Za-z0-9]+-[A-Za-z0-9-]+)/giu,
    ),
  ]
    .map((match) => ({ article: match[2], quantity: Number(match[1]) }))
    .filter((line) => /\d/.test(line.article) && line.quantity > 0);
}

const compact = (text: string) =>
  text.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();

/** The catalog number of an article as the mail writes it: the number itself,
 * one that differs only in its hyphens, or the only match. */
async function catalogNumber(
  article: string,
  headers: Record<string, string>,
  signal: AbortSignal,
): Promise<string | null> {
  const found = await suggestArticles(article, headers, signal);
  const written = article.toUpperCase();
  if (found.kind !== 'found')
    return isQuotationSku(written) && /\d/.test(written) ? written : null;
  const skus = found.articles.map(({ sku }) => sku);
  if (skus.includes(written)) return written;
  const same = skus.filter((sku) => compact(sku) === compact(article));
  if (same.length === 1) return same[0];
  return skus.length === 1 ? skus[0] : null;
}

export type MailPrefill = {
  mail: WorkMail;
  prefill: QuotationPrefill;
  notice: Message;
  /** Asked for, but no single article of the catalog: a person chooses. */
  open: Asked[];
  /** The mail's text and its attachment state different quantities. */
  differing: { sku: string; quantity: number; otherQuantity: number }[];
  /** Orders that already carry the customer's order number. */
  orders: { id: string; number: string | null }[];
};

/** The customer, their order number, articles and quantities a mail names, for the person to
 * check in a new quotation or order. */
export async function readMailPrefill(
  id: string,
  headers: Record<string, string>,
  signal: AbortSignal,
  permissions: readonly string[] = [],
): Promise<MailPrefill | null> {
  const read = await readWorkMail(id, headers, signal);
  if (read.kind !== 'ok') return null;
  const mail = read.value;
  const partner = mail.references.find(
    (ref) => ref.kind === 'partner' && ref.id,
  )?.id;
  const found = partner ? await readPartner(headers, signal, partner) : null;
  const customer =
    found?.kind === 'ready'
      ? {
          id: found.partner.id,
          code: found.partner.code,
          name: found.partner.name,
        }
      : null;
  const reference = mail.analysis?.customerOrderNumber;
  const wanted = asked(mail).slice(0, 50);
  const [skus, saved] = await Promise.all([
    Promise.all(
      wanted.map(({ article }) => catalogNumber(article, headers, signal)),
    ),
    reference && customer && permissions.includes(salesOrderRead)
      ? readSalesDirectory(headers, signal, {
          field: 'customer_reference',
          value: reference,
        })
      : null,
  ]);
  const lines: QuotationPrefill['lines'] = [];
  const open: Asked[] = [];
  const differing: MailPrefill['differing'] = [];
  wanted.forEach((line, index) => {
    const sku = skus[index];
    if (!sku) open.push(line);
    else if (!lines.some((known) => known.sku === sku)) {
      lines.push({ sku, pieces: String(line.quantity) });
      if (line.otherQuantity)
        differing.push({
          sku,
          quantity: line.quantity,
          otherQuantity: line.otherQuantity,
        });
    }
  });
  // Says "filled in" only for what the mail really gave.
  const notice =
    customer && lines.length
      ? 'quotationFromMail'
      : customer || lines.length
        ? 'quotationFromMailPartly'
        : 'quotationFromMailNone';
  return {
    mail,
    prefill: { customer, lines, ...(reference ? { reference } : {}) },
    notice,
    open,
    differing,
    orders: (saved?.kind === 'ready' ? saved.page.items : [])
      .filter(
        ({ order }) =>
          order.customer.id === customer?.id && order.status !== 'cancelled',
      )
      .map(({ order }) => ({
        id: order.id,
        number: order.orderNumber ?? null,
      })),
  };
}
