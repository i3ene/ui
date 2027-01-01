import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmStepperImports } from '@spartan-ng/helm/stepper';
import { LucideClipboardCheck, LucideListChecks } from '@lucide/angular';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import {
  classificationRoute,
  type Constraint,
} from './article-classification-api';
import {
  type ClassTemplate,
  type PlannedClass,
  readClassTemplates,
  sendClasses,
  templateConstraint,
  type WantedClass,
} from './class-templates-api';
import { classificationAuthoringAccess } from './classification-authoring-access';
import type { Message } from './messages';
import { Preferences } from './preferences';
import { recordScopeQuery } from './record-links';
import { Feedback, PageHeading, StatusLabel } from './ui';
import { unitName } from './values';

// As many as Master Data takes at once.
const most = 8;

const typeNames: Partial<Record<Constraint['type'], Message>> = {
  text: 'classificationText',
  integer: 'classificationInteger',
  boolean: 'classificationBoolean',
};

interface Draft {
  name: string;
  /** The company has a class of this name; it is left alone. */
  exists: boolean;
  attributes: (PlannedClass['attributes'][number] & { taken: boolean })[];
}

// Ready-made classes: pick, drop what is not needed, create. What the company
// already calls by a name is used as it is; the service says what that is.
@Component({
  imports: [
    ActionIcon,
    Feedback,
    HlmButton,
    HlmCardImports,
    HlmCheckbox,
    HlmLabel,
    HlmStepperImports,
    NgTemplateOutlet,
    PageHeading,
    RouterLink,
    StatusLabel,
  ],
  template: `
    <nabs-page-heading
      [title]="t()('classTemplates')"
      [description]="t()('classTemplatesIntro')"
    >
      @if (!access.accessError() && !created()) {
        <ng-container [ngTemplateOutlet]="next" />
      }
    </nabs-page-heading>
    @if (access.accessError(); as error) {
      <nabs-feedback [message]="t()(error)" />
      @if (error === 'recordScopeSelect' && access.linkedScopeLabel(); as it) {
        <p>{{ it }}</p>
      }
    } @else if (created(); as classes) {
      <section hlmCard aria-labelledby="class-templates-done">
        <div hlmCardHeader>
          <h2 hlmCardTitle id="class-templates-done">
            {{ t()('classTemplatesDone') }}
          </h2>
        </div>
        <div hlmCardContent class="grid justify-items-start gap-4">
          <nabs-feedback
            tone="success"
            [message]="t()('classTemplatesCreated')"
          />
          <ul class="m-0 grid list-none gap-2 p-0">
            @for (item of classes; track item.id) {
              <li>
                <a
                  [routerLink]="[classesRoute, item.id, 'revisions', 1]"
                  [queryParams]="scopeQuery()"
                  ><bdi>{{ item.name }}</bdi></a
                >
              </li>
            }
          </ul>
          <button hlmBtn type="button" variant="outline" (click)="again()">
            <nabs-action-icon action="copy" />
            {{ t()('classTemplatesMore') }}
          </button>
        </div>
      </section>
    } @else {
      <nabs-feedback
        [tone]="notice() ? 'error' : 'neutral'"
        [message]="notice() ? t()(notice()!) : busy() ? t()('busy') : ''"
      />
      <hlm-stepper
        [label]="t()('classTemplatesSteps')"
        [step]="step()"
        (selectedIndexChange)="go($event)"
      >
        <hlm-step
          [label]="t()('classTemplatesPick')"
          [icon]="icons.pick"
          [completed]="!!drafts().length"
        >
          @if (picked().length >= most) {
            <nabs-feedback [message]="t()('classTemplatesMost')" />
          }
          <div class="gap-(--section-gap) lg:columns-2">
            @for (group of groups(); track group.field) {
              <section
                hlmCard
                class="mb-(--section-gap) break-inside-avoid"
                [attr.aria-labelledby]="'class-templates-' + $index"
              >
                <div hlmCardHeader>
                  <h2 hlmCardTitle [id]="'class-templates-' + $index">
                    {{ group.field }}
                  </h2>
                </div>
                <ul hlmCardContent class="m-0 grid list-none gap-3">
                  @for (item of group.templates; track item.key) {
                    @let on = picked().includes(item.key);
                    <li class="flex items-start gap-3">
                      <hlm-checkbox
                        class="mt-0.5"
                        [inputId]="'template-' + item.key"
                        [checked]="on"
                        [disabled]="busy() || (!on && picked().length >= most)"
                        (checkedChange)="pick(item.key, $event)"
                      />
                      <label
                        hlmLabel
                        class="grid min-w-0 cursor-pointer gap-0.5"
                        [for]="'template-' + item.key"
                      >
                        <span>{{ item.name }}</span>
                        <span
                          class="text-sm font-normal text-muted-foreground"
                          >{{ summary(item) }}</span
                        >
                      </label>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>
          <p class="m-0 text-sm text-muted-foreground">
            {{ t()('classTemplatesMissing') }}
            <a [href]="contribute" target="_blank" rel="noopener">{{
              t()('classTemplatesContribute')
            }}</a>
          </p>
        </hlm-step>
        <hlm-step
          [label]="t()('classTemplatesAdapt')"
          [icon]="icons.check"
          [completed]="false"
        >
          <p class="m-0 max-w-prose">{{ t()('classTemplatesKeep') }}</p>
          @if (incomplete()) {
            <nabs-feedback
              tone="error"
              [message]="t()('classTemplatesEmpty')"
            />
          }
          @for (draft of drafts(); track draft.name; let place = $index) {
            <section hlmCard [attr.aria-labelledby]="'class-draft-' + place">
              <div hlmCardHeader>
                <h2 hlmCardTitle [id]="'class-draft-' + place">
                  <bdi>{{ draft.name }}</bdi>
                </h2>
              </div>
              <div hlmCardContent>
                @if (draft.exists) {
                  <p class="m-0">{{ t()('classTemplatesExists') }}</p>
                } @else {
                  <ul class="m-0 grid list-none divide-y p-0">
                    @for (
                      attribute of draft.attributes;
                      track attribute.name;
                      let row = $index
                    ) {
                      @let id = 'draft-' + place + '-' + row;
                      <li
                        class="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5"
                      >
                        <hlm-checkbox
                          [inputId]="id"
                          [checked]="attribute.taken"
                          [disabled]="busy()"
                          (checkedChange)="
                            change(place, row, { taken: $event })
                          "
                        />
                        <label
                          hlmLabel
                          class="grid min-w-40 flex-1 cursor-pointer gap-0.5"
                          [class.text-muted-foreground]="!attribute.taken"
                          [for]="id"
                        >
                          <bdi>{{ attribute.name }}</bdi>
                          <span
                            class="text-sm font-normal wrap-anywhere text-muted-foreground"
                            >{{ format(attribute) }}</span
                          >
                        </label>
                        @if (attribute.status !== 'new') {
                          <nabs-status-label>{{
                            t()('classTemplatesOwn')
                          }}</nabs-status-label>
                        }
                        @if (attribute.taken) {
                          <span class="flex items-center gap-2">
                            <hlm-checkbox
                              [inputId]="id + '-required'"
                              [checked]="attribute.required"
                              [disabled]="busy()"
                              [aria-label]="
                                attribute.name +
                                ': ' +
                                t()('classificationRequired')
                              "
                              (checkedChange)="
                                change(place, row, { required: $event })
                              "
                            />
                            <label
                              hlmLabel
                              class="font-normal"
                              [for]="id + '-required'"
                              >{{ t()('classificationRequired') }}</label
                            >
                          </span>
                        }
                      </li>
                    }
                  </ul>
                }
              </div>
            </section>
          }
        </hlm-step>
      </hlm-stepper>
      @if (groups().length) {
        <!-- The list is long: nobody has to scroll back up. -->
        <div><ng-container [ngTemplateOutlet]="next" /></div>
      }
    }
    <ng-template #next>
      @if (step() === 0) {
        <button
          hlmBtn
          type="button"
          [disabled]="busy() || !picked().length"
          (click)="check()"
        >
          <nabs-action-icon action="next" />
          {{ counted('classTemplatesNext', picked().length) }}
        </button>
      } @else {
        <button
          hlmBtn
          type="button"
          [disabled]="busy() || !wanted().length || incomplete()"
          (click)="create()"
        >
          <nabs-action-icon action="create" />
          {{ counted('classTemplatesCreate', wanted().length) }}
        </button>
      }
    </ng-template>
  `,
})
export class ClassTemplates {
  private readonly api = inject(ArticleApi);
  private readonly preferences = inject(Preferences);
  protected readonly t = this.preferences.t;
  protected readonly access = classificationAuthoringAccess(
    'classificationSignIn',
  );
  protected readonly scopeQuery = computed(() =>
    recordScopeQuery(this.api.grant()),
  );
  protected readonly most = most;
  protected readonly icons = {
    pick: LucideListChecks,
    check: LucideClipboardCheck,
  };
  protected readonly classesRoute = classificationRoute;
  protected readonly contribute =
    'https://github.com/notbs-org/core/tree/main/services/master-data/templates';
  private readonly templates = signal<ClassTemplate[]>([]);
  protected readonly picked = signal<string[]>([]);
  protected readonly drafts = signal<Draft[]>([]);
  protected readonly step = signal(0);
  protected readonly busy = signal(false);
  protected readonly notice = signal<Message | null>(null);
  protected readonly created = signal<PlannedClass[] | null>(null);
  private controller = new AbortController();

  protected readonly groups = computed(() => {
    const fields = [...new Set(this.templates().map(({ field }) => field))];
    return fields.map((field) => ({
      field,
      templates: this.templates().filter((item) => item.field === field),
    }));
  });
  protected readonly wanted = computed<WantedClass[]>(() =>
    this.drafts()
      .filter(({ exists }) => !exists)
      .map(({ name, attributes }) => ({
        name,
        attributes: attributes
          .filter(({ taken }) => taken)
          .map(({ name, constraint, required }) => ({
            name,
            constraint,
            required,
          })),
      })),
  );
  protected readonly incomplete = computed(() =>
    this.wanted().some(({ attributes }) => !attributes.length),
  );

  constructor() {
    // Another company or language starts over.
    effect((onCleanup) => {
      this.api.scopedContext();
      this.preferences.locale();
      const ready = !this.access.accessError();
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      untracked(() => {
        this.controller = controller;
        this.templates.set([]);
        this.again();
        if (ready) void this.load(controller.signal);
      });
    });
  }

  private async load(signal: AbortSignal) {
    this.busy.set(true);
    const templates = await readClassTemplates(
      this.api.requestHeaders(),
      signal,
    );
    if (signal.aborted) return;
    this.busy.set(false);
    this.templates.set(templates ?? []);
    if (!templates) this.notice.set('classTemplatesUnavailable');
  }

  protected again() {
    this.picked.set([]);
    this.drafts.set([]);
    this.created.set(null);
    this.notice.set(null);
    this.busy.set(false);
    this.step.set(0);
  }

  protected counted(
    message: 'classTemplatesNext' | 'classTemplatesCreate',
    count: number,
  ) {
    return count === 1
      ? this.t()(`${message}One`)
      : this.t()(message).replace('{count}', String(count));
  }

  protected summary({ attributes }: ClassTemplate) {
    return attributes.map(({ name }) => name).join(', ');
  }

  protected format(attribute: Draft['attributes'][number]) {
    const constraint = templateConstraint(attribute);
    if (!constraint) return '';
    if (constraint.type === 'decimal')
      return unitName(this.preferences.locale(), constraint.unit);
    if (constraint.type === 'enum') return constraint.choices.join(', ');
    if (constraint.type === 'multi_select')
      return constraint.allowed_ids.join(', ');
    const name = typeNames[constraint.type];
    return name ? this.t()(name) : '';
  }

  protected pick(key: string, on: boolean) {
    this.picked.update((keys) => [
      ...keys.filter((other) => other !== key),
      ...(on ? [key] : []),
    ]);
    // What was checked before no longer holds.
    this.drafts.set([]);
  }

  protected go(step: number) {
    if (!this.busy()) this.step.set(step);
  }

  protected change(
    place: number,
    row: number,
    change: Partial<{ taken: boolean; required: boolean }>,
  ) {
    this.drafts.update((drafts) =>
      drafts.map((draft, index) =>
        index === place
          ? {
              ...draft,
              attributes: draft.attributes.map((attribute, index) =>
                index === row ? { ...attribute, ...change } : attribute,
              ),
            }
          : draft,
      ),
    );
  }

  protected async check() {
    const chosen = this.templates().filter(({ key }) =>
      this.picked().includes(key),
    );
    const classes = await this.send(
      chosen.map(({ name, attributes }) => ({ name, attributes })),
      false,
    );
    if (!classes) return;
    this.drafts.set(
      classes.map(({ name, status, attributes }) => ({
        name,
        exists: status !== 'new',
        attributes: attributes.map((attribute) => ({
          ...attribute,
          taken: true,
        })),
      })),
    );
    this.step.set(1);
  }

  protected async create() {
    const classes = await this.send(this.wanted(), true);
    if (classes) this.created.set(classes);
  }

  private async send(classes: WantedClass[], create: boolean) {
    if (this.busy()) return null;
    const { signal } = this.controller;
    this.busy.set(true);
    this.notice.set(null);
    const answer = await sendClasses(
      this.api.requestHeaders(),
      signal,
      classes,
      create,
    );
    if (signal.aborted) return null;
    this.busy.set(false);
    if (answer.kind === 'ready') return answer.classes;
    this.notice.set(
      answer.kind === 'denied'
        ? 'attributeDefineRequired'
        : answer.kind === 'conflict'
          ? 'classTemplatesConflict'
          : create
            ? 'classTemplatesFailed'
            : 'classTemplatesUnavailable',
    );
    if (answer.kind === 'conflict') {
      this.drafts.set([]);
      this.step.set(0);
    }
    return null;
  }
}
