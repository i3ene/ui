import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { calculationGrants } from './calculation-api';
import { CompanyFunctionsSetting } from './company-functions';
import { Preferences } from './preferences';
import { RecordLink } from './record-link';
import { recordScopeQuery } from './record-links';
import { StatusLabel } from './ui';
import { Values } from './values';
import {
  readPromise,
  workloadGrants,
  workloadTryRoute,
  type QuotationPromise,
} from './workload-api';

/** "Can we do this?": when production has the quotation ready, and if that is
 * too late, what it would take. Nothing without the workload, and nothing for
 * a quotation without work for the machine groups. */
@Component({
  selector: 'nabs-quotation-promise',
  imports: [ActionIcon, HlmButton, RecordLink, RouterLink, StatusLabel],
  template: `
    @if (shown(); as own) {
      <section
        class="grid gap-3 rounded-lg border bg-card p-4 text-card-foreground"
        aria-labelledby="quotation-promise"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 id="quotation-promise" class="m-0 text-base font-semibold">
            {{ t()('promise') }}
          </h2>
          <a
            hlmBtn
            variant="outline"
            size="sm"
            [routerLink]="tryRoute"
            [queryParams]="tryQuery()"
          >
            <nabs-action-icon action="move" />
            {{ t()('workloadTry') }}
          </a>
        </div>
        <dl
          class="m-0 grid grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-4 gap-y-2 [&_dt]:text-muted-foreground"
        >
          <dt>{{ t()('promiseLast') }}</dt>
          <dd class="m-0">
            {{ ready(own.ready) }}
            @if (own.delivery_date) {
              <nabs-status-label [tone]="own.late ? 'warning' : 'success'">{{
                t()(own.late ? 'promiseLate' : 'promiseInTime')
              }}</nabs-status-label>
            }
            @if (own.late && own.waits_at; as group) {
              <span class="block text-sm text-muted-foreground">{{
                t()('workloadWaits').replace('{group}', group)
              }}</span>
            }
          </dd>
          @if (own.first; as first) {
            <dt>{{ t()('promiseFirst') }}</dt>
            <dd class="m-0">
              {{ ready(first.ready) }}
              <nabs-status-label [tone]="first.late ? 'warning' : 'success'">{{
                t()(first.late ? 'promiseLate' : 'promiseInTime')
              }}</nabs-status-label>
              @for (order of first.delayed; track order.id) {
                <span class="block text-sm">
                  {{ t()('promiseDelayed') }}
                  <nabs-record-link
                    class="whitespace-nowrap"
                    kind="sales-order"
                    [ref]="order.id"
                    >{{ order.number }}</nabs-record-link
                  >
                  {{ order.customer }}
                  @if (order.ready && order.delivery_date) {
                    <span class="text-muted-foreground">{{
                      t()('promiseInstead')
                        .replace('{ready}', format().date(order.ready))
                        .replace('{due}', format().date(order.delivery_date))
                    }}</span>
                  }
                </span>
              } @empty {
                <span class="block text-sm text-muted-foreground">{{
                  t()('promiseNobody')
                }}</span>
              }
            </dd>
          }
          @if (own.more_hours) {
            <dt>{{ t()('promiseHours') }}</dt>
            <dd class="m-0">
              {{ hours() }}
              <nabs-status-label tone="success">{{
                t()('promiseInTime')
              }}</nabs-status-label>
              <span class="block text-sm text-muted-foreground">{{
                t()('promiseNobody')
              }}</span>
            </dd>
          }
        </dl>
        <p class="m-0 text-sm text-muted-foreground">
          @if (own.full_week) {
            {{ t()('promiseFullWeek') }}
          }
          @if (own.not_planned?.length) {
            {{
              t()('promiseNotPlanned').replace(
                '{work}',
                (own.not_planned ?? []).join(', ')
              )
            }}
          }
          {{ t()('promiseWithoutParts') }}
        </p>
      </section>
    }
  `,
})
export class QuotationPromiseNote {
  readonly id = input.required<string>();
  /** A new one means the quotation or its calculation changed. */
  readonly state = input<unknown>();
  private readonly api = inject(ArticleApi);
  private readonly functions = inject(CompanyFunctionsSetting);
  private readonly preferences = inject(Preferences);
  protected readonly t = this.preferences.t;
  protected readonly format = inject(Values).format;
  protected readonly tryRoute = workloadTryRoute;
  private readonly loaded = signal<QuotationPromise | null>(null);
  /** Without a machine group in it there is nothing to say about a day. */
  protected readonly shown = computed(() => {
    const own = this.loaded();
    return own && (own.ready || own.late) ? own : null;
  });
  protected readonly tryQuery = computed(() => ({
    ...recordScopeQuery(this.api.grant()),
    quotation: this.id(),
  }));

  constructor() {
    effect((onCleanup) => {
      const id = this.id();
      this.state();
      this.api.scopedContext();
      const permissions = this.api.grant()?.permissions ?? [];
      if (
        !this.functions.workload() ||
        !permissions.includes(workloadGrants.read) ||
        !permissions.includes(calculationGrants.read)
      )
        return this.loaded.set(null);
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      void readPromise(id, {
        headers: this.api.requestHeaders(),
        signal: controller.signal,
      }).then((read) => {
        if (!controller.signal.aborted)
          this.loaded.set(read.kind === 'ok' ? read.value : null);
      });
    });
  }

  protected ready(day?: string) {
    return day
      ? this.t()('promiseReady').replace('{date}', this.format().date(day))
      : this.t()('promiseNoHours');
  }

  /** "Saturdays at Turning, 09.01.2027 – 23.01.2027" */
  protected readonly hours = computed(() => {
    const more = this.loaded()?.more_hours;
    if (!more) return '';
    const [from, through] = [more.hours[0], ...more.hours.slice(-1)].map(
      (own, index) => this.format().date(index ? own.through : own.from),
    );
    return this.t()(
      more.way === 'saturday'
        ? 'promiseSaturday'
        : more.shift
          ? 'promiseShiftNamed'
          : 'promiseShift',
    )
      .replace('{shift}', () => more.shift ?? '')
      .replace('{group}', () => more.group)
      .replace('{dates}', from === through ? from : `${from} – ${through}`);
  });
}
