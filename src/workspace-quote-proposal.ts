import type { Message } from './messages';
import { type SupplierQuoteTerms } from './supplier-quote-api';

export interface WorkspaceQuoteProposal {
  quantity: SupplierQuoteTerms['quantity'] | null;
  amount: string | null;
  currency: SupplierQuoteTerms['unit_price']['currency'] | null;
  basis: string | null;
  priceUnit: string | null;
  reportedPackSize: string | null;
  missing: readonly Message[];
}
