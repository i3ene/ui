import {
  Component,
  computed,
  DestroyRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { DateField } from './date-field';
import { focusField } from './entry-problem';
import { Lookup, type LookupHit, type LookupSearch } from './lookup';
import type { Message } from './messages';
import { Preferences } from './preferences';
import { RequiredFields } from './required-fields';
import { shiftHours, ShiftPicker, ShiftWeek } from './shifts';
import { suggestArticles } from './sales-quotation-api';
import { shownDecimal, typedDecimal } from './typed-number';
import { Feedback } from './ui';
import {
  saveMachineGroups,
  workProblem,
  type MachineGroup,
  type MachineGroups,
  type MachineUnit,
  type OtherHours,
  type Shift,
} from './workload-api';

const text = (value = '') => new FormControl(value, { nonNullable: true });
const period = (own?: OtherHours, hours = '0') =>
  new FormGroup({
    from: text(own?.from),
    through: text(own?.through),
    hours: text(hours),
    /** Which shifts instead of how many hours. */
    shifts: new FormControl<string[] | null>(own?.shifts ?? null),
    reason: text(own?.reason),
  });
const unit = (own?: MachineUnit) =>
  new FormGroup({
    id: text(own?.id ?? crypto.randomUUID()),
    name: text(own?.name),
  });
// Monday, as the owner counts the week.
const monday = Date.UTC(2024, 0, 1);

/** One machine group: how many, how long they run, whose hours it takes. */
@Component({
  selector: 'nabs-machine-group-dialog',
  imports: [
    ActionIcon,
    DateField,
    Feedback,
    HlmBadge,
    HlmButton,
    HlmDialogImports,
    HlmInput,
    HlmLabel,
    HlmToggleGroupImports,
    Lookup,
    ReactiveFormsModule,
    RequiredFields,
    ShiftPicker,
    ShiftWeek,
  ],
  template: `
    <hlm-dialog>
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl"
        [closeLabel]="t()('shellClose')"
      >
        <hlm-dialog-header>
          <h2 hlmDialogTitle>
            {{ t()(known() ? 'machineGroupEdit' : 'machineGroupNew') }}
          </h2>
          <p hlmDialogDescription>{{ t()('machineGroupHint') }}</p>
        </hlm-dialog-header>
        <form
          id="machine-group-form"
          class="grid gap-5"
          [formGroup]="form"
          (submit)="$event.preventDefault(); save()"
        >
          <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem]">
            <div class="grid content-start gap-1.5">
              <label hlmLabel for="machine-group-name">{{
                t()('machineGroupName')
              }}</label>
              <input
                hlmInput
                id="machine-group-name"
                formControlName="name"
                required
                maxlength="60"
                autocomplete="off"
                [placeholder]="t()('machineGroupNameHint')"
              />
            </div>
            <div class="grid content-start gap-1.5">
              <label hlmLabel for="machine-group-count">{{
                t()('machineGroupCount')
              }}</label>
              <input
                hlmInput
                id="machine-group-count"
                formControlName="machines"
                inputmode="numeric"
                maxlength="2"
                autocomplete="off"
              />
            </div>
          </div>
          <fieldset
            class="m-0 grid min-w-0 gap-2 border-0 p-0"
            aria-describedby="machine-group-hours-hint"
          >
            <legend class="mb-2 p-0 text-sm font-medium">
              {{
                t()(shifts().length ? 'machineGroupWorks' : 'machineGroupHours')
              }}
            </legend>
            @if (shifts().length) {
              <hlm-toggle-group
                type="single"
                variant="outline"
                size="sm"
                [nullable]="false"
                [value]="byShifts() ? 'shifts' : 'hours'"
                [attr.aria-label]="t()('machineGroupWorks')"
                (valueChange)="workBy($event === 'shifts')"
              >
                <button hlmToggleGroupItem value="shifts">
                  <nabs-action-icon action="timer" />
                  {{ t()('machineGroupByShifts') }}
                </button>
                <button hlmToggleGroupItem value="hours">
                  <nabs-action-icon action="edit" />
                  {{ t()('machineGroupByHours') }}
                </button>
              </hlm-toggle-group>
            }
            @if (byShifts()) {
              <nabs-shift-week
                id="machine-group-shifts"
                tabindex="-1"
                [shifts]="shifts()"
                [days]="days()"
                [week]="plan()"
                (weekChange)="plan.set($event)"
              />
            } @else {
              <div
                class="grid grid-cols-4 gap-2 sm:grid-cols-7"
                formArrayName="hours"
              >
                @for (day of days(); track $index) {
                  <div class="grid gap-1.5">
                    <label
                      hlmLabel
                      class="justify-center text-muted-foreground"
                      [for]="'machine-group-day-' + $index"
                      >{{ day }}</label
                    >
                    <input
                      hlmInput
                      class="text-center"
                      [id]="'machine-group-day-' + $index"
                      [formControlName]="$index"
                      inputmode="decimal"
                      maxlength="5"
                      autocomplete="off"
                    />
                  </div>
                }
              </div>
            }
            <small id="machine-group-hours-hint" class="text-muted-foreground">
              {{
                t()(
                  byShifts()
                    ? 'machineGroupShiftsHint'
                    : 'machineGroupHoursHint'
                )
              }}
              @if (!shifts().length) {
                {{ t()('machineGroupShiftsNone') }}
              }
            </small>
          </fieldset>
          <div class="grid gap-1.5">
            <label hlmLabel for="machine-group-service">{{
              t()('machineGroupServices')
            }}</label>
            @if (services().length) {
              <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
                @for (sku of services(); track sku) {
                  <li>
                    <span hlmBadge variant="secondary" class="gap-1 pe-0">
                      <bdi class="font-mono">{{ sku }}</bdi>
                      <button
                        hlmBtn
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        [attr.aria-label]="
                          t()('machineGroupServiceRemove').replace('{sku}', sku)
                        "
                        (click)="drop(sku)"
                      >
                        <nabs-action-icon action="cancel" />
                      </button>
                    </span>
                  </li>
                }
              </ul>
            }
            <nabs-lookup
              inputId="machine-group-service"
              [placeholder]="t()('machineGroupServiceSearch')"
              [search]="articles"
              [empty]="t()('calcArticleNone')"
              [value]="chosen()"
              (valueChange)="take($event)"
            />
            <small class="text-muted-foreground">{{
              t()('machineGroupServicesHint')
            }}</small>
          </div>
          <div class="grid gap-2">
            <div>
              <span class="text-sm font-medium">{{
                t()('machineGroupOther')
              }}</span>
              <small class="block text-muted-foreground">{{
                t()('machineGroupOtherHint')
              }}</small>
            </div>
            @for (own of periods.controls; track own) {
              <div
                class="grid items-end gap-2 rounded-lg border p-3 sm:grid-cols-2"
                role="group"
                [attr.aria-label]="t()('machineGroupOther')"
                [formGroup]="own"
              >
                <div class="grid gap-1.5">
                  <label hlmLabel [for]="'machine-group-from-' + $index">{{
                    t()('machineGroupOtherFrom')
                  }}</label>
                  <nabs-date-field
                    [inputId]="'machine-group-from-' + $index"
                    formControlName="from"
                  />
                </div>
                <div class="grid gap-1.5">
                  <label hlmLabel [for]="'machine-group-through-' + $index">{{
                    t()('machineGroupOtherThrough')
                  }}</label>
                  <nabs-date-field
                    [inputId]="'machine-group-through-' + $index"
                    formControlName="through"
                  />
                </div>
                @if (own.value.shifts; as chosen) {
                  <div class="grid gap-1.5 sm:col-span-2">
                    <span class="text-sm font-medium">{{ t()('shifts') }}</span>
                    <nabs-shift-picker
                      [attr.aria-label]="t()('shifts')"
                      [shifts]="shifts()"
                      [chosen]="chosen"
                      (chosenChange)="own.controls.shifts.setValue($event)"
                    />
                  </div>
                } @else {
                  <div class="grid gap-1.5">
                    <label hlmLabel [for]="'machine-group-other-' + $index">{{
                      t()('machineGroupOtherHours')
                    }}</label>
                    <input
                      hlmInput
                      [id]="'machine-group-other-' + $index"
                      formControlName="hours"
                      inputmode="decimal"
                      maxlength="5"
                      autocomplete="off"
                    />
                  </div>
                }
                <div
                  class="flex items-end gap-2"
                  [class.sm:col-span-2]="own.value.shifts"
                >
                  <div class="grid flex-1 gap-1.5">
                    <label hlmLabel [for]="'machine-group-reason-' + $index">{{
                      t()('machineGroupOtherReason')
                    }}</label>
                    <input
                      hlmInput
                      [id]="'machine-group-reason-' + $index"
                      formControlName="reason"
                      maxlength="80"
                      autocomplete="off"
                    />
                  </div>
                  <button
                    hlmBtn
                    type="button"
                    variant="ghost"
                    size="icon"
                    [attr.aria-label]="t()('machineGroupOtherRemove')"
                    [title]="t()('machineGroupOtherRemove')"
                    (click)="periods.removeAt($index)"
                  >
                    <nabs-action-icon action="delete" />
                  </button>
                </div>
              </div>
            }
            <button
              hlmBtn
              type="button"
              variant="outline"
              size="sm"
              class="justify-self-start"
              (click)="addPeriod()"
            >
              <nabs-action-icon action="create" />
              {{ t()('machineGroupOtherAdd') }}
            </button>
          </div>
          <div class="grid gap-2">
            <div>
              <span class="text-sm font-medium">{{ t()('machineUnits') }}</span>
              <small class="block text-muted-foreground">{{
                t()('machineUnitsHint')
              }}</small>
            </div>
            @for (own of units.controls; track own) {
              <div class="flex gap-2" [formGroup]="own">
                <input
                  hlmInput
                  class="flex-1"
                  [id]="'machine-group-unit-' + $index"
                  formControlName="name"
                  maxlength="60"
                  autocomplete="off"
                  [attr.aria-label]="unitLabel('machineUnitName', $index)"
                />
                <button
                  hlmBtn
                  type="button"
                  variant="ghost"
                  size="icon"
                  [attr.aria-label]="unitLabel('machineUnitRemove', $index)"
                  (click)="units.removeAt($index)"
                >
                  <nabs-action-icon action="delete" />
                </button>
              </div>
            }
            <button
              hlmBtn
              type="button"
              variant="outline"
              size="sm"
              class="justify-self-start"
              (click)="addUnit()"
            >
              <nabs-action-icon action="create" />
              {{ t()('machineUnitAdd') }}
            </button>
          </div>
          <div class="grid gap-1.5 border-t pt-4">
            <label hlmLabel for="machine-group-gap">{{
              t()('machineGroupGap')
            }}</label>
            <input
              hlmInput
              id="machine-group-gap"
              class="max-w-24"
              formControlName="gap"
              inputmode="numeric"
              maxlength="2"
              autocomplete="off"
              aria-describedby="machine-group-gap-hint"
            />
            <small id="machine-group-gap-hint" class="text-muted-foreground">{{
              t()('machineGroupGapHint')
            }}</small>
          </div>
        </form>
        <nabs-feedback tone="error" [message]="problem()" />
        <hlm-dialog-footer>
          @if (known()) {
            <button
              hlmBtn
              type="button"
              variant="ghost"
              class="sm:me-auto"
              [disabled]="busy()"
              (click)="remove()"
            >
              <nabs-action-icon action="delete" />
              {{ t()('machineGroupDelete') }}
            </button>
          }
          <button hlmBtn type="button" variant="outline" (click)="ctx.close()">
            <nabs-action-icon action="cancel" />
            {{ t()('cancel') }}
          </button>
          <button
            hlmBtn
            type="submit"
            form="machine-group-form"
            [disabled]="busy()"
          >
            <nabs-action-icon action="save" />
            {{ t()('machineGroupSave') }}
          </button>
        </hlm-dialog-footer>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class MachineGroupDialog {
  /** What to say about it: somebody else was faster, or nothing. */
  readonly saved = output<Message | null>();
  private readonly api = inject(ArticleApi);
  private readonly preferences = inject(Preferences);
  protected readonly t = this.preferences.t;
  private readonly german = computed(() =>
    this.preferences.locale().startsWith('de'),
  );
  protected readonly days = computed(() => {
    const name = new Intl.DateTimeFormat(this.preferences.locale(), {
      weekday: 'short',
      timeZone: 'UTC',
    });
    return [0, 1, 2, 3, 4, 5, 6].map((day) =>
      name.format(new Date(monday + day * 86400000)),
    );
  });
  private readonly dialog = viewChild.required(HlmDialog);
  protected readonly periods = new FormArray<ReturnType<typeof period>>([]);
  protected readonly units = new FormArray<ReturnType<typeof unit>>([]);
  private readonly week = new FormArray(
    Array.from({ length: 7 }, () => text()),
  );
  protected readonly form = new FormGroup({
    name: text(),
    machines: text(),
    hours: this.week,
    periods: this.periods,
    units: this.units,
    gap: text(),
  });
  protected readonly shifts = signal<Shift[]>([]);
  /** It works in shifts, not only for so many hours. */
  protected readonly byShifts = signal(false);
  /** The shifts from Monday to Sunday. */
  protected readonly plan = signal<string[][]>([]);
  protected readonly services = signal<string[]>([]);
  protected readonly chosen = signal<LookupHit<string> | null>(null);
  protected readonly known = signal<MachineGroup | null>(null);
  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  private all?: MachineGroups;
  private readonly closed = new AbortController();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.closed.abort());
  }

  open(all: MachineGroups, id?: string) {
    const group = all.groups.find((own) => own.id === id);
    const shown = (hours: string) => shownDecimal(hours, this.german());
    this.all = all;
    this.known.set(group ?? null);
    this.problem.set('');
    this.chosen.set(null);
    this.services.set([...(group?.services ?? [])]);
    this.shifts.set(all.shifts ?? []);
    this.byShifts.set(!!all.shifts?.length && (!group || !!group.shifts));
    this.plan.set(group?.shifts ?? this.firstShift());
    this.form.patchValue({
      name: group?.name ?? '',
      machines: String(group?.machines ?? 1),
      hours: (group?.hours ?? ['8', '8', '8', '8', '8', '0', '0']).map(shown),
      gap: String(all.gap_days),
    });
    this.periods.clear();
    for (const own of group?.exceptions ?? [])
      this.periods.push(period(own, shown(own.hours)));
    this.units.clear();
    for (const own of group?.units ?? []) this.units.push(unit(own));
    this.dialog().open();
  }

  /** Where a group starts: the first shift from Monday to Friday. */
  private firstShift() {
    const first = this.shifts()[0]?.id;
    return Array.from({ length: 7 }, (_, day) =>
      first && day < 5 ? [first] : [],
    );
  }

  /** Either way it goes on with what was entered before. */
  protected workBy(shifts: boolean) {
    if (shifts === this.byShifts()) return;
    this.byShifts.set(shifts);
    const shown = (ids: string[]) =>
      shownDecimal(shiftHours(this.shifts(), ids), this.german());
    if (!shifts) this.week.setValue(this.plan().map(shown));
    for (const { controls } of this.periods.controls) {
      const own = controls.shifts.value;
      if (!shifts && own) {
        controls.hours.setValue(shown(own));
        controls.shifts.setValue(null);
      } else if (shifts && this.hours(controls.hours.value) === '0')
        controls.shifts.setValue([]);
    }
  }

  protected addPeriod() {
    const own = period();
    if (this.byShifts()) own.controls.shifts.setValue([]);
    this.periods.push(own);
  }

  protected addUnit() {
    this.units.push(unit());
    setTimeout(() => focusField(`machine-group-unit-${this.units.length - 1}`));
  }

  protected unitLabel(message: Message, index: number) {
    const number = String(index + 1);
    const name = this.units.at(index).value.name?.trim();
    return this.t()(message)
      .replace('{number}', number)
      .replace('{name}', () => name || number);
  }

  protected readonly articles: LookupSearch<string> = async (typed, signal) => {
    const found = await suggestArticles(
      typed,
      this.api.requestHeaders(),
      signal,
    );
    if (found.kind !== 'found')
      return {
        note: this.t()(
          found.kind === 'denied'
            ? 'quotationArticleDenied'
            : 'quotationArticleUnavailable',
        ),
      };
    return found.articles.map(({ sku, name }) => ({
      key: sku,
      label: sku,
      detail: name,
      value: sku,
    }));
  };

  protected take(hit: LookupHit<string> | null) {
    this.chosen.set(hit);
    if (!hit) return;
    const sku = hit.value;
    const owner = this.all?.groups.find(
      ({ id, services }) => id !== this.known()?.id && services?.includes(sku),
    );
    this.problem.set(
      owner
        ? this.t()('machineGroupServiceTaken')
            .replace('{sku}', sku)
            .replace('{name}', () => owner.name)
        : '',
    );
    if (!owner && !this.services().includes(sku))
      this.services.update((own) => [...own, sku]);
    queueMicrotask(() => this.chosen.set(null));
  }

  protected drop(sku: string) {
    this.services.update((own) => own.filter((one) => one !== sku));
  }

  private hours(typed = '') {
    const hours = typedDecimal(typed, this.german(), 2);
    return hours !== null && Number(hours) <= 24 ? hours : null;
  }

  /** The group as typed, or the field to correct and why. */
  private typed(): MachineGroup | readonly [field: string, why: string] {
    const { name, machines } = this.form.getRawValue();
    const count = Number(machines.trim());
    const own = name.trim();
    // The form itself marks and counts an empty name.
    if (!own) return ['name', ''];
    if (!Number.isInteger(count) || count < 1 || count > 99)
      return ['count', `${this.t()('machineGroupCount')}: 1–99`];
    let hours: string[] = [];
    if (this.byShifts()) {
      hours = this.plan().map((ids) => shiftHours(this.shifts(), ids));
      const long = hours.findIndex((own) => Number(own) > 24);
      if (long >= 0)
        return [
          'shifts',
          this.t()('machineGroupTooLong').replace(
            '{day}',
            this.days()[long] ?? '',
          ),
        ];
      if (!this.plan().some((ids) => ids.length))
        return ['shifts', this.t()('machineGroupShiftsNeeded')];
    } else
      for (const [day, { value }] of this.week.controls.entries()) {
        const read = this.hours(value);
        if (read === null) return [`day-${day}`, `${this.days()[day]}: 0–24 h`];
        hours.push(read);
      }
    const id = this.known()?.id ?? crypto.randomUUID();
    if (
      this.all?.groups.some(
        (other) =>
          other.id !== id && other.name.toLowerCase() === own.toLowerCase(),
      )
    )
      return ['name', this.t()('machineGroupSameName')];
    const exceptions: OtherHours[] = [];
    for (const [
      index,
      { controls, value },
    ] of this.periods.controls.entries()) {
      const { from = '', through = '', reason = '' } = value;
      const own = value.shifts;
      const other = own
        ? shiftHours(this.shifts(), own)
        : this.hours(value.hours);
      const wrong =
        !from || controls.from.invalid
          ? 'from'
          : !through || controls.through.invalid || through < from
            ? 'through'
            : 'other';
      if (wrong !== 'other' || other === null)
        return [`${wrong}-${index}`, this.t()('machineGroupOtherInvalid')];
      exceptions.push({
        from,
        through,
        hours: other,
        ...(own ? { shifts: own } : {}),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
    }
    // A line left empty names no machine.
    const units = this.units
      .getRawValue()
      .map((unit, index) => ({ id: unit.id, name: unit.name.trim(), index }))
      .filter(({ name }) => name);
    const taken = (this.all?.groups ?? [])
      .filter((other) => other.id !== id)
      .flatMap((other) => other.units ?? [])
      .map(({ name }) => name.toLowerCase());
    for (const { name, index } of units) {
      if (taken.includes(name.toLowerCase()))
        return [`unit-${index}`, this.t()('machineUnitSame')];
      taken.push(name.toLowerCase());
    }
    if (units.length > count) return ['count', this.t()('machineUnitMost')];
    return {
      id,
      name: own,
      machines: count,
      hours,
      ...(this.byShifts() ? { shifts: this.plan() } : {}),
      ...(this.services().length ? { services: this.services() } : {}),
      ...(units.length
        ? { units: units.map(({ id, name }) => ({ id, name })) }
        : {}),
      ...(exceptions.length ? { exceptions } : {}),
    };
  }

  protected save() {
    const group = this.typed();
    const gap = Number(this.form.controls.gap.value.trim() || NaN);
    if (!('id' in group)) return this.wrong(...group);
    if (!Number.isInteger(gap) || gap < 0 || gap > 20)
      return this.wrong('gap', `${this.t()('machineGroupGap')}: 0–20`);
    void this.write(
      (groups) =>
        this.known()
          ? groups.map((own) => (own.id === group.id ? group : own))
          : [...groups, group],
      gap,
    );
  }

  private wrong(field: string, why: string) {
    this.problem.set(why);
    focusField(`machine-group-${field}`);
  }

  protected remove() {
    const id = this.known()?.id;
    void this.write((groups) => groups.filter((own) => own.id !== id));
  }

  private async write(
    change: (groups: MachineGroup[]) => MachineGroup[],
    gap?: number,
  ) {
    const all = this.all;
    if (!all || this.busy()) return;
    this.busy.set(true);
    this.problem.set('');
    const written = await saveMachineGroups(
      {
        ...all,
        groups: change(all.groups),
        gap_days: gap ?? all.gap_days,
      },
      { headers: this.api.requestHeaders(), signal: this.closed.signal },
    );
    if (this.closed.signal.aborted) return;
    this.busy.set(false);
    if (written.kind === 'invalid')
      return this.problem.set(this.t()('machineGroupInvalid'));
    if (written.kind !== 'ok' && written.kind !== 'conflict')
      return this.problem.set(this.t()(workProblem(written.kind)));
    this.dialog().close();
    this.saved.emit(written.kind === 'ok' ? null : 'workChanged');
  }
}
