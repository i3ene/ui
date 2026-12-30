import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { focusField } from './entry-problem';
import type { Message } from './messages';
import {
  orderShippingGrants,
  writeParcels,
  type Parcel,
  type Shipment,
} from './order-shipping-api';
import { Preferences } from './preferences';
import { Feedback } from './ui';

/** Where the usual carriers show the way of a parcel. */
const carriers: Record<string, string> = {
  DHL: 'https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode=',
  DPD: 'https://tracking.dpd.de/status/de_DE/parcel/',
  GLS: 'https://gls-group.com/DE/de/paketverfolgung?match=',
  UPS: 'https://www.ups.com/track?tracknum=',
};

/** The parcels a delivery travels in. The tracking number opens the way of
 * the parcel at its carrier. */
@Component({
  selector: 'nabs-shipment-parcels',
  imports: [ActionIcon, Feedback, HlmButtonImports, HlmInputImports, HlmLabel],
  template: `
    @if (parcels().length) {
      <ul class="my-1 list-none p-0" [attr.aria-label]="t()('shipmentParcels')">
        @for (parcel of parcels(); track parcel.carrier + parcel.number) {
          <li class="flex flex-wrap items-center gap-2">
            <nabs-action-icon action="dispatch" />
            {{ parcel.carrier }}
            @if (parcel.url) {
              <a
                [href]="parcel.url"
                target="_blank"
                rel="noopener noreferrer"
                >{{ parcel.number }}</a
              >
            } @else {
              <span>{{ parcel.number }}</span>
            }
            @if (writable()) {
              <button
                hlmBtn
                variant="ghost"
                size="icon-sm"
                type="button"
                [disabled]="busy()"
                [attr.aria-label]="removeLabel(parcel)"
                [title]="removeLabel(parcel)"
                (click)="remove(parcel)"
              >
                <nabs-action-icon action="delete" />
              </button>
            }
          </li>
        }
      </ul>
    }
    @if (writable()) {
      @if (open()) {
        <form
          class="my-2 flex flex-wrap items-end gap-2"
          [attr.aria-label]="t()('shipmentParcelAdd')"
          (submit)="$event.preventDefault(); add()"
        >
          <div>
            <label hlmLabel class="mb-1" [for]="id() + '-carrier'">{{
              t()('shipmentParcelCarrier')
            }}</label>
            <input
              hlmInput
              class="w-32"
              [id]="id() + '-carrier'"
              [attr.list]="id() + '-carriers'"
              maxlength="40"
              autocomplete="off"
              [value]="carrier()"
              (input)="carrier.set($any($event.target).value)"
            />
            <datalist [id]="id() + '-carriers'">
              @for (name of known; track name) {
                <option [value]="name"></option>
              }
            </datalist>
          </div>
          <div>
            <label hlmLabel class="mb-1" [for]="id() + '-number'">{{
              t()('shipmentParcelNumber')
            }}</label>
            <input
              hlmInput
              class="w-64"
              [id]="id() + '-number'"
              maxlength="80"
              autocomplete="off"
              [value]="number()"
              (input)="number.set($any($event.target).value)"
            />
          </div>
          <button
            hlmBtn
            type="submit"
            [disabled]="busy() || !carrier().trim() || !number().trim()"
          >
            <nabs-action-icon action="save" />
            {{ t()('save') }}
          </button>
          <button
            hlmBtn
            variant="ghost"
            type="button"
            [disabled]="busy()"
            (click)="open.set(false); problem.set(null)"
          >
            <nabs-action-icon action="cancel" />
            {{ t()('cancel') }}
          </button>
        </form>
      } @else {
        <button
          hlmBtn
          variant="outline"
          type="button"
          class="my-1"
          (click)="start()"
        >
          <nabs-action-icon action="create" />
          {{ t()('shipmentParcelAdd') }}
        </button>
      }
    }
    <nabs-feedback tone="error" [message]="problem() ? t()(problem()!) : ''" />
  `,
})
export class ShipmentParcels {
  private readonly api = inject(ArticleApi);
  protected readonly t = inject(Preferences).t;
  /** The delivery as Inventory recorded it. */
  readonly shipment = input.required<Shipment>();
  protected readonly known = Object.keys(carriers);
  protected readonly id = computed(() => `parcels-${this.shipment().id}`);
  protected readonly parcels = linkedSignal(() => this.shipment().parcels);
  protected readonly writable = computed(
    () =>
      this.api.grant()?.permissions.includes(orderShippingGrants.ship) ?? false,
  );
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected readonly problem = signal<Message | null>(null);
  protected readonly carrier = signal('');
  protected readonly number = signal('');
  private readonly lifetime = new AbortController();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.lifetime.abort());
  }

  /** For the mail to the customer. */
  way() {
    return this.parcels()
      .map(({ carrier, number, url }) =>
        [carrier, number, url].filter(Boolean).join(' '),
      )
      .join('\n');
  }

  protected removeLabel(parcel: Parcel) {
    return this.t()('shipmentParcelRemove').replace(
      '{number}',
      () => parcel.number,
    );
  }

  protected start() {
    // The next parcel of a delivery mostly goes with the same carrier.
    this.carrier.set(this.parcels().at(-1)?.carrier ?? '');
    this.number.set('');
    this.problem.set(null);
    this.open.set(true);
    focusField(`${this.id()}-${this.carrier() ? 'number' : 'carrier'}`);
  }

  protected add() {
    // Carriers print the number in groups; the number itself has no spaces.
    const number = this.number().replace(/\s+/g, '');
    const typed = this.carrier().trim();
    const carrier =
      this.known.find((name) => name === typed.toUpperCase()) ?? typed;
    if (!carrier || !number || this.busy()) return;
    if (
      this.parcels().some(
        (parcel) => parcel.carrier === carrier && parcel.number === number,
      )
    )
      return this.problem.set('shipmentParcelTwice');
    const way = carriers[carrier];
    void this.save([
      ...this.parcels(),
      {
        carrier,
        number,
        url: way ? way + encodeURIComponent(number) : null,
      },
    ]);
  }

  protected remove(parcel: Parcel) {
    void this.save(this.parcels().filter((other) => other !== parcel));
  }

  private async save(parcels: Parcel[]) {
    if (this.busy()) return;
    this.busy.set(true);
    this.problem.set(null);
    const saved = await writeParcels(
      this.shipment(),
      parcels,
      this.api.requestHeaders(),
      this.lifetime.signal,
    );
    if (this.lifetime.signal.aborted) return;
    this.busy.set(false);
    if (!saved) return this.problem.set('shipmentParcelFailed');
    this.parcels.set(saved);
    this.open.set(false);
  }
}
