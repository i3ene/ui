import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { ConfirmDialog } from './confirm-dialog';
import { DateField, isoDay } from './date-field';
import type { Message } from './messages';
import {
  readWorkingTime,
  recordWork,
  removeWork,
  type WorkEntry,
  type WorkingTime,
} from './order-working-time-api';
import { Preferences } from './preferences';
import { RecordCell, RecordList } from './record-list';
import { RequiredFields } from './required-fields';
import { serviceDoneGrant } from './sales-order-command-api';
import { typedDecimal } from './typed-number';
import { Feedback } from './ui';
import { Values } from './values';

/** Who worked how long on which line of the order, and the form to record
 * one's own work. It changes neither the order nor its invoice. */
@Component({
  selector: 'nabs-order-working-time',
  imports: [
    ActionIcon,
    ConfirmDialog,
    DateField,
    Feedback,
    HlmButtonImports,
    HlmDialogImports,
    HlmInput,
    HlmLabel,
    HlmNativeSelectImports,
    ReactiveFormsModule,
    RecordCell,
    RecordList,
    RequiredFields,
  ],
  template: `
    @let time = recorded();
    @if (time !== null) {
      <section
        class="@container min-w-0 rounded-lg border bg-card p-4 text-card-foreground [overflow-wrap:anywhere]"
        aria-labelledby="order-working-time-heading"
      >
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="order-working-time-heading"
            class="m-0 text-base font-semibold"
          >
            {{ t()('workTime') }}
          </h2>
          @if (canRecord()) {
            <button
              hlmBtn
              size="sm"
              type="button"
              variant="outline"
              (click)="open()"
            >
              <nabs-action-icon action="create" />
              {{ t()('workTimeRecord') }}
            </button>
          }
        </div>
        @if (time === 'unavailable') {
          <nabs-feedback tone="error" [message]="t()('workTimeUnavailable')" />
        } @else if (!time.items.length) {
          <p class="m-0 text-muted-foreground">{{ t()('workTimeNone') }}</p>
        } @else {
          <nabs-record-list
            key="id"
            [caption]="t()('workTime')"
            [hideCaption]="true"
            [rows]="time.items"
          >
            <ng-template
              [nabsCellOf]="time.items"
              nabsCell="day"
              [label]="t()('workTimeDay')"
              [sortValue]="(item) => item.day"
              let-item
            >
              {{ format().date(item.day) }}
            </ng-template>
            <ng-template
              [nabsCellOf]="time.items"
              nabsCell="line"
              [label]="t()('workTimeLine')"
              [sortValue]="(item) => lineName(item.lineId)"
              let-item
            >
              {{ lineName(item.lineId) }}
              @if (item.note) {
                <span class="block text-sm text-muted-foreground">{{
                  item.note
                }}</span>
              }
            </ng-template>
            <ng-template
              [nabsCellOf]="time.items"
              nabsCell="person"
              [label]="t()('workTimePerson')"
              [sortValue]="(item) => item.person ?? ''"
              let-item
            >
              {{ item.person }}
            </ng-template>
            <ng-template
              [nabsCellOf]="time.items"
              nabsCell="hours"
              [label]="t()('workTimeHours')"
              [sortValue]="(item) => +item.hours"
              let-item
              numeric
            >
              {{ format().quantity(item.hours, 'H') }}
            </ng-template>
            @if (canRecord()) {
              <ng-template
                [nabsCellOf]="time.items"
                nabsCell="remove"
                [label]="t()('workTimeRemove')"
                [hiddenLabel]="true"
                let-item
              >
                <button
                  hlmBtn
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                  [disabled]="busy()"
                  [attr.aria-label]="
                    t()('workTimeRemove') +
                    ': ' +
                    format().date(item.day) +
                    ', ' +
                    lineName(item.lineId)
                  "
                  (click)="askRemove(item)"
                >
                  <nabs-action-icon action="delete" />
                </button>
              </ng-template>
            }
          </nabs-record-list>
          <dl class="mt-3 mb-0 flex flex-wrap gap-x-8 gap-y-3">
            @for (line of sums(); track line.name) {
              <div>
                <dt class="text-sm text-muted-foreground">{{ line.name }}</dt>
                <dd class="m-0 font-semibold">{{ line.hours }}</dd>
              </div>
            }
          </dl>
        }
        @if (failure(); as message) {
          <nabs-feedback
            class="mt-3 block"
            tone="error"
            [message]="t()(message)"
          />
        }
      </section>
    }
    <nabs-confirm-dialog (confirmed)="remove($event)" />
    <hlm-dialog #form="hlmDialog">
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
        [closeLabel]="t()('shellClose')"
      >
        <hlm-dialog-header>
          <h2 hlmDialogTitle>{{ t()('workTimeRecord') }}</h2>
          <p hlmDialogDescription>
            {{ t()('workTimeHelp').replace('{order}', orderNumber()) }}
          </p>
        </hlm-dialog-header>
        <form
          id="working-time-form"
          class="grid gap-3"
          (submit)="$event.preventDefault(); submit()"
        >
          <div class="grid gap-1.5">
            <label hlmLabel for="working-time-line">{{
              t()('workTimeLine')
            }}</label>
            <hlm-native-select
              selectId="working-time-line"
              class="min-w-0 max-w-full"
              [formControl]="line"
            >
              @for (item of lines(); track item.id) {
                <option hlmNativeSelectOption [value]="item.id">
                  {{ item.name ?? item.sku }}
                </option>
              }
            </hlm-native-select>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="grid gap-1.5">
              <label hlmLabel for="working-time-hours">{{
                t()('workTimeHours')
              }}</label>
              <input
                hlmInput
                id="working-time-hours"
                autocomplete="off"
                inputmode="decimal"
                required
                [formControl]="hours"
              />
            </div>
            <div class="grid gap-1.5">
              <label hlmLabel for="working-time-day">{{
                t()('workTimeDay')
              }}</label>
              <nabs-date-field
                inputId="working-time-day"
                required
                [max]="today()"
                [formControl]="day"
              />
            </div>
          </div>
          <div class="grid gap-1.5">
            <label hlmLabel for="working-time-note">{{
              t()('workTimeNote')
            }}</label>
            <input
              hlmInput
              id="working-time-note"
              autocomplete="off"
              maxlength="500"
              [formControl]="note"
            />
          </div>
          <nabs-feedback
            tone="error"
            [message]="notice() ? t()(notice()!) : ''"
          />
        </form>
        <hlm-dialog-footer>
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
            form="working-time-form"
            [disabled]="busy()"
          >
            <nabs-action-icon action="save" />
            {{ t()('workTimeSave') }}
          </button>
        </hlm-dialog-footer>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class OrderWorkingTime {
  readonly orderId = input.required<string>();
  readonly orderNumber = input.required<string>();
  readonly lines = input.required<
    readonly {
      id?: string;
      sku: string;
      name: string | null;
      unit: string;
      pieces: string;
    }[]
  >();
  private readonly api = inject(ArticleApi);
  private readonly preferences = inject(Preferences);
  protected readonly t = this.preferences.t;
  protected readonly format = inject(Values).format;
  private readonly dialog = viewChild.required<HlmDialog>('form');
  private readonly question = viewChild.required(ConfirmDialog<WorkEntry>);

  /** Null while it is read and where Sales does not offer it. */
  protected readonly recorded = signal<WorkingTime | 'unavailable' | null>(
    null,
  );
  protected readonly busy = signal(false);
  protected readonly notice = signal<Message | null>(null);
  protected readonly failure = signal<Message | null>(null);
  protected readonly line = new FormControl('', { nonNullable: true });
  protected readonly hours = new FormControl('', { nonNullable: true });
  protected readonly day = new FormControl('', { nonNullable: true });
  protected readonly note = new FormControl('', { nonNullable: true });
  protected readonly today = signal(isoDay(new Date()));
  private readonly reload = signal(0);
  private entryId = crypto.randomUUID();

  protected readonly canRecord = computed(
    () => this.api.grant()?.permissions.includes(serviceDoneGrant) ?? false,
  );
  /** Per line what was worked, and of how many hours sold. */
  protected readonly sums = computed(() => {
    const time = this.recorded();
    if (time === null || time === 'unavailable') return [];
    const t = this.t();
    const { quantity } = this.format();
    const lines = time.lines.map(({ lineId, hours }) => {
      const line = this.lines().find((item) => item.id === lineId);
      const sold =
        line?.unit === 'H'
          ? ` ${t('workTimeSold').replace('{quantity}', quantity(line.pieces, 'H'))}`
          : '';
      return {
        name: this.lineName(lineId),
        hours: `${quantity(hours, 'H')}${sold}`,
      };
    });
    return lines.length > 1
      ? [
          ...lines,
          { name: t('workTimeTotal'), hours: quantity(time.total, 'H') },
        ]
      : lines;
  });

  constructor() {
    effect((onCleanup) => {
      const order = this.orderId();
      this.reload();
      this.api.scopedContext();
      if (!this.api.credentialStillCurrent()) return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      void readWorkingTime(order, {
        headers: this.api.requestHeaders(),
        signal: controller.signal,
      }).then((result) => {
        if (controller.signal.aborted) return;
        this.recorded.set(
          result.kind === 'ok'
            ? result.value
            : result.kind === 'unavailable'
              ? 'unavailable'
              : null,
        );
      });
    });
  }

  protected lineName(id: string) {
    const line = this.lines().find((item) => item.id === id);
    return line ? (line.name ?? line.sku) : this.t()('workTimeLineGone');
  }

  protected open() {
    const lines = this.lines();
    const service = lines.find((line) => line.unit !== 'EA');
    this.line.setValue((service ?? lines[0])?.id ?? '');
    this.hours.setValue('');
    this.note.setValue('');
    this.today.set(isoDay(new Date()));
    this.day.setValue(this.today());
    this.notice.set(null);
    this.failure.set(null);
    this.entryId = crypto.randomUUID();
    this.dialog().open();
  }

  protected async submit() {
    if (this.busy()) return;
    const hours = typedDecimal(this.hours.value, this.preferences.german(), 2);
    if (hours === null || Number(hours) <= 0 || Number(hours) > 24)
      return this.notice.set('workTimeNeedHours');
    const day = this.day.value;
    if (this.day.invalid || !day || day > this.today())
      return this.notice.set('workTimeNeedDay');
    this.notice.set(null);
    this.busy.set(true);
    const result = await recordWork(
      this.orderId(),
      {
        id: this.entryId,
        lineId: this.line.value,
        hours,
        day,
        note: this.note.value.trim() || null,
      },
      this.call(),
    );
    this.busy.set(false);
    if (result.kind === 'ok') {
      this.dialog().close();
      this.reload.update((count) => count + 1);
      return;
    }
    if (result.kind === 'unknown') return this.notice.set('workTimeUnknown');
    // Nothing was recorded: the next attempt is a new entry.
    this.entryId = crypto.randomUUID();
    this.notice.set(
      result.kind === 'denied' ? 'workTimeDenied' : 'workTimeRefused',
    );
  }

  protected askRemove(entry: WorkEntry) {
    this.failure.set(null);
    this.question().ask({
      value: entry,
      title: this.t()('workTimeRemoveTitle'),
      text: this.t()('workTimeRemoveText')
        .replace('{hours}', this.format().quantity(entry.hours, 'H'))
        .replace('{day}', this.format().date(entry.day)),
      action: this.t()('workTimeRemove'),
      icon: 'delete',
      destructive: true,
    });
  }

  protected async remove(entry: WorkEntry) {
    this.busy.set(true);
    const result = await removeWork(this.orderId(), entry.id, this.call());
    this.busy.set(false);
    if (result === 'ok' || result === 'missing')
      this.reload.update((count) => count + 1);
    else
      this.failure.set(
        result === 'denied' ? 'workTimeDenied' : 'workTimeUnknown',
      );
  }

  private call() {
    return {
      headers: this.api.requestHeaders(),
      signal: AbortSignal.timeout(15_000),
    };
  }
}
