import { inject, signal } from '@angular/core';
import { ArticleApi } from './article-api';
import { readSalesOrderDetail } from './sales-api';

/** The numbers of sales orders another record knows by ID only. */
export class SalesOrderNumbers {
  private readonly api = inject(ArticleApi);
  private readonly numbers = signal<ReadonlyMap<string, string>>(new Map());

  of(id: string) {
    return this.numbers().get(id);
  }

  async read(ids: readonly (string | null | undefined)[], signal: AbortSignal) {
    if (!this.api.canReadSales()) return;
    const headers = this.api.requestHeaders();
    const fresh = new Set(
      ids.filter((id): id is string => !!id && !this.numbers().has(id)),
    );
    await Promise.all(
      [...fresh].map(async (id) => {
        const read = await readSalesOrderDetail(id, headers, signal);
        const number = read.kind === 'found' && read.order.orderNumber;
        if (number && !signal.aborted)
          this.numbers.update((known) => new Map(known).set(id, number));
      }),
    );
  }
}
