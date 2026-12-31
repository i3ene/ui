import { Component, computed, inject, input } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { ActionIcon } from './action-icon';
import { Preferences } from './preferences';
import { RecordLink } from './record-link';
import { Values } from './values';
import type { Job, Workload } from './workload-api';

/** What the machines of a group report that they do now. Only a company that
 * names its machines sees it. */
@Component({
  selector: 'nabs-machines-now',
  imports: [ActionIcon, HlmButton, HlmPopoverImports, RecordLink],
  template: `
    @if (group().units?.length) {
      <hlm-popover align="start" sideOffset="6">
        <button
          hlmBtn
          hlmPopoverTrigger
          type="button"
          variant="link"
          class="h-auto min-h-6 justify-start p-0 text-start text-xs font-normal whitespace-normal"
          [attr.aria-label]="label() + ' · ' + group().name"
        >
          <nabs-action-icon
            [action]="standing() ? 'warning' : busy() ? 'play' : 'pause'"
          />
          {{ label() }}
        </button>
        <div
          hlmPopoverContent
          role="group"
          [attr.aria-label]="label() + ' · ' + group().name"
          class="max-h-[min(24rem,60dvh)] w-[min(22rem,calc(100vw-1rem))] overflow-y-auto"
          *hlmPopoverPortal
        >
          <ul class="m-0 grid list-none gap-3 p-0">
            @for (own of machines(); track own.id) {
              <li class="grid gap-0.5">
                <span class="font-semibold [overflow-wrap:anywhere]">{{
                  own.name
                }}</span>
                @if (own.text) {
                  <span class="tabular-nums">{{ own.text }}</span>
                  @if (own.reason) {
                    <span class="[overflow-wrap:anywhere]">{{
                      own.reason
                    }}</span>
                  }
                  @if (own.job; as job) {
                    <span class="[overflow-wrap:anywhere]">
                      <nabs-record-link kind="sales-order" [ref]="job.id">{{
                        job.number ?? t()('assemblySalesOrder')
                      }}</nabs-record-link>
                      @if (own.step) {
                        · {{ own.step }}
                      }
                    </span>
                  }
                } @else {
                  <span class="text-muted-foreground">{{
                    t()('machineQuiet')
                  }}</span>
                }
              </li>
            }
          </ul>
        </div>
      </hlm-popover>
    }
  `,
})
export class MachinesNow {
  readonly group = input.required<Workload['groups'][number]>();
  readonly jobs = input.required<readonly Job[]>();
  protected readonly t = inject(Preferences).t;
  private readonly format = inject(Values).format;
  protected readonly standing = computed(
    () =>
      (this.group().units ?? []).filter(({ now }) => now?.kind === 'standstill')
        .length,
  );
  protected readonly busy = computed(
    () =>
      (this.group().units ?? []).filter(({ now }) => now).length -
      this.standing(),
  );
  protected readonly label = computed(() => {
    const running = this.t()('machinesBusy')
      .replace('{busy}', String(this.busy()))
      .replace('{count}', String(this.group().units?.length));
    if (!this.standing()) return running;
    const standing = this.t()('machinesStanding');
    return `${running} · ${standing.replace('{count}', String(this.standing()))}`;
  });
  protected readonly machines = computed(() =>
    (this.group().units ?? []).map(({ id, name, now }) => {
      if (!now) return { id, name };
      const job = this.jobs().find((own) => own.id === now.step?.order_id);
      return {
        id,
        name,
        text: this.t()(
          now.kind === 'standstill'
            ? 'machineStandsSince'
            : now.kind === 'setup'
              ? 'machineSetupSince'
              : 'machineRunSince',
        ).replace('{time}', this.format().instant(now.since)),
        reason: now.reason,
        job,
        step: job?.steps.find((own) => own.id === now.step?.step_id)?.title,
      };
    }),
  );
}
