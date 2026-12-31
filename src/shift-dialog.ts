import {
  Component,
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
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { focusField } from './entry-problem';
import type { Message } from './messages';
import { Preferences } from './preferences';
import { overnight, shiftMinutes, typedClock } from './shifts';
import { Feedback } from './ui';
import { Values } from './values';
import {
  saveMachineGroups,
  workProblem,
  type MachineGroups,
  type Shift,
} from './workload-api';

const text = (value = '') => new FormControl(value, { nonNullable: true });
const row = (own?: Partial<Shift>) =>
  new FormGroup({
    id: text(own?.id ?? crypto.randomUUID()),
    name: text(own?.name),
    from: text(own?.from),
    to: text(own?.to),
    pause: text(String(own?.break_minutes ?? 30)),
  });
/** The usual three; a company with one shift takes the first. */
const usual = [
  { name: 'shiftEarly', from: '06:00', to: '14:00' },
  { name: 'shiftLate', from: '14:00', to: '22:00' },
  { name: 'shiftNight', from: '22:00', to: '06:00' },
] as const;
const single = { name: 'shiftDay', from: '07:00', to: '15:30' } as const;
const most = 10;

/** When people work: the shifts of the company, named once. */
@Component({
  selector: 'nabs-shift-dialog',
  imports: [
    ActionIcon,
    Feedback,
    HlmButton,
    HlmDialogImports,
    HlmInput,
    HlmLabel,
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
          <h2 hlmDialogTitle>{{ t()('shifts') }}</h2>
          <p hlmDialogDescription>{{ t()('shiftsHint') }}</p>
        </hlm-dialog-header>
        @if (!rows.length) {
          <div class="grid gap-2">
            <p class="m-0 text-sm font-medium">{{ t()('shiftsStart') }}</p>
            <div class="grid gap-2 sm:grid-cols-3">
              @for (count of [1, 2, 3]; track count) {
                <button
                  hlmBtn
                  type="button"
                  variant="outline"
                  class="h-auto flex-col items-start justify-start gap-1 p-3 text-start whitespace-normal"
                  (click)="start(count)"
                >
                  <span class="font-medium">{{
                    t()(count === 1 ? 'shiftsOne' : 'shiftsMany').replace(
                      '{count}',
                      '' + count
                    )
                  }}</span>
                  @for (own of pattern(count); track own.name) {
                    <span
                      class="text-xs font-normal whitespace-nowrap text-muted-foreground tabular-nums"
                      >{{ t()(own.name) }} {{ own.from }}–{{ own.to }}</span
                    >
                  }
                </button>
              }
            </div>
          </div>
        }
        <form
          id="shift-form"
          class="grid gap-3"
          (input)="problem.set('')"
          (submit)="$event.preventDefault(); save()"
        >
          @for (own of rows.controls; track own) {
            <div
              class="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_5.5rem_5.5rem_6.5rem_auto]"
              role="group"
              [attr.aria-label]="own.value.name || t()('shift')"
              [formGroup]="own"
            >
              <div class="col-span-full grid gap-1.5 sm:col-span-1">
                <label hlmLabel [for]="'shift-name-' + $index">{{
                  t()('machineGroupName')
                }}</label>
                <input
                  hlmInput
                  [id]="'shift-name-' + $index"
                  formControlName="name"
                  maxlength="40"
                  autocomplete="off"
                />
              </div>
              <div class="grid gap-1.5">
                <label hlmLabel [for]="'shift-from-' + $index">{{
                  t()('machineGroupOtherFrom')
                }}</label>
                <input
                  hlmInput
                  class="tabular-nums"
                  [id]="'shift-from-' + $index"
                  formControlName="from"
                  inputmode="text"
                  placeholder="06:00"
                  maxlength="5"
                  autocomplete="off"
                  (blur)="tidy(own.controls.from)"
                />
              </div>
              <div class="grid gap-1.5">
                <label hlmLabel [for]="'shift-to-' + $index">{{
                  t()('shiftTo')
                }}</label>
                <input
                  hlmInput
                  class="tabular-nums"
                  [id]="'shift-to-' + $index"
                  formControlName="to"
                  inputmode="text"
                  placeholder="14:00"
                  maxlength="5"
                  autocomplete="off"
                  (blur)="tidy(own.controls.to)"
                />
              </div>
              <div class="grid gap-1.5">
                <label hlmLabel [for]="'shift-pause-' + $index">{{
                  t()('shiftPause')
                }}</label>
                <input
                  hlmInput
                  class="tabular-nums"
                  [id]="'shift-pause-' + $index"
                  formControlName="pause"
                  inputmode="numeric"
                  maxlength="3"
                  autocomplete="off"
                />
              </div>
              <button
                hlmBtn
                type="button"
                variant="ghost"
                size="icon"
                [attr.aria-label]="removal(own.value.name)"
                [title]="removal(own.value.name)"
                (click)="drop($index)"
              >
                <nabs-action-icon action="delete" />
              </button>
              <small class="col-span-full text-muted-foreground">{{
                told($index)
              }}</small>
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
              {{ t()('shiftAdd') }}
            </button>
          }
        </form>
        <nabs-feedback tone="error" [message]="problem()" />
        <hlm-dialog-footer>
          <button hlmBtn type="button" variant="outline" (click)="ctx.close()">
            <nabs-action-icon action="cancel" />
            {{ t()('cancel') }}
          </button>
          <button hlmBtn type="submit" form="shift-form" [disabled]="busy()">
            <nabs-action-icon action="save" />
            {{ t()('machineGroupSave') }}
          </button>
        </hlm-dialog-footer>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class ShiftDialog {
  /** What to say about it: somebody else was faster, or nothing. */
  readonly saved = output<Message | null>();
  private readonly api = inject(ArticleApi);
  protected readonly t = inject(Preferences).t;
  private readonly format = inject(Values).format;
  private readonly dialog = viewChild.required(HlmDialog);
  protected readonly rows = new FormArray<ReturnType<typeof row>>([]);
  protected readonly busy = signal(false);
  protected readonly problem = signal('');
  protected readonly most = most;
  private all?: MachineGroups;
  private readonly closed = new AbortController();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.closed.abort());
  }

  open(all: MachineGroups) {
    this.all = all;
    this.problem.set('');
    this.rows.clear();
    for (const own of all.shifts ?? [])
      this.rows.push(row({ break_minutes: 0, ...own }));
    this.dialog().open();
  }

  protected readonly pattern = (count: number) =>
    count === 1 ? [single] : usual.slice(0, count);

  protected start(count: number) {
    for (const { name, ...times } of this.pattern(count))
      this.rows.push(row({ name: this.t()(name), ...times }));
    setTimeout(() => focusField('shift-name-0'));
  }

  protected add() {
    // It usually begins where the last one ends.
    this.rows.push(row({ from: this.rows.controls.at(-1)?.value.to ?? '' }));
    const last = this.rows.length - 1;
    setTimeout(() => focusField(`shift-name-${last}`));
  }

  protected tidy(clock: FormControl<string>) {
    const read = typedClock(clock.value);
    if (read) clock.setValue(read);
  }

  protected removal(name = '') {
    return this.t()('machineUnitRemove').replace(
      '{name}',
      () => name || this.t()('shift'),
    );
  }

  private users(id: string) {
    return (this.all?.groups ?? [])
      .filter(
        ({ shifts, exceptions }) =>
          shifts?.some((day) => day.includes(id)) ||
          exceptions?.some((own) => own.shifts?.includes(id)),
      )
      .map(({ name }) => name)
      .join(', ');
  }

  protected drop(index: number) {
    const { id, name } = this.rows.at(index).getRawValue();
    const users = this.users(id);
    this.problem.set(
      users
        ? this.t()('shiftUsed')
            .replace('{name}', () => name)
            .replace('{groups}', () => users)
        : '',
    );
    if (!users) this.rows.removeAt(index);
  }

  private times(index: number) {
    const { from, to, pause } = this.rows.at(index).getRawValue();
    const [start, end] = [typedClock(from), typedClock(to)];
    const minutes = Number(pause.trim() || 0);
    if (!start) return { wrong: 'from' } as const;
    if (!end || start === end) return { wrong: 'to' } as const;
    const read = { from: start, to: end, break_minutes: minutes };
    return Number.isInteger(minutes) && minutes >= 0 && shiftMinutes(read) > 0
      ? read
      : ({ wrong: 'pause' } as const);
  }

  /** "7.5 h, until the next day · Milling, Turning" */
  protected told(index: number) {
    const read = this.times(index);
    if ('wrong' in read) return this.t()('shiftTimesNeeded');
    const hours = String(Math.floor((shiftMinutes(read) * 100) / 60) / 100);
    return [
      this.format().quantity(hours, 'H'),
      overnight(read) ? this.t()('shiftOvernight') : '',
      this.users(this.rows.at(index).getRawValue().id),
    ]
      .filter(Boolean)
      .join(' · ');
  }

  /** The shifts as typed, or the field to correct and why. */
  private typed(): Shift[] | readonly [field: string, why: string] {
    const names: string[] = [];
    const shifts: Shift[] = [];
    for (const [index, control] of this.rows.controls.entries()) {
      const { id, name } = control.getRawValue();
      const own = name.trim();
      if (!own) return [`name-${index}`, this.t()('shiftNameNeeded')];
      if (names.includes(own.toLowerCase()))
        return [`name-${index}`, this.t()('shiftSameName')];
      names.push(own.toLowerCase());
      const read = this.times(index);
      if ('wrong' in read)
        return [
          `${read.wrong}-${index}`,
          this.t()(
            read.wrong === 'pause' ? 'shiftPauseInvalid' : 'shiftTimesNeeded',
          ),
        ];
      shifts.push({ id, name: own, ...read });
    }
    return shifts;
  }

  protected async save() {
    const all = this.all;
    const shifts = this.typed();
    if (!all || this.busy()) return;
    if (typeof shifts[0] === 'string') {
      this.problem.set(String(shifts[1]));
      return focusField(`shift-${shifts[0]}`);
    }
    this.busy.set(true);
    this.problem.set('');
    const written = await saveMachineGroups(
      { ...all, shifts: shifts as Shift[] },
      { headers: this.api.requestHeaders(), signal: this.closed.signal },
    );
    if (this.closed.signal.aborted) return;
    this.busy.set(false);
    if (written.kind === 'invalid')
      return this.problem.set(this.t()('shiftsInvalid'));
    if (written.kind !== 'ok' && written.kind !== 'conflict')
      return this.problem.set(this.t()(workProblem(written.kind)));
    this.dialog().close();
    this.saved.emit(written.kind === 'ok' ? null : 'workChanged');
  }
}
