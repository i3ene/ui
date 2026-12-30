import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import {
  readOrderChecks,
  type OrderCheck,
  type OrderCheckKind,
} from './order-checks-api';
import { OrderTimes } from './order-times';
import { Preferences } from './preferences';
import { RecordLink } from './record-link';
import { ListPanel } from './ui';
import { Values } from './values';
import { WorkingTime } from './working-time';
import { clock } from './working-time-api';

const first = 5;
const aboutTime: readonly OrderCheckKind[] = [
  'same_time_twice',
  'too_little_time',
  'too_much_time',
];

/** "Please check": reports from the workshop that do not fit together. Shows
 * nothing while there are none. */
@Component({
  selector: 'nabs-order-checks',
  host: { '[class.hidden]': '!found().length' },
  imports: [ActionIcon, HlmButton, ListPanel, OrderTimes, RecordLink],
  template: `
    @if (found().length) {
      <section
        nabsListPanel
        headingId="order-checks"
        aria-labelledby="order-checks"
        [title]="t()('orderChecks') + ' (' + found().length + ')'"
      >
        <p class="m-0 text-sm text-muted-foreground">
          {{ t()('orderChecksHint') }}
        </p>
        <ul class="m-0 list-none divide-y p-0">
          @for (check of shown(); track $index) {
            <li class="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
              <div class="min-w-0 flex-1 basis-64">
                <nabs-record-link
                  class="font-semibold whitespace-nowrap"
                  kind="sales-order"
                  fragment="work-steps"
                  [ref]="check.orderId"
                  >{{ check.orderNumber ?? '–' }}</nabs-record-link
                >
                <span class="text-sm text-muted-foreground">
                  {{ check.customer }}</span
                >
                <span class="block [overflow-wrap:anywhere]">{{
                  sentence(check)
                }}</span>
              </div>
              @if (timed(check)) {
                <button
                  hlmBtn
                  type="button"
                  variant="outline"
                  size="sm"
                  [attr.aria-label]="timesLabel(check)"
                  (click)="open(check)"
                >
                  <nabs-action-icon action="timer" />
                  {{ t()('orderTimes') }}
                </button>
              }
            </li>
          }
        </ul>
        @if (found().length > shown().length) {
          <button
            hlmBtn
            type="button"
            variant="outline"
            size="sm"
            class="justify-self-start"
            (click)="all.set(true)"
          >
            <nabs-action-icon action="expand" />
            {{ more() }}
          </button>
        }
      </section>
    }
    <!-- Stays open when the correction empties the list. -->
    <nabs-order-times />
  `,
})
export class OrderChecks {
  /** The workload the list stands beside; a new one means to look again. */
  readonly workload = input.required<object>();
  private readonly api = inject(ArticleApi);
  private readonly work = inject(WorkingTime);
  protected readonly t = inject(Preferences).t;
  private readonly format = inject(Values).format;
  private readonly times = viewChild(OrderTimes);
  protected readonly found = signal<OrderCheck[]>([]);
  protected readonly all = signal(false);
  protected readonly shown = computed(() =>
    this.all() ? this.found() : this.found().slice(0, first),
  );
  protected readonly more = computed(() =>
    this.t()('orderChecksMore').replace('{count}', `${this.found().length}`),
  );

  constructor() {
    effect((cleanup) => {
      this.workload();
      this.work.changed();
      if (!this.api.credentialStillCurrent()) return;
      const controller = new AbortController();
      cleanup(() => controller.abort());
      void readOrderChecks({
        headers: this.api.requestHeaders(),
        signal: controller.signal,
      }).then((read) => {
        if (!controller.signal.aborted)
          this.found.set(read.kind === 'ok' ? read.value : []);
      });
    });
  }

  protected timed({ kind }: OrderCheck) {
    return aboutTime.includes(kind) && this.work.everybody();
  }

  protected sentence(check: OrderCheck) {
    const steps = check.steps.map(({ title }) => title).join(', ');
    const text = this.t()(`orderCheck_${check.kind}`)
      .replace('{steps}', () => steps)
      .replace('{person}', () => check.person ?? '–')
      .replace('{day}', check.day ? this.format().date(check.day) : '–')
      .replace('{minutes}', this.hours(check.minutes))
      .replace('{planned}', this.hours(check.plannedMinutes));
    // Where the sentence names no step, the times belong to one.
    return aboutTime.includes(check.kind) && steps ? `${steps}: ${text}` : text;
  }

  private hours(minutes: number | null) {
    return `${clock(minutes ?? 0)} h`;
  }

  protected timesLabel(check: OrderCheck) {
    return `${this.t()('orderTimes')} · ${check.orderNumber ?? ''}`;
  }

  protected open({ orderId, orderNumber }: OrderCheck) {
    this.times()?.open({ id: orderId, name: orderNumber ?? '–' });
  }
}
