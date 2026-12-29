import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArticleApi } from './article-api';
import {
  deliveredUnitsRoute,
  readDeliveredUnit,
  type DeliveredUnit,
} from './delivered-unit-api';
import { RecordIcon } from './record-icon';
import { recordScopeQuery } from './record-links';

/** A delivered product by its ID, for a record that is about it. Shows
 * nothing when it may not be read. */
@Component({
  selector: 'nabs-delivered-unit-link',
  imports: [RecordIcon, RouterLink],
  template: `
    @if (unit(); as found) {
      <a [routerLink]="[route, found.serial]" [queryParams]="query(found.id)"
        ><nabs-record-icon
          class="me-1.5 align-[-0.15em]"
          kind="delivered-unit"
        />{{ found.sku }} · {{ found.serial }}</a
      >
    } @else {
      –
    }
  `,
})
export class DeliveredUnitLink {
  readonly unitId = input.required<string>();
  private readonly api = inject(ArticleApi);
  protected readonly route = deliveredUnitsRoute;
  protected readonly unit = signal<DeliveredUnit | null>(null);

  constructor() {
    effect((cleanup) => {
      const id = this.unitId();
      this.api.scopedContext();
      this.unit.set(null);
      if (!this.api.credentialStillCurrent()) return;
      const controller = new AbortController();
      cleanup(() => controller.abort());
      const { signal } = controller;
      void readDeliveredUnit(id, {
        headers: this.api.requestHeaders(),
        signal,
      }).then((read) => {
        if (read.kind === 'ok' && !signal.aborted) this.unit.set(read.value);
      });
    });
  }

  protected query(unit: string) {
    return { ...recordScopeQuery(this.api.grant()), unit };
  }
}
