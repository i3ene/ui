import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmLabel } from '@spartan-ng/helm/label';
import { ArticleApi } from './article-api';
import {
  deliveredUnitRead,
  listDeliveredUnits,
  type UnitsContaining,
} from './delivered-unit-api';
import { Preferences } from './preferences';

/** The products delivered to a customer, to choose those a contract covers.
 * Shows nothing for a customer without any. */
@Component({
  selector: 'nabs-contract-units',
  imports: [HlmCheckbox, HlmLabel],
  template: `
    @if (found()?.units?.length) {
      <fieldset class="m-0 grid min-w-0 gap-2 border-0 p-0">
        <legend class="mb-2 p-0 text-sm font-medium">
          {{ t()('contractUnits') }}
        </legend>
        <div class="grid max-h-60 gap-2 overflow-y-auto p-0.5">
          @for (unit of found()?.units; track unit.id) {
            <label hlmLabel class="flex items-center gap-2 leading-normal">
              <hlm-checkbox
                [checked]="chosen().includes(unit.id)"
                (checkedChange)="choose(unit.id, $event)"
              />
              <span class="min-w-0 [overflow-wrap:anywhere]"
                >{{ unit.sku }} · {{ unit.serial }}</span
              >
            </label>
          }
        </div>
        <small class="text-sm text-muted-foreground">{{
          more() ? moreText() : t()('contractUnitsHelp')
        }}</small>
      </fieldset>
    }
  `,
})
export class ContractUnits {
  readonly customerId = input<string | undefined>();
  readonly chosen = model.required<readonly string[]>();
  private readonly api = inject(ArticleApi);
  protected readonly t = inject(Preferences).t;
  protected readonly found = signal<UnitsContaining | null>(null);
  protected readonly more = computed(() => {
    const found = this.found();
    return found ? found.total - found.units.length : 0;
  });

  constructor() {
    effect((cleanup) => {
      const customerId = this.customerId();
      const grant = this.api.grant();
      this.found.set(null);
      if (
        !customerId ||
        !grant?.permissions.includes(deliveredUnitRead) ||
        !this.api.credentialStillCurrent()
      )
        return;
      const controller = new AbortController();
      cleanup(() => controller.abort());
      void listDeliveredUnits(
        { customerId },
        { headers: this.api.requestHeaders(), signal: controller.signal },
      ).then((read) => {
        if (read.kind === 'ok' && !controller.signal.aborted)
          this.found.set(read.value);
      });
    });
  }

  protected choose(id: string, on: boolean) {
    const others = this.chosen().filter((other) => other !== id);
    this.chosen.set(on ? [...others, id] : others);
  }

  protected moreText() {
    return this.t()('contractUnitsMore').replace(
      '{count}',
      String(this.more()),
    );
  }
}
