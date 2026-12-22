import { expect, test } from '@playwright/test';
import { messages, type Message } from '../src/messages';
import { deviationText } from '../src/supplier-invoice-deviations';

// The sentences Procurement writes (services/procurement/src/supplier_invoices.rs).
const german = {
  'Line 1: 5 × 12.40 per 100 is 0.62, but the line says 1062.00':
    'Position 1: 5 × 12,40 je 100 ergibt 0,62, in der Position steht 1.062,00',
  'VAT 5.5% of 1000.00 is 55.00, but the invoice says 190.00':
    '5,5 % USt. auf 1.000,00 ergeben 55,00, auf der Rechnung steht 190,00',
  'Purchase order PO-1000 was not found':
    'Die Bestellung PO-1000 wurde nicht gefunden',
  'The invoice is from Muster (Nord) GmbH, but purchase order PO-1 is with Beispiel AG':
    'Die Rechnung ist von Muster (Nord) GmbH, die Bestellung PO-1 ging an Beispiel AG',
  'Price for Plate 1000 19.00 instead of 18.50 as ordered':
    'Preis für Plate 1000 19,00 statt 18,50 wie bestellt',
  'M8: long: 2 invoiced here and 10 on earlier invoices, but 1000 ordered':
    'M8: long: 2 hier und 10 auf früheren Rechnungen berechnet, aber 1.000 bestellt',
  'M8: 5 invoiced here, but only 0 received':
    'M8: 5 hier berechnet, aber nur 0 eingegangen',
  'Something new': 'Something new',
};

for (const [sentence, text] of Object.entries(german))
  test(`says "${sentence}" in German`, () => {
    expect(
      deviationText(sentence, 'de', (key: Message) => messages.de[key]),
    ).toBe(text);
    // English stays as Procurement wrote it, but for the grouping of figures.
    expect(
      deviationText(sentence, 'en', (key: Message) => messages.en[key]).replace(
        /(\d),(\d{3})/g,
        '$1$2',
      ),
    ).toBe(sentence);
  });
