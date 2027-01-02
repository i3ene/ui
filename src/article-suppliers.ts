import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { ActionIcon } from './action-icon';
import { ArticleApi, type Article } from './article-api';
import {
  eurPerEach,
  isEurPerEach,
  isSupplierArticleNumber,
  maxFurtherSuppliers,
  preferSupplier,
  setFurtherSuppliers,
  type ArticleCommercial,
  type CommercialResult,
  type FurtherSupplier,
} from './article-commercial-api';
import { entryProblem, focusField } from './entry-problem';
import type { Message } from './messages';
import {
  partnersRoute,
  readPartner,
  type PartnerReference,
} from './partner-api';
import { Preferences } from './preferences';
import { RecordIcon } from './record-icon';
import { RecordCell, RecordList, type RecordColumn } from './record-list';
import { SalesCustomerSearch } from './sales-customer-search';
import { shownDecimal } from './typed-number';
import { Feedback } from './ui';
import { unitName, Values } from './values';

type Named = Pick<PartnerReference, 'id' | 'code' | 'name'>;
const text = () => new FormControl('', { nonNullable: true });
const refusals: Record<
  Exclude<CommercialResult['kind'], 'saved' | 'invalid'>,
  Message
> = {
  conflict: 'articleCommercialConflict',
  denied: 'articleCommercialDenied',
  missing: 'missing',
  unavailable: 'unavailable',
};

/** Who else sells the article: the same part, each supplier with its own
 * article number, price and lead time. Each change is saved at once. */
@Component({
  selector: 'nabs-article-suppliers',
  imports: [
    ActionIcon,
    Feedback,
    HlmButtonImports,
    HlmDialogImports,
    HlmInputImports,
    HlmLabelImports,
    ReactiveFormsModule,
    RecordCell,
    RecordIcon,
    RecordList,
    RouterLink,
    SalesCustomerSearch,
  ],
  template: `
    @if (rows().length || writable()) {
      <h3 class="mt-4 mb-2 text-sm font-semibold">
        {{ t()('articleFurtherSuppliers') }}
      </h3>
      @if (rows().length) {
        <nabs-record-list
          [caption]="t()('articleFurtherSuppliers')"
          [hideCaption]="true"
          [phoneSort]="false"
          [columns]="columns()"
          [rows]="rows()"
          key="partnerId"
        >
          <ng-template nabsCell="supplier" [nabsCellOf]="rows()" let-row>
            @if (names().get(row.partnerId); as named) {
              <a
                [routerLink]="[partnersRoute, named.id]"
                [queryParams]="scopeQuery()"
                ><nabs-record-icon
                  class="me-1.5 align-[-0.15em]"
                  kind="partner"
                /><bdi>{{ named.name }}</bdi></a
              >
            } @else {
              {{ t()('articleSupplierRecorded') }}
            }
          </ng-template>
          <ng-template nabsCell="price" [nabsCellOf]="rows()" let-row>
            {{ price(row) }}
            @if (row.purchasePriceBreaks.length) {
              <small class="block text-muted-foreground">{{
                t()('articleFurtherSupplierBreaks')
              }}</small>
            }
          </ng-template>
          <ng-template nabsCell="actions" [nabsCellOf]="rows()" let-row>
            <div class="flex justify-end gap-1">
              @if (api.canSeePurchasePrices()) {
                <button
                  hlmBtn
                  variant="ghost"
                  size="icon"
                  type="button"
                  [disabled]="busy()"
                  [title]="t()('articleFurtherSupplierPreferHint')"
                  [attr.aria-label]="
                    t()('articleFurtherSupplierPrefer') + ': ' + label(row)
                  "
                  (click)="prefer(row)"
                >
                  <nabs-action-icon action="star" />
                </button>
              }
              <button
                hlmBtn
                variant="ghost"
                size="icon"
                type="button"
                [disabled]="busy()"
                [title]="t()('articleFurtherSupplierEdit')"
                [attr.aria-label]="
                  t()('articleFurtherSupplierEdit') + ': ' + label(row)
                "
                (click)="open(row)"
              >
                <nabs-action-icon action="edit" />
              </button>
            </div>
          </ng-template>
        </nabs-record-list>
      }
      <nabs-feedback tone="error" [message]="refused()" />
      @if (writable() && rows().length < most) {
        <button
          hlmBtn
          variant="outline"
          size="sm"
          type="button"
          class="mt-2"
          [disabled]="busy()"
          (click)="open(null)"
        >
          <nabs-action-icon action="create" />
          {{ t()('articleFurtherSupplierAdd') }}
        </button>
      }
    }
    <hlm-dialog #dialog>
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
        [closeLabel]="t()('shellClose')"
      >
        <hlm-dialog-header>
          <h2 hlmDialogTitle>
            @if (edited(); as row) {
              {{ label(row) }}
            } @else {
              {{ t()('articleFurtherSupplierAdd') }}
            }
          </h2>
          <p hlmDialogDescription>{{ t()('articleFurtherSupplierHint') }}</p>
        </hlm-dialog-header>
        <form
          id="article-supplier"
          class="grid gap-4"
          [formGroup]="form"
          (ngSubmit)="submit()"
        >
          @if (!edited()) {
            <nabs-sales-customer-search
              fieldId="article-supplier-partner"
              [role]="'supplier'"
              [label]="t()('supplier')"
              [disabled]="busy()"
              [required]="true"
              (selected)="choose($event)"
            />
          }
          <div class="grid gap-1.5">
            <label hlmLabel for="article-supplier-number">{{
              t()('articleSupplierArticleNumberInput')
            }}</label>
            <input
              hlmInput
              id="article-supplier-number"
              formControlName="number"
              maxlength="64"
              autocomplete="off"
            />
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            @if (api.canSeePurchasePrices()) {
              @if (foreign()) {
                <p class="m-0 text-sm text-muted-foreground">
                  {{ t()('articlePriceKept') }}
                </p>
              } @else {
                <div class="grid content-start gap-1.5">
                  <label hlmLabel for="article-supplier-price">{{
                    priceLabel()
                  }}</label>
                  <input
                    hlmInput
                    id="article-supplier-price"
                    formControlName="price"
                    inputmode="decimal"
                    autocomplete="off"
                  />
                </div>
              }
            }
            <div class="grid content-start gap-1.5">
              <label hlmLabel for="article-supplier-days">{{
                t()('articleLeadTimeInput')
              }}</label>
              <input
                hlmInput
                id="article-supplier-days"
                formControlName="days"
                inputmode="numeric"
                autocomplete="off"
                required
              />
            </div>
          </div>
          <nabs-feedback
            [tone]="notice() ? 'error' : 'neutral'"
            [message]="notice() || (busy() ? t()('busy') : '')"
          />
        </form>
        <hlm-dialog-footer>
          @if (edited(); as row) {
            <button
              hlmBtn
              type="button"
              variant="ghost"
              class="sm:me-auto"
              [disabled]="busy()"
              (click)="remove(row)"
            >
              <nabs-action-icon action="delete" />
              {{ t()('articleSupplierRemove') }}
            </button>
          }
          <button
            hlmBtn
            type="button"
            variant="outline"
            [disabled]="busy()"
            (click)="ctx.close()"
          >
            <nabs-action-icon action="cancel" />
            {{ t()('cancel') }}
          </button>
          <button
            hlmBtn
            type="submit"
            form="article-supplier"
            [disabled]="busy()"
          >
            <nabs-action-icon action="save" />
            {{ t()('articleCommercialSave') }}
          </button>
        </hlm-dialog-footer>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class ArticleSuppliers {
  readonly article = input.required<Article>();
  readonly facts = input.required<ArticleCommercial>();
  /** What a new price is for. */
  readonly unit = input('EA');
  readonly writable = input(false);
  readonly changed = output<Extract<CommercialResult, { kind: 'saved' }>>();

  protected readonly api = inject(ArticleApi);
  private readonly preferences = inject(Preferences);
  protected readonly t = this.preferences.t;
  private readonly format = inject(Values).format;
  protected readonly partnersRoute = partnersRoute;
  protected readonly most = maxFurtherSuppliers;
  private readonly dialog = viewChild.required<HlmDialog>('dialog');
  protected readonly rows = computed(() => this.facts().furtherSuppliers);
  protected readonly names = signal<ReadonlyMap<string, Named>>(new Map());
  protected readonly busy = signal(false);
  /** Why a change in the list was refused. */
  protected readonly refused = signal('');
  /** The same inside the dialog. */
  protected readonly notice = signal('');
  protected readonly edited = signal<FurtherSupplier | null>(null);
  private readonly chosen = signal<Named | null>(null);
  protected readonly form = new FormGroup({
    number: text(),
    price: text(),
    days: text(),
  });
  /** A price in another currency or basis is kept as saved. */
  protected readonly foreign = computed(() => {
    const price = this.edited()?.purchasePrice;
    return !!price && !isEurPerEach(price, this.unit());
  });
  protected readonly priceLabel = computed(() =>
    this.t()('articleFurtherSupplierPrice').replace(
      'EA',
      unitName(this.preferences.locale(), this.unit()),
    ),
  );
  protected readonly scopeQuery = computed(() => {
    const grant = this.api.grant();
    return grant
      ? { tenant: grant.tenant_id, organization: grant.organization_id }
      : {};
  });
  protected readonly columns = computed((): RecordColumn<FurtherSupplier>[] => {
    const t = this.t();
    return [
      { key: 'supplier', label: t('supplier'), header: true, wrap: true },
      {
        key: 'number',
        label: t('articleFurtherSupplierNumber'),
        value: (row) =>
          row.supplierArticleNumber ?? t('articleCommercialNotSet'),
      },
      ...(this.api.canSeePurchasePrices()
        ? [
            {
              key: 'price',
              label: t('articlePurchasePrice'),
              numeric: true,
            },
          ]
        : []),
      {
        key: 'days',
        label: t('articleLeadTime'),
        numeric: true,
        value: (row) => `${row.leadTimeDays} ${t('articleLeadTimeDays')}`,
      },
      ...(this.writable()
        ? [
            {
              key: 'actions',
              label: t('articleFurtherSupplierEdit'),
              hiddenLabel: true,
            },
          ]
        : []),
    ];
  });
  private readonly lifetime = new AbortController();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.lifetime.abort());
    this.form.valueChanges.subscribe(() => this.notice.set(''));
    effect(() => {
      const ids = this.rows().map((row) => row.partnerId);
      if (!this.api.canReadPartners()) return;
      untracked(() => void this.readNames(ids));
    });
  }

  private async readNames(ids: string[]) {
    const { signal } = this.lifetime;
    const found = await Promise.all(
      ids.map((id) => readPartner(this.api.requestHeaders(), signal, id)),
    );
    if (signal.aborted) return;
    this.names.set(
      new Map(
        found.flatMap((result) =>
          result.kind === 'ready'
            ? [[result.partner.id.toLowerCase(), result.partner] as const]
            : [],
        ),
      ),
    );
  }

  protected label(row: FurtherSupplier) {
    return (
      this.names().get(row.partnerId)?.name ??
      row.supplierArticleNumber ??
      this.t()('articleSupplierRecorded')
    );
  }

  protected price({ purchasePrice: price }: FurtherSupplier) {
    return price
      ? this.format().unitPrice(
          price.amount,
          price.per.value,
          price.per.unit,
          price.currency,
        )
      : this.t()('articleCommercialNotSet');
  }

  protected open(row: FurtherSupplier | null) {
    this.edited.set(row);
    this.chosen.set(null);
    this.form.reset({
      number: row?.supplierArticleNumber ?? '',
      price:
        row?.purchasePrice && !this.foreign()
          ? shownDecimal(row.purchasePrice.amount, this.preferences.german())
          : '',
      days: row ? String(row.leadTimeDays) : '',
    });
    this.notice.set('');
    this.refused.set('');
    this.dialog().open();
  }

  protected choose(partner: Named) {
    this.notice.set('');
    this.chosen.set(partner);
  }

  protected prefer(row: FurtherSupplier) {
    // Without one the article would lose its purchase price.
    if (!row.purchasePrice && this.facts().purchasePrice) {
      this.open(row);
      this.notice.set(this.t()('articleFurtherSupplierPriceFirst'));
      focusField('article-supplier-price');
      return;
    }
    void this.write(preferSupplier(row.partnerId), this.refused);
  }

  protected remove(row: FurtherSupplier) {
    void this.write(
      setFurtherSuppliers(
        this.rows().filter((other) => other.partnerId !== row.partnerId),
      ),
    );
  }

  protected submit() {
    if (this.busy()) return;
    const wrong = (message: Message, field: string) => {
      this.notice.set(this.t()(message));
      focusField(`article-supplier-${field}`);
    };
    const mistyped = (
      label: Message,
      allowed: Message,
      field: string,
      typed: string,
    ) => {
      this.notice.set(
        entryProblem(
          this.t(),
          this.preferences.german(),
          this.format(),
          this.t()(label),
          this.t()(allowed),
          typed,
        ),
      );
      focusField(`article-supplier-${field}`);
    };
    const edited = this.edited();
    const partnerId = edited?.partnerId ?? this.chosen()?.id.toLowerCase();
    if (!partnerId) return wrong('articleFurtherSupplierMissing', 'partner');
    const known = [
      this.facts().preferredSupplier?.partnerId,
      ...this.rows().map((row) => row.partnerId),
    ];
    if (!edited && known.includes(partnerId))
      return wrong('articleFurtherSupplierTwice', 'partner');
    const typed = this.form.getRawValue();
    const number = typed.number.trim();
    if (number && !isSupplierArticleNumber(number))
      return wrong('articleFurtherSupplierNumberInvalid', 'number');
    const amount = typed.price.trim();
    const price = amount
      ? eurPerEach(amount, this.preferences.german(), this.unit())
      : null;
    if (amount && !price)
      return mistyped('articlePurchasePrice', 'entryPrice', 'price', amount);
    const days = typed.days.trim();
    if (!/^\d{1,3}$/.test(days) || Number(days) > 365)
      return mistyped('articleLeadTime', 'entryDays', 'days', days);
    const kept = this.foreign() ? edited?.purchasePrice : price;
    const supplier: FurtherSupplier = {
      partnerId,
      leadTimeDays: Number(days),
      supplierArticleNumber: number || null,
      purchasePrice: kept ?? null,
      purchasePriceBreaks: kept ? (edited?.purchasePriceBreaks ?? []) : [],
    };
    const rows = this.rows();
    void this.write(
      setFurtherSuppliers(
        edited
          ? rows.map((row) => (row.partnerId === partnerId ? supplier : row))
          : [...rows, supplier],
      ),
    );
  }

  /** `told`: where a refusal shows, in the list or in the dialog. */
  private async write(
    change: ReturnType<typeof setFurtherSuppliers>,
    told = this.notice,
  ) {
    if (this.busy() || !this.api.credentialStillCurrent()) return;
    this.busy.set(true);
    this.refused.set('');
    const { signal } = this.lifetime;
    const result = await change(
      this.article(),
      this.api.requestHeaders(),
      signal,
    );
    if (signal.aborted) return;
    this.busy.set(false);
    if (result.kind === 'saved') {
      this.dialog().close();
      this.changed.emit(result);
      return;
    }
    told.set(
      result.kind === 'invalid'
        ? (result.detail ?? this.t()('articleCommercialInvalid'))
        : this.t()(refusals[result.kind]),
    );
  }
}
