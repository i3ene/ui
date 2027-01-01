import { readWorkMail, type WorkMail } from './mail-work-api';
import type { Message } from './messages';
import { readPartner } from './partner-api';
import type { QuotationPrefill } from './quotation-offer-form';
import { isQuotationSku } from './sales-quotation-api';

/** Articles and quantities a customer's mail asks for: Documents' reading
 * of it, else "2 x MCH-1001" or "2 Stück MCH-1001" in its text. */
function mailLines(mail: WorkMail): QuotationPrefill['lines'] {
  const lines = new Map<string, string>();
  for (const line of mail.analysis?.lines ?? []) {
    const sku = line.article.toUpperCase();
    if (isQuotationSku(sku) && /\d/.test(sku) && !lines.has(sku))
      lines.set(sku, String(line.quantity));
  }
  if (!lines.size)
    for (const match of (mail.text ?? '').matchAll(
      /(?:^|[\s|·])(\d{1,4})\s*(?:x|×|stk\.?|stück|pcs\.?|st\.|ea)?(?:\s*[|·:])?\s+([A-Za-z0-9]+-[A-Za-z0-9-]+)/giu,
    )) {
      const sku = match[2].toUpperCase();
      if (/\d/.test(sku) && Number(match[1]) > 0 && !lines.has(sku))
        lines.set(sku, String(Number(match[1])));
    }
  return [...lines].slice(0, 50).map(([sku, pieces]) => ({ sku, pieces }));
}

export type MailPrefill = {
  mail: WorkMail;
  prefill: QuotationPrefill;
  notice: Message;
};

/** The customer, their order number, articles and quantities a mail names, for the person to
 * check in a new quotation or order. */
export async function readMailPrefill(
  id: string,
  headers: Record<string, string>,
  signal: AbortSignal,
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
  const lines = mailLines(mail);
  // Says "filled in" only for what the mail really gave.
  const notice =
    customer && lines.length
      ? 'quotationFromMail'
      : customer || lines.length
        ? 'quotationFromMailPartly'
        : 'quotationFromMailNone';
  const reference = mail.analysis?.customerOrderNumber;
  return {
    mail,
    prefill: { customer, lines, ...(reference ? { reference } : {}) },
    notice,
  };
}
