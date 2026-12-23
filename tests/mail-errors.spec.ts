import { expect, test } from '@playwright/test';
import { mailErrorText } from '../src/mail-errors';
import { messages, type Message } from '../src/messages';

test('Mail problems reported by Documents are said in German', () => {
  const german = (error: string) =>
    mailErrorText(error, (key: Message) => messages.de[key]);
  expect(german('archives are not processed')).toBe(
    'Archive werden nicht verarbeitet',
  );
  expect(
    german(
      'The mail is larger than the 25 MB limit and was not taken; it stays in the mailbox',
    ),
  ).toBe('die Mail ist größer als 25 MB und bleibt im Postfach');
  expect(german('The server refused the message or a recipient')).toBe(
    'Der Server hat die Mail oder einen Empfänger abgelehnt.',
  );
  expect(german('Enter a port between 1 and 65535')).toBe(
    'Gib einen Port zwischen 1 und 65535 ein.',
  );
  // A reason this version does not know stays readable.
  expect(german('something new')).toBe('something new');
});
