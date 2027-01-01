import { Component, computed, inject, input, output } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmToggle } from '@spartan-ng/helm/toggle';
import { ActionIcon } from './action-icon';
import { Preferences } from './preferences';
import { Values } from './values';
import type { Shift } from './workload-api';

/** "6", "630", "6.30" and "06:30" are all times; anything else is none. */
export function typedClock(typed: string): string | null {
  const [, hours = '', minutes = '00'] =
    /^(\d{1,2})(?:[:.]?(\d{2}))?$/.exec(typed.trim()) ?? [];
  return hours && Number(hours) < 24 && Number(minutes) < 60
    ? `${hours.padStart(2, '0')}:${minutes}`
    : null;
}

const minute = (clock: string) => {
  const [hours, minutes] = clock.split(':').map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
};

export const overnight = ({ from, to }: Pick<Shift, 'from' | 'to'>) =>
  minute(to) <= minute(from);

/** What people work in it, without the break. */
export const shiftMinutes = (shift: Omit<Shift, 'id' | 'name'>) =>
  minute(shift.to) -
  minute(shift.from) +
  (overnight(shift) ? 1440 : 0) -
  (shift.break_minutes ?? 0);

/** The minutes of a day in these shifts; time that two share counts once. */
const covered = (shifts: readonly Shift[]) => {
  const length = ({ from, to }: Shift) =>
    (minute(to) - minute(from) + 1440) % 1440;
  let minutes = 0;
  for (let at = 0; at < 1440; at++)
    if (
      shifts.some((own) => (at - minute(own.from) + 1440) % 1440 < length(own))
    )
      minutes++;
  return minutes;
};

/** The hours of these shifts together, as the owner counts them: time that two
 * share, to hand over, counts once. */
export const shiftHours = (
  shifts: readonly Shift[],
  ids: readonly string[],
) => {
  const chosen = shifts.filter(({ id }) => ids.includes(id));
  let minutes = covered(chosen);
  for (const own of chosen) minutes -= own.break_minutes ?? 0;
  return String(Math.floor((Math.max(0, minutes) * 100) / 60) / 100);
};

/** Early, late, night: whatever way they were chosen. */
export const inOrder = (shifts: readonly Shift[], ids: readonly string[]) =>
  shifts.filter(({ id }) => ids.includes(id));

/** The day with the most hours, which stands for the week. */
export const usualShifts = (
  shifts: readonly Shift[],
  week: readonly (readonly string[])[] = [],
) =>
  week.reduce<readonly string[]>(
    (most, day) =>
      Number(shiftHours(shifts, day)) > Number(shiftHours(shifts, most))
        ? day
        : most,
    [],
  );

/** So many minutes two shifts may share, to hand over. */
const handOver = 60;

/** The shift that would come after these. One that mostly runs beside them, as
 * a day shift does beside the early one, is none, as for the owner. */
export function nextShift(shifts: readonly Shift[], used: readonly string[]) {
  const worked = inOrder(shifts, used);
  const shared = (a: Shift, b: Shift) =>
    covered([a]) + covered([b]) - covered([a, b]);
  const after = ({ from }: Shift) =>
    Math.min(
      ...worked.map((own) => (minute(from) - minute(own.from) + 1440) % 1440),
    );
  return shifts
    .filter(
      (own) =>
        !used.includes(own.id) &&
        worked.every((other) => shared(own, other) <= handOver),
    )
    .sort((a, b) => after(a) - after(b))[0];
}

const toggled = (ids: readonly string[], id: string) =>
  ids.includes(id) ? ids.filter((own) => own !== id) : [...ids, id];

/** The shifts of one day or period: tapped on and off. */
@Component({
  selector: 'nabs-shift-picker',
  imports: [HlmToggle],
  host: { class: 'flex flex-wrap items-center gap-2', role: 'group' },
  template: `
    @for (shift of shifts(); track shift.id) {
      <button
        hlmToggle
        type="button"
        variant="outline"
        [state]="chosen().includes(shift.id) ? 'on' : 'off'"
        (stateChange)="toggle(shift.id)"
        class="data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
      >
        {{ shift.name }}
      </button>
    }
    <span class="text-sm text-muted-foreground" aria-live="polite">
      {{
        chosen().length
          ? format().quantity(hours(), 'H')
          : t()('shiftPickerNone')
      }}
    </span>
  `,
})
export class ShiftPicker {
  readonly shifts = input.required<readonly Shift[]>();
  readonly chosen = input.required<readonly string[]>();
  readonly chosenChange = output<string[]>();
  protected readonly t = inject(Preferences).t;
  protected readonly format = inject(Values).format;
  protected readonly hours = computed(() =>
    shiftHours(this.shifts(), this.chosen()),
  );

  protected toggle(id: string) {
    this.chosenChange.emit([...toggled(this.chosen(), id)]);
  }
}

/** On which days a group works in which shift: a week to tap. */
@Component({
  selector: 'nabs-shift-week',
  imports: [ActionIcon, HlmButton, HlmToggle],
  template: `
    <table class="w-full table-fixed border-collapse text-sm">
      <caption class="sr-only">
        {{
          t()('machineGroupWorks')
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col" class="w-24 sm:w-40">
            <span class="sr-only">{{ t()('shift') }}</span>
          </th>
          @for (day of days(); track $index) {
            <th
              scope="col"
              class="pb-1 text-center font-medium text-muted-foreground"
            >
              {{ day }}
            </th>
          }
        </tr>
      </thead>
      <tbody>
        @for (shift of shifts(); track shift.id) {
          <tr>
            <th scope="row" class="py-1 pe-2 text-start font-normal">
              <button
                hlmBtn
                type="button"
                variant="link"
                class="h-auto max-w-full justify-start p-0 text-start whitespace-normal"
                [title]="t()('shiftWeekdays')"
                [attr.aria-label]="shift.name + ': ' + t()('shiftWeekdays')"
                (click)="weekdays(shift.id)"
              >
                {{ shift.name }}
              </button>
              <span
                class="block text-xs whitespace-nowrap text-muted-foreground"
                >{{ shift.from }}–{{ shift.to }}</span
              >
            </th>
            @for (day of days(); track $index) {
              @let on = week()[$index]?.includes(shift.id) ?? false;
              <td class="p-0.5">
                <button
                  hlmToggle
                  type="button"
                  variant="outline"
                  class="h-9 w-full align-middle min-w-0 px-0 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                  [aria-label]="shift.name + ', ' + day"
                  [state]="on ? 'on' : 'off'"
                  (stateChange)="toggle($index, shift.id)"
                >
                  @if (on) {
                    <nabs-action-icon action="choose" />
                  }
                </button>
              </td>
            }
          </tr>
        }
      </tbody>
      <tfoot>
        <tr>
          <th
            scope="row"
            class="pt-1 text-start font-normal text-muted-foreground"
          >
            {{ t()('shiftHoursADay') }}
          </th>
          @for (hours of sums(); track $index) {
            <td class="pt-1 text-center tabular-nums text-muted-foreground">
              {{ hours }}
            </td>
          }
        </tr>
      </tfoot>
    </table>
  `,
})
export class ShiftWeek {
  readonly shifts = input.required<readonly Shift[]>();
  /** The names of the days, from Monday. */
  readonly days = input.required<readonly string[]>();
  readonly week = input.required<readonly (readonly string[])[]>();
  readonly weekChange = output<string[][]>();
  protected readonly t = inject(Preferences).t;
  private readonly format = inject(Values).format;
  protected readonly sums = computed(() =>
    this.week().map((day) =>
      day.length ? this.format().plain(shiftHours(this.shifts(), day)) : '–',
    ),
  );

  protected toggle(day: number, id: string) {
    this.change((own, index) => (index === day ? toggled(own, id) : own));
  }

  /** Monday to Friday at once; again takes them away. */
  protected weekdays(id: string) {
    const all = this.week()
      .slice(0, 5)
      .every((day) => day.includes(id));
    this.change((own, index) => {
      if (index > 4 || own.includes(id) !== all) return own;
      return toggled(own, id);
    });
  }

  private change(
    change: (day: readonly string[], index: number) => readonly string[],
  ) {
    this.weekChange.emit(
      this.week().map((day, index) => [...change(day, index)]),
    );
  }
}
