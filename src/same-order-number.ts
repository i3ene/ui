import { Component, effect, inject, input, signal } from '@angular/core';
import { ArticleApi } from './article-api';
import { Preferences } from './preferences';
import { RecordLink } from './record-link';
import { readSalesDirectory } from './sales-directory-api';

/** Beside the customer's order number: the customer's other orders that carry
 * it too, so an order entered twice shows before the goods go out twice. */
@Component({
  selector: 'nabs-same-order-number',
  imports: [RecordLink],
  template: `
    @for (order of others(); track order.id) {
      {{ $first ? '· ' + t()('customerReferenceAlsoOn') : ', ' }}
      <nabs-record-link kind="sales-order" [ref]="order.id">{{
        order.number ?? t()('salesStatusDraft')
      }}</nabs-record-link>
    }
  `,
})
export class SameOrderNumber {
  readonly reference = input.required<string>();
  readonly orderId = input.required<string>();
  readonly customerId = input.required<string | undefined>();
  private readonly api = inject(ArticleApi);
  protected readonly t = inject(Preferences).t;
  protected readonly others = signal<{ id: string; number: string | null }[]>(
    [],
  );

  constructor() {
    effect((cleanup) => {
      const own = this.orderId();
      const customer = this.customerId();
      const filter = {
        field: 'customer_reference' as const,
        value: this.reference(),
      };
      this.api.scopedContext();
      this.others.set([]);
      if (!customer || !this.api.credentialStillCurrent()) return;
      const controller = new AbortController();
      cleanup(() => controller.abort());
      const { signal } = controller;
      void readSalesDirectory(this.api.requestHeaders(), signal, filter).then(
        (read) => {
          if (read.kind !== 'ready' || signal.aborted) return;
          this.others.set(
            read.page.items
              .map(({ order }) => order)
              .filter(
                ({ id, customer: { id: of }, status }) =>
                  id !== own && of === customer && status !== 'cancelled',
              )
              .map(({ id, orderNumber }) => ({
                id,
                number: orderNumber ?? null,
              })),
          );
        },
      );
    });
  }
}
