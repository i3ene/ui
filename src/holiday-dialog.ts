import {
  Component,
  computed,
  DestroyRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { DateField } from './date-field';
import { focusField } from './entry-problem';
import type { Message } from './messages';
import { Preferences } from './preferences';
import { Feedback } from './ui';
import { Values } from './values';
import {
  saveMachineGroups,
  workProblem,
  type ClosedDays,
  type HolidayCountry,
  type MachineGroups,
} from './workload-api';

const text = (value = '') => new FormControl(value, { nonNullable: true });
const row = (own?: ClosedDays) =>
  new FormGroup({
    name: text(own?.name),
    from: text(own?.from),
    through: text(own?.through),
  });
const most = 50;

/** The days the company is closed: a country and region once, and its own. */
@Component({
  selector: 'nabs-holiday-dialog',
  imports: [
    ActionIcon,
    DateField,
    Feedback,
    HlmButton,
    HlmDialogImports,
    HlmInput,
    HlmLabel,
    HlmNativeSelectImports,
    ReactiveFormsModule,
  ],
  template: `
    <hlm-dialog>
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl"
        [closeLabel]="t()('shellClose')"
      >
        <hlm-dialog-header>
          <h2 hlmDialogTitle>{{ t()('holidays') }}</h2>
          <p hlmDialogDescription>{{ t()('holidaysHint') }}</p>
        </hlm-dialog-header>
        <form
          id="holiday-form"
          class="grid gap-5"
          (input)="problem.set('')"
          (submit)="$event.preventDefault(); save()"
        >
          <div class="grid gap-3">
            <div class="grid gap-3 sm:grid-cols-2">
              <div class="grid content-start gap-1.5">
                <label hlmLabel for="holiday-country">{{
                  t()('holidayCountry')
                }}</label>
                <hlm-native-select
                  selectId="holiday-country"
                  [formControl]="country"
                >
                  <option hlmNativeSelectOption value="">
                    {{ t()('holidayCountryNone') }}
                  </option>
                  @for (own of choices(); track own.code) {
                    <option hlmNativeSelectOption [value]="own.code">
                      {{ own.name }}
                    </option>
                  }
                </hlm-native-select>
              </div>
              @if (chosen()?.regions; as regions) {
                <div class="grid content-start gap-1.5">
                  <label hlmLabel for="holiday-region">{{
                    t()('holidayRegion')
                  }}</label>
                  <hlm-native-select
                    selectId="holiday-region"
                    [formControl]="region"
                  >
                    <option hlmNativeSelectOption value="">
                      {{ t()('holidayRegionNone') }}
                    </option>
                    @for (own of regions; track own.code) {
                      <option hlmNativeSelectOption [value]="own.code">
                        {{ own.name }}
                      </option>
                    }
                  </hlm-native-select>
                </div>
              }
            </div>
            @if (days().length) {
              <div
                class="grid gap-1.5 rounded-lg border bg-muted/40 p-3 text-sm"
              >
                <span id="holiday-days" class="font-medium">{{
                  t()('holidayNext')
                }}</span>
                <ul
                  class="m-0 grid list-none gap-x-6 gap-y-1 p-0 sm:grid-cols-2"
                  aria-labelledby="holiday-days"
                >
                  @for (own of days(); track own.day + own.name) {
                    <li class="flex min-w-0 gap-3">
                      <span
                        class="w-24 shrink-0 whitespace-nowrap text-muted-foreground tabular-nums"
                        >{{ format().date(own.day) }}</span
                      >
                      <span class="min-w-0">{{ own.name }}</span>
                    </li>
                  }
                </ul>
              </div>
            } @else {
              <small class="text-muted-foreground">{{
                t()('holidayMissing')
              }}</small>
            }
          </div>
          <div class="grid gap-2">
            <div>
              <span class="text-sm font-medium">{{ t()('holidayOwn') }}</span>
              <small class="block text-muted-foreground">{{
                t()('holidayOwnHint')
              }}</small>
            </div>
            @for (own of rows.controls; track own) {
              <div
                class="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                role="group"
                [attr.aria-label]="own.value.name || t()('holidayOwn')"
                [formGroup]="own"
              >
                <div class="col-span-full grid gap-1.5">
                  <label hlmLabel [for]="'holiday-name-' + $index">{{
                    t()('machineGroupName')
                  }}</label>
                  <input
                    hlmInput
                    [id]="'holiday-name-' + $index"
                    formControlName="name"
                    maxlength="60"
                    autocomplete="off"
                    [placeholder]="t()('holidayOwnExample')"
                  />
                </div>
                <div class="col-span-full grid gap-1.5 sm:col-span-1">
                  <label hlmLabel [for]="'holiday-from-' + $index">{{
                    t()('machineGroupOtherFrom')
                  }}</label>
                  <nabs-date-field
                    [inputId]="'holiday-from-' + $index"
                    formControlName="from"
                  />
                </div>
                <div class="grid gap-1.5">
                  <label hlmLabel [for]="'holiday-through-' + $index">{{
                    t()('machineGroupOtherThrough')
                  }}</label>
                  <nabs-date-field
                    [inputId]="'holiday-through-' + $index"
                    formControlName="through"
                  />
                </div>
                <button
                  hlmBtn
                  type="button"
                  variant="ghost"
                  size="icon"
                  [attr.aria-label]="removal(own.value.name)"
                  [title]="removal(own.value.name)"
                  (click)="rows.removeAt($index); problem.set('')"
                >
                  <nabs-action-icon action="delete" />
                </button>
              </div>
            }
            @if (rows.length < most) {
              <button
                hlmBtn
                type="button"
                variant="outline"
                size="sm"
                class="justify-self-start"
                (click)="add()"
              >
                <nabs-action-icon action="create" />
                {{ t()('holidayOwnAdd') }}
              </button>
            }
          </div>
        </form>
        <nabs-feedback tone="error" [message]="problem()" />
        <hlm-dialog-footer>
          <button hlmBtn type="button" variant="outline" (click)="ctx.close()">
            <nabs-action-icon action="cancel" />
            {{ t()('cancel') }}
          </button>
          <button hlmBtn type="submit" form="holiday-form" [disabled]="busy()">
            <nabs-action-icon action="save" />
            {{ t()('machineGroupSave') }}
          </button>
        </hlm-dialog-footer>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class HolidayDialog {
  /** What to say about it: somebody else was faster, or nothing. */
  readonly saved = output<Message | null>();
  private readonly api = inject(ArticleApi);
  private readonly preferences = inject(Preferences);
  protected readonly t = this.preferences.t;
  protected readonly format = inject(Values).format;
  private readonly dialog = viewChild.required(HlmDialog);
  protected readonly country = text();
  protected readonly region = text();
  private readonly calendar = signal({ country: '', region: '' });
  private readonly countries = signal<readonly HolidayCountry[]>([]);
  protected readonly rows = new FormArray<ReturnType<typeof row>>([]);
  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  protected readonly most = most;
  private all?: MachineGroups;
  private readonly closed = new AbortController();

  protected readonly choices = computed(() => {
    const locale = this.preferences.locale();
    const names = new Intl.DisplayNames([locale], { type: 'region' });
    return this.countries()
      .map(({ code }) => ({ code, name: names.of(code) ?? code }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
  });
  protected readonly chosen = computed(() =>
    this.countries().find(({ code }) => code === this.calendar().country),
  );
  protected readonly days = computed(() =>
    (this.chosen()?.days ?? []).filter(
      ({ regions }) =>
        !regions?.length || regions.includes(this.calendar().region),
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.closed.abort());
    this.country.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((country) => {
        this.region.setValue('', { emitEvent: false });
        this.calendar.set({ country, region: '' });
      });
    this.region.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((region) =>
        this.calendar.update(({ country }) => ({ country, region })),
      );
  }

  open(all: MachineGroups, countries: readonly HolidayCountry[]) {
    this.all = all;
    this.problem.set('');
    this.countries.set(countries);
    const [country = '', region = ''] =
      all.holidays?.calendar?.split('-') ?? [];
    this.country.setValue(country);
    this.region.setValue(region);
    this.rows.clear();
    for (const own of all.holidays?.closed ?? []) this.rows.push(row(own));
    this.dialog().open();
  }

  protected add() {
    this.rows.push(row());
    const last = this.rows.length - 1;
    setTimeout(() => focusField(`holiday-name-${last}`));
  }

  protected removal(name = '') {
    return this.t()('machineUnitRemove').replace(
      '{name}',
      () => name || this.t()('holidayOwn'),
    );
  }

  /** The own days as typed, or the field to correct and why. */
  private typed(): ClosedDays[] | readonly [field: string, why: string] {
    const closed: ClosedDays[] = [];
    for (const [index, control] of this.rows.controls.entries()) {
      const { name, from, through } = control.getRawValue();
      const own = name.trim();
      if (!own) return [`name-${index}`, this.t()('holidayNameNeeded')];
      if (!from) return [`from-${index}`, this.t()('holidayDaysNeeded')];
      // One day is enough to type.
      const last = through || from;
      if (last < from)
        return [`through-${index}`, this.t()('holidayDaysNeeded')];
      closed.push({ name: own, from, through: last });
    }
    return closed;
  }

  protected async save() {
    const all = this.all;
    const closed = this.typed();
    if (!all || this.busy()) return;
    if (typeof closed[0] === 'string') {
      this.problem.set(String(closed[1]));
      return focusField(`holiday-${closed[0]}`);
    }
    this.busy.set(true);
    this.problem.set('');
    const { country, region } = this.calendar();
    const written = await saveMachineGroups(
      {
        ...all,
        holidays: {
          ...(country
            ? { calendar: [country, region].filter(Boolean).join('-') }
            : {}),
          ...(closed.length ? { closed: closed as ClosedDays[] } : {}),
        },
      },
      { headers: this.api.requestHeaders(), signal: this.closed.signal },
    );
    if (this.closed.signal.aborted) return;
    this.busy.set(false);
    if (written.kind !== 'ok' && written.kind !== 'conflict')
      return this.problem.set(this.t()(workProblem(written.kind)));
    this.dialog().close();
    this.saved.emit(written.kind === 'ok' ? null : 'workChanged');
  }
}
