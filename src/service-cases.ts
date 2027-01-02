import {
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { isoDay } from './date-field';
import {
  deliveredUnitChange,
  deliveredUnitRead,
  deliveredUnitsRoute,
} from './delivered-unit-api';
import { FilterBar, type ActiveFilter, type ListFacet } from './filter-bar';
import type { Message } from './messages';
import { PageStepper } from './page-stepper';
import { Preferences } from './preferences';
import {
  recordLinkScope,
  recordScopeQuery,
  recordScopeStatus,
} from './record-links';
import { RecordCell, RecordList, type RecordColumn } from './record-list';
import { listServiceCases, type ServiceCase } from './service-case-api';
import { caseKindLabel, ServiceCaseForm } from './service-case-form';
import { Feedback, ListPanel, PageHeading, StatusLabel } from './ui';
import { UnitNames } from './unit-names';
import { statuses, Values } from './values';

type Loaded =
  | { kind: 'busy' | 'denied' | 'failed' }
  | { kind: 'ok'; items: ServiceCase[]; next: string | null };

/** Every service case that is not done, the most urgent first; or those that
 * are, the newest first. */
@Component({
  selector: 'nabs-service-cases',
  imports: [
    ActionIcon,
    Feedback,
    FilterBar,
    HlmButton,
    ListPanel,
    PageHeading,
    PageStepper,
    RecordCell,
    RecordList,
    ServiceCaseForm,
    StatusLabel,
  ],
  template: `
    <nabs-page-heading
      [title]="t()('serviceCases')"
      [description]="t()('serviceCasesGuide')"
    >
      @if (canOpen()) {
        <button
          hlmBtn
          type="button"
          aria-haspopup="dialog"
          (click)="form.open(null)"
        >
          <nabs-action-icon action="create" />
          {{ t()('serviceCaseNew') }}
        </button>
      }
    </nabs-page-heading>
    <nabs-service-case-form #form (saved)="retry()" />
    @if (access(); as error) {
      <nabs-feedback [message]="t()(error)" />
    } @else {
      <section
        nabsListPanel
        headingId="service-cases"
        aria-labelledby="service-cases"
        [showTitle]="false"
        [title]="t()(title())"
      >
        <nabs-filter-bar
          [chipsOnly]="true"
          [facets]="facets()"
          [active]="activeFilters()"
          (chosen)="show($event.value)"
          (cleared)="show(null)"
          (removed)="show(null)"
        />
        @let state = loaded();
        @switch (state.kind) {
          @case ('busy') {
            <nabs-feedback [message]="t()('busy')" />
          }
          @case ('denied') {
            <nabs-feedback tone="error" [message]="t()('unitDenied')" />
          }
          @case ('failed') {
            <nabs-feedback
              tone="error"
              [message]="t()('deliveredUnitsFailed')"
            />
            <button
              hlmBtn
              variant="outline"
              type="button"
              class="justify-self-start"
              (click)="retry()"
            >
              <nabs-action-icon action="retry" />
              {{ t()('unitRetry') }}
            </button>
          }
        }
        @if (state.kind === 'ok') {
          <nabs-record-list
            listId="service-cases"
            [caption]="t()(title())"
            [hideCaption]="true"
            [columns]="columns()"
            [rows]="state.items"
            [pageOnly]="!!state.next || !!before().length"
            [emptyText]="
              t()(done() ? 'serviceCasesNoneDone' : 'serviceCasesNone')
            "
            key="id"
          >
            <ng-template [nabsCellOf]="state.items" nabsCell="problem" let-item>
              {{ item.problem }}
              <span class="block text-sm text-muted-foreground sm:hidden"
                >{{ item.serial }} ·
                {{ item.assignee ?? t()('serviceCaseUnassigned') }}</span
              >
            </ng-template>
            <ng-template [nabsCellOf]="state.items" nabsCell="due" let-item>
              @if (late(item)) {
                <nabs-status-label tone="error" icon="attention"
                  ><span class="sr-only">{{ t()('serviceCaseLate') }}: </span
                  >{{ format().date(item.dueOn!) }}</nabs-status-label
                >
              } @else {
                {{ item.dueOn ? format().date(item.dueOn) : '–' }}
              }
            </ng-template>
            <ng-template [nabsCellOf]="state.items" nabsCell="state" let-item>
              @let shown = states[item.state];
              <nabs-status-label [tone]="shown.tone" [icon]="shown.icon">{{
                t()(shown.label)
              }}</nabs-status-label>
            </ng-template>
          </nabs-record-list>
          @if (state.next || before().length) {
            <nabs-page-stepper
              [page]="before().length + 1"
              [pageSize]="50"
              [resizable]="false"
              [complete]="true"
              [hasNext]="!!state.next"
              (previous)="before.set(before().slice(0, -1))"
              (next)="before.set([...before(), state.next!])"
            />
          }
        }
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--section-gap);
    }
  `,
})
export class ServiceCases {
  private readonly api = inject(ArticleApi);
  protected readonly t = inject(Preferences).t;
  protected readonly format = inject(Values).format;
  protected readonly states = statuses.serviceCase;
  private readonly names = new UnitNames();
  private readonly link = toSignal(inject(ActivatedRoute).queryParamMap, {
    requireSync: true,
  });
  protected readonly access = computed<Message | null>(() => {
    if (!this.api.freshCredential()) return 'unitSignIn';
    return (
      recordScopeStatus(
        recordLinkScope(this.link()),
        this.api.grant(),
        this.api.grants(),
        deliveredUnitRead,
      ) ??
      (this.api.grant()?.permissions.includes(deliveredUnitRead)
        ? null
        : 'unitDenied')
    );
  });
  protected readonly canOpen = computed(
    () =>
      !this.access() &&
      !!this.api.grant()?.permissions.includes(deliveredUnitChange),
  );
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly done = computed(() => this.link().get('state') === 'done');
  protected readonly title = computed<Message>(() =>
    this.done() ? 'serviceCasesDone' : 'serviceCasesOpen',
  );
  protected readonly facets = computed<ListFacet[]>(() =>
    this.done()
      ? []
      : [
          {
            key: 'state',
            label: this.t()('serviceCaseState'),
            options: [{ value: 'done', label: this.t()('serviceCaseDone') }],
          },
        ],
  );
  protected readonly activeFilters = computed<ActiveFilter[]>(() =>
    this.done() ? [{ key: 'state', label: this.t()('serviceCaseDone') }] : [],
  );
  /** Where the pages up to this one start, without the first. */
  protected readonly before = linkedSignal<unknown, string[]>({
    source: () => [this.done(), this.api.scopedContext()],
    computation: () => [],
  });
  private readonly attempt = signal(0);
  protected readonly loaded = signal<Loaded>({ kind: 'busy' });
  private readonly scopeQuery = computed(() =>
    recordScopeQuery(this.api.grant()),
  );
  protected readonly columns = computed<readonly RecordColumn<ServiceCase>[]>(
    () => {
      const t = this.t();
      const customers = this.names.customers();
      return [
        {
          key: 'number',
          label: t('serviceCase'),
          header: true,
          summary: 'reference',
          value: (row) => row.number,
          link: (row) => ({
            route: [deliveredUnitsRoute, row.serial],
            queryParams: { ...this.scopeQuery(), unit: row.unitId },
            fragment: `case-${row.id}`,
          }),
        },
        this.done()
          ? {
              key: 'opened',
              label: t('serviceCaseOpenedOn'),
              summary: 'figure',
              value: (row) => this.format().instantDay(row.createdAt),
              sort: (row) => row.createdAt,
            }
          : {
              key: 'due',
              label: t('assistantDetailDueOn'),
              summary: 'figure',
              sort: (row) => row.dueOn ?? '9999',
            },
        {
          key: 'problem',
          label: t('serviceCaseTask'),
          summary: 'title',
          value: (row) => row.problem,
        },
        {
          key: 'kind',
          label: t('serviceCaseKind'),
          value: (row) => t(caseKindLabel(row.kind)),
        },
        {
          key: 'unit',
          label: t('unitProduct'),
          value: (row) => `${this.names.articleText(row)} · ${row.serial}`,
        },
        {
          key: 'customer',
          label: t('unitCustomer'),
          value: (row) =>
            (row.customerId && customers.get(row.customerId)) || '–',
          link: (row) =>
            row.customerId && customers.has(row.customerId)
              ? {
                  route: ['/partners', row.customerId],
                  queryParams: this.scopeQuery(),
                }
              : null,
        },
        {
          key: 'assignee',
          label: t('assistantDetailAssignee'),
          value: (row) => row.assignee ?? t('serviceCaseUnassigned'),
          sort: (row) => row.assignee ?? '',
        },
        ...(this.done()
          ? []
          : [
              {
                key: 'state',
                label: t('serviceCaseState'),
                summary: 'status' as const,
              },
            ]),
      ];
    },
  );

  constructor() {
    effect((cleanup) => {
      this.attempt();
      this.api.scopedContext();
      if (this.access() || !this.api.credentialStillCurrent()) return;
      const controller = new AbortController();
      cleanup(() => controller.abort());
      this.loaded.set({ kind: 'busy' });
      const filter = this.done()
        ? { state: 'done' as const, after: this.before().at(-1) }
        : { state: 'open' as const, order: 'due' as const };
      void this.read(filter, controller.signal);
    });
  }

  private async read(
    filter: Parameters<typeof listServiceCases>[0],
    signal: AbortSignal,
  ) {
    const read = await listServiceCases(filter, {
      headers: this.api.requestHeaders(),
      signal,
    });
    if (signal.aborted) return;
    if (read.kind !== 'ok')
      return this.loaded.set({
        kind: read.kind === 'denied' ? 'denied' : 'failed',
      });
    const { cases, next } = read.value;
    this.loaded.set({ kind: 'ok', items: cases, next });
    await this.names.read(cases, signal);
  }

  protected late(item: ServiceCase) {
    return !!item.dueOn && item.dueOn < isoDay(new Date());
  }

  protected show(state: string | null) {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { state },
      queryParamsHandling: 'merge',
    });
  }

  protected retry() {
    this.attempt.update((value) => value + 1);
  }
}
