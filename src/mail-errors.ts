import type { Message } from './messages';

// Documents reports in English why a mailbox could not be read, a mail could
// not be sent or an attachment was not taken.
const errors: Record<string, Message> = {
  'The server could not be reached; check the host name and port':
    'mbErrorUnreachable',
  'The server did not answer in time': 'mbErrorTimeout',
  'The secure connection failed; check the TLS setting and the port, or the server certificate is not trusted':
    'mbErrorSecure',
  'The server rejected the user name or password': 'mbErrorLogin',
  'The configured folder does not exist on the server': 'mbErrorFolder',
  'The server refused the message or a recipient': 'mbErrorRefused',
  'The server answered in an unexpected way': 'mbErrorProtocol',
  'Document storage is unavailable; the message stays unread and is retried':
    'mbErrorStorage',
  'The send was interrupted; the mail may have been delivered. Retry to send it again.':
    'mbErrorInterrupted',
  'archives are not processed': 'mailSkipArchive',
  'programs and scripts are not processed': 'mailSkipProgram',
  'Office files with macros are not processed': 'mailSkipMacro',
  'Office documents are not processed; ask for a PDF': 'mailSkipOffice',
  'files in the old Office or installer format are not processed':
    'mailSkipOldOffice',
  'encrypted or password-protected files are not processed':
    'mailSkipEncrypted',
  'PDF files with scripts or launch actions are not processed':
    'mailSkipActivePdf',
  'the file is damaged or not what its content claims to be': 'mailSkipDamaged',
  'HTML and other web files are not processed': 'mailSkipMarkup',
  'XML with a document type declaration is not processed': 'mailSkipDoctype',
  'only XML e-invoices (XRechnung, ZUGFeRD) are processed':
    'mailSkipNotInvoice',
  'only .txt and .csv text files are processed': 'mailSkipTextName',
  'the text file has an unknown character encoding': 'mailSkipEncoding',
  'this file type is not processed': 'mailSkipUnknown',
  'the file is empty': 'mailSkipEmpty',
  'the file is larger than the 10 MB attachment limit': 'mailSkipTooLarge',
  'a mail is processed with at most 20 attachments': 'mailSkipTooMany',
};

/** The reason in the reader's language; an unknown one as it came. */
export function mailErrorText(error: string, t: (key: Message) => string) {
  const limit = error.match(/^The mail is larger than the (\d+) MB limit/)?.[1];
  if (limit) return t('mailSkipMailTooLarge').replace('{limit}', limit);
  return Object.hasOwn(errors, error) ? t(errors[error]) : error;
}
