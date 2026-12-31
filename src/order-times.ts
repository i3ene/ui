import {
  Component,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { Preferences } from './preferences';
import { Feedback } from './ui';
import { Values } from './values';
import { WorkingTime } from './working-time';
import {
  clock,
  readWorkEntries,
  workName,
  type WorkEntry,
} from './working-time-api';
import { WorkingTimeForm } from './working-time-form';

/** The single times on an order, for who may see those of everybody. Whoever
 * may correct them does it here. */
@Component({
  selector: 'nabs-order-times',
  imports: [ActionIcon, Feedback, HlmButton, HlmDialogImports, WorkingTimeForm],
  template: `
    <hlm-dialog (closed)="order.set(null)">
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
        [closeLabel]="t()('shellClose')"
      >
        <hlm-dialog-header>
          <h2 hlmDialogTitle class="pe-6">{{ title() }}</h2>
        </hlm-dialog-header>
        @let found = entries();
        @if (found === 'failed') {
          <nabs-feedback tone="error" [message]="t()('orderTimesFailed')" />
        } @else if (!found) {
          <nabs-feedback [message]="t()('busy')" />
        } @else {
          <ul class="m-0 list-none divide-y p-0">
            @for (entry of found; track entry.id) {
              <li class="flex items-start gap-3 py-2">
                <div class="min-w-0 flex-1">
                  <span class="font-semibold">{{ entry.person ?? '–' }}</span>
                  <span class="text-muted-foreground">
                    · {{ format().date(entry.day) }}</span
                  >
                  <span
                    class="block text-sm text-muted-foreground [overflow-wrap:anywhere]"
                    >{{ about(entry) }}</span
                  >
                  @if (work.history(entry); as before) {
                    <span class="block text-sm text-muted-foreground">{{
                      before
                    }}</span>
                  }
                </div>
                <span class="pt-1 tabular-nums">{{
                  entry.minutes === null
                    ? t()('workingTimeDurationOpen')
                    : clock(entry.minutes) + ' h'
                }}</span>
                @if (work.mayCorrect()) {
                  <button
                    hlmBtn
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    [attr.aria-label]="editLabel(entry)"
                    (click)="form().open(entry)"
                  >
                    <nabs-action-icon action="edit" />
                  </button>
                }
              </li>
            } @empty {
              <li class="py-2 text-muted-foreground">
                {{ t()('orderTimesNone') }}
              </li>
            }
          </ul>
        }
      </hlm-dialog-content>
    </hlm-dialog>
    <nabs-working-time-form />
  `,
})
export class OrderTimes {
  private readonly api = inject(ArticleApi);
  protected readonly work = inject(WorkingTime);
  protected readonly t = inject(Preferences).t;
  protected readonly format = inject(Values).format;
  protected readonly clock = clock;
  private readonly dialog = viewChild.required(HlmDialog);
  protected readonly form = viewChild.required(WorkingTimeForm);
  protected readonly order = signal<{ id: string; name: string } | null>(null);
  protected readonly entries = signal<WorkEntry[] | 'failed' | null>(null);
  protected readonly title = computed(() =>
    this.t()('orderTimesOf').replace('{name}', () => this.order()?.name ?? ''),
  );

  constructor() {
    effect((cleanup) => {
      const order = this.order();
      this.work.changed();
      if (!order) return this.entries.set(null);
      if (!this.api.credentialStillCurrent()) return;
      const controller = new AbortController();
      cleanup(() => controller.abort());
      void readWorkEntries('sales_order', order.id, {
        headers: this.api.requestHeaders(),
        signal: controller.signal,
      }).then((read) => {
        if (!controller.signal.aborted)
          this.entries.set(read.kind === 'ok' ? read.value : 'failed');
      });
    });
  }

  open(order: { id: string; name: string }) {
    this.order.set(order);
    this.dialog().open();
  }

  /** The step or assembly order, and the person's note. */
  protected about({ subject, note }: WorkEntry) {
    const on = subject.step?.title ?? workName(subject);
    return [on, note].filter(Boolean).join(' · ');
  }

  protected editLabel(entry: WorkEntry) {
    return this.t()('workingTimeEditLabel')
      .replace('{name}', () => entry.person ?? workName(entry.subject))
      .replace('{day}', this.format().date(entry.day));
  }
}
