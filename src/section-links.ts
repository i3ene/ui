import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { LucideTriangleAlert } from '@lucide/angular';
import { Preferences } from './preferences';
import { revealSection, taskStateText, type WorkTask } from './task-navigator';

/**
 * Links to the sections of one page that a person visits in any order. A
 * section where something is missing carries a mark. Work that has an order
 * belongs in nabs-task-navigator.
 */
@Component({
  selector: 'nabs-section-links',
  imports: [HlmButtonImports, LucideTriangleAlert, RouterLink],
  template: `
    <nav
      class="flex flex-wrap gap-1 max-[761px]:-mx-1 max-[761px]:flex-nowrap max-[761px]:overflow-x-auto max-[761px]:p-1"
      [attr.aria-label]="label()"
    >
      @for (section of marked(); track section.id) {
        <a
          hlmBtn
          variant="outline"
          size="sm"
          class="max-[761px]:min-h-11 max-[761px]:flex-none"
          [routerLink]="[]"
          queryParamsHandling="preserve"
          [fragment]="section.fragment"
          (click)="reveal(section.fragment)"
        >
          {{ section.label }}
          @if (section.mark; as mark) {
            <svg
              lucideTriangleAlert
              class="text-warning"
              aria-hidden="true"
            ></svg>
            <span class="sr-only">{{ mark }}</span>
          }
        </a>
      }
    </nav>
  `,
})
export class SectionLinks {
  readonly label = input.required<string>();
  readonly sections = input.required<readonly WorkTask[]>();
  private readonly t = inject(Preferences).t;
  protected readonly marked = computed(() =>
    this.sections().map((section) => ({
      ...section,
      mark:
        section.state === 'at_risk' ? this.t()(taskStateText.at_risk) : null,
    })),
  );

  protected reveal(fragment: string | undefined) {
    if (fragment) setTimeout(() => revealSection(fragment));
  }
}
