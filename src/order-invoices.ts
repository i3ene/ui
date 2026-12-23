import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { ArticleApi } from './article-api';
import type { OwnerRead } from './owner-client';
import { Preferences } from './preferences';
import { recordScopeQuery } from './record-links';
import { RecordCell, RecordList, type RecordColumn } from './record-list';
import {
  readOrderInvoices,
  salesInvoicesRoute,
  type InvoiceItem,
} from './sales-invoice-api';
import { Feedback, StatusLabel } from './ui';
import { status, Values } from './values';

// The invoices of an order (core#806), oldest first, cancelled ones included.
@Component({
  selector: 'nabs-order-invoices',
  imports: [Feedback, RecordCell, RecordList, StatusLabel],
  template: `
    @if (loaded(); as invoices) {
      @if (invoices.kind !== 'ok' || invoices.value.length) {
        <section
          class="min-w-0 rounded-lg border bg-card p-4 text-card-foreground [overflow-wrap:anywhere] @container"
          aria-labelledby="sales-order-invoices-heading"
        >
          <h2
            id="sales-order-invoices-heading"
            class="mt-0 mb-3 text-base font-semibold"
          >
            {{ t()('salesInvoiceList') }}
          </h2>
          @if (invoices.kind === 'ok') {
            <nabs-record-list
              key="id"
              [caption]="t()('salesInvoiceList')"
              [hideCaption]="true"
              [columns]="columns()"
              [rows]="invoices.value"
            >
              <ng-template
                [nabsCellOf]="invoices.value"
                nabsCell="status"
                let-item
              >
                @let state = invoiceStatus(item.status);
                <nabs-status-label [tone]="state.tone" [icon]="state.icon">{{
                  t()(state.label)
                }}</nabs-status-label>
              </ng-template>
            </nabs-record-list>
          } @else {
            <nabs-feedback
              tone="error"
              [message]="t()('invoicesUnavailable')"
            />
          }
        </section>
      }
    }
  `,
})
export class OrderInvoices {
  private readonly api = inject(ArticleApi);
  protected readonly t = inject(Preferences).t;
  private readonly format = inject(Values).format;
  readonly orderId = input.required<string>();
  protected readonly loaded = signal<OwnerRead<InvoiceItem[]> | null>(null);
  protected readonly invoiceStatus = (state: string) =>
    status('invoice', state);
  protected readonly columns = computed((): RecordColumn<InvoiceItem>[] => {
    const t = this.t();
    const format = this.format();
    const queryParams = recordScopeQuery(this.api.grant());
    return [
      {
        key: 'number',
        label: t('invoice'),
        header: true,
        value: (item) => item.number,
        link: (item) => ({ route: [salesInvoicesRoute, item.id], queryParams }),
      },
      {
        key: 'due',
        label: t('invoiceDueDate'),
        value: (item) => format.date(item.dueDate),
      },
      {
        key: 'total',
        label: t('invoiceTotal'),
        numeric: true,
        value: (item) => format.money(item.total),
      },
      {
        key: 'remaining',
        label: t('invoiceRemaining'),
        numeric: true,
        value: (item) => format.money(item.remaining),
      },
      { key: 'status', label: t('salesOrderStatus') },
    ];
  });

  constructor() {
    effect((onCleanup) => {
      const id = this.orderId();
      this.loaded.set(null);
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      const { signal } = controller;
      void readOrderInvoices(id, this.api.requestHeaders(), signal).then(
        (result) => {
          if (!signal.aborted) this.loaded.set(result);
        },
      );
    });
  }
}
