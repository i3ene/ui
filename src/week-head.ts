import { Component, computed, inject, input } from '@angular/core';
import { ActionIcon } from './action-icon';
import { Preferences } from './preferences';
import { Values } from './values';
import { closedDays, type Workload } from './workload-api';

/** "Week 2", its Monday and how many of its days the company is closed. */
@Component({
  selector: 'nabs-week-head',
  imports: [ActionIcon],
  template: `
    {{ t()('workloadWeek').replace('{number}', '' + week().number) }}
    <span class="block text-xs font-normal text-muted-foreground">{{
      format().date(week().start)
    }}</span>
    @if (closed(); as own) {
      <span
        class="flex items-center justify-center gap-1 text-xs font-normal whitespace-nowrap text-muted-foreground"
        [title]="own.names"
      >
        <nabs-action-icon action="absent" />
        {{ own.label }}
        <span class="sr-only">{{ own.names }}</span>
      </span>
    }
  `,
})
export class WeekHead {
  readonly week = input.required<Workload['weeks'][number]>();
  protected readonly t = inject(Preferences).t;
  protected readonly format = inject(Values).format;
  protected readonly closed = computed(() =>
    closedDays(this.week(), this.t(), this.format().date),
  );
}
