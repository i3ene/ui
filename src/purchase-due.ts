import { Component, computed, inject, input } from '@angular/core';
import type { Message } from './messages';
import type { OrderPurchaseOrder } from './order-purchasing-api';
import { Preferences } from './preferences';
import { Values } from './values';

/** A purchase order's one due date with where it comes from: the supplier's
 * confirmation (by mail or entered) or, until then, the expected date. */
@Component({
  selector: 'nabs-purchase-due',
  template: `{{ format().date(order().dueDate) }}
    @if (origin(); as text) {
      <span class="text-muted-foreground">({{ t()(text) }})</span>
    }`,
})
export class PurchaseDue {
  protected readonly t = inject(Preferences).t;
  protected readonly format = inject(Values).format;
  readonly order =
    input.required<
      Pick<
        OrderPurchaseOrder,
        'dueDate' | 'dueSource' | 'confirmation' | 'state'
      >
    >();
  protected readonly origin = computed((): Message | null => {
    const order = this.order();
    if (order.dueSource === 'expected')
      // Nobody waits for a confirmation once everything has arrived.
      return ['received', 'cancelled'].includes(order.state)
        ? null
        : 'purchaseDueExpected';
    return order.confirmation?.mailId
      ? 'purchaseDueConfirmedByMail'
      : 'purchaseDueConfirmed';
  });
}
