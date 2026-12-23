import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArticleApi } from './article-api';
import { calculationGrants, readCalculation } from './calculation-api';
import { calculationsRoute } from './calculation-list-api';
import { readMaterialCost, type MaterialCost } from './order-material-cost-api';
import { Preferences } from './preferences';
import { RecordLink } from './record-link';
import { recordScopeQuery } from './record-links';
import { RecordCell, RecordList } from './record-list';
import { Feedback } from './ui';
import { Values } from './values';

/** What the material an order used so far has cost (Procurement), next to the
 * material its calculation planned (Sales). Shown once something was used. */
@Component({
  selector: 'nabs-order-material-cost',
  imports: [Feedback, RecordCell, RecordLink, RecordList, RouterLink],
  template: `
    @let used = cost();
    @if (failed() || used?.parts?.length) {
      <section
        class="@container min-w-0 rounded-lg border bg-card p-4 text-card-foreground [overflow-wrap:anywhere]"
        aria-labelledby="order-material-cost-heading"
      >
        <h2
          id="order-material-cost-heading"
          class="mt-0 mb-3 text-base font-semibold"
        >
          {{ t()('materialCost') }}
        </h2>
        @if (failed()) {
          <nabs-feedback
            tone="error"
            [message]="t()('materialCostUnavailable')"
          />
        } @else if (used) {
          <p class="mt-0 mb-3 text-sm text-muted-foreground">
            {{ t()('materialCostHelp') }}
          </p>
          <nabs-record-list
            key="sku"
            [caption]="t()('materialCost')"
            [hideCaption]="true"
            [rows]="used.parts"
          >
            <ng-template
              [nabsCellOf]="used.parts"
              nabsCell="article"
              [label]="t()('materialCostArticle')"
              [sortValue]="(part) => part.name ?? part.sku"
              let-part
            >
              {{ part.name }}
              <span class="block font-mono text-xs text-muted-foreground"
                ><nabs-record-link kind="article" [ref]="part.sku">{{
                  part.sku
                }}</nabs-record-link></span
              >
            </ng-template>
            <ng-template
              [nabsCellOf]="used.parts"
              nabsCell="quantity"
              [label]="t()('salesQuantity')"
              [sortValue]="(part) => +part.quantity.value"
              let-part
              numeric
            >
              {{ format().quantity(part.quantity.value, part.quantity.unit) }}
            </ng-template>
            <ng-template
              [nabsCellOf]="used.parts"
              nabsCell="price"
              [label]="t()('salesUnitPrice')"
              let-part
              numeric
            >
              @if (part.price; as price) {
                {{
                  format().unitPrice(
                    price.amount,
                    price.per,
                    price.unit,
                    price.currency
                  )
                }}
              } @else {
                {{ t()('materialCostNoPrice') }}
              }
              @if (part.purchaseOrder; as number) {
                <span class="block font-mono text-xs"
                  ><nabs-record-link kind="purchase-order" [ref]="number">{{
                    number
                  }}</nabs-record-link></span
                >
              }
            </ng-template>
            <ng-template
              [nabsCellOf]="used.parts"
              nabsCell="net"
              [label]="t()('orderPurchasingNet')"
              [sortValue]="(part) => +(part.net?.amount ?? 0)"
              let-part
              numeric
            >
              @if (part.net; as net) {
                {{ format().money(net.amount, net.currency) }}
              }
            </ng-template>
          </nabs-record-list>
          <dl class="mt-3 mb-0 flex flex-wrap gap-x-8 gap-y-3">
            @if (used.total; as total) {
              <div>
                <dt class="text-sm text-muted-foreground">
                  {{ t()('materialCostSoFar') }}
                </dt>
                <dd class="m-0 font-semibold">
                  {{ format().money(total.amount, total.currency) }}
                </dd>
              </div>
            }
            @if (planned(); as amount) {
              <div>
                <dt class="text-sm text-muted-foreground">
                  {{ t()('materialCostPlanned') }}
                </dt>
                <dd class="m-0 font-semibold">
                  <a [routerLink]="calculation()" [queryParams]="scope()">{{
                    format().money(amount)
                  }}</a>
                </dd>
              </div>
            }
          </dl>
          @if (!used.total) {
            <p class="mt-3 mb-0">{{ t()('materialCostOpen') }}</p>
          }
        }
      </section>
    }
  `,
})
export class OrderMaterialCost {
  readonly orderId = input.required<string>();
  readonly quotationId = input<string | null>(null);
  /** A delivery uses material; the cost is read again after one. */
  readonly deliveries = input(0);
  private readonly api = inject(ArticleApi);
  protected readonly t = inject(Preferences).t;
  protected readonly format = inject(Values).format;
  protected readonly scope = computed(() => recordScopeQuery(this.api.grant()));
  protected readonly cost = signal<MaterialCost | null>(null);
  protected readonly failed = signal(false);
  protected readonly planned = signal<string | null>(null);
  protected readonly calculation = computed(() => [
    calculationsRoute,
    this.quotationId(),
  ]);

  constructor() {
    effect((onCleanup) => {
      const order = this.orderId();
      this.deliveries();
      this.api.scopedContext();
      if (!this.api.credentialStillCurrent()) return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      void readMaterialCost(
        order,
        this.api.requestHeaders(),
        controller.signal,
      ).then((result) => {
        if (controller.signal.aborted) return;
        this.cost.set(result.kind === 'ok' ? result.value : null);
        this.failed.set(result.kind === 'unavailable');
      });
    });
    effect((onCleanup) => {
      const quotation = this.quotationId();
      this.api.scopedContext();
      this.planned.set(null);
      if (
        !quotation ||
        !this.cost()?.parts.length ||
        !this.api.grant()?.permissions.includes(calculationGrants.read) ||
        !this.api.credentialStillCurrent()
      )
        return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      void readCalculation(
        quotation,
        this.api.requestHeaders(),
        controller.signal,
      ).then((result) => {
        if (!controller.signal.aborted && result.kind === 'ok')
          this.planned.set(result.value.figures.material);
      });
    });
  }
}
