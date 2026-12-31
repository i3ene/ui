import { toast } from '@spartan-ng/brain/sonner';
import { DateField } from './date-field';
import { DocumentsContext } from './documents-context';
import { documentGrants } from './documents-api';
import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { focusField } from './entry-problem';
import { RequiredFields } from './required-fields';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime } from 'rxjs';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmDialog, HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { ActionIcon } from './action-icon';
import { ArticleApi } from './article-api';
import { ArticleNumberField } from './article-number-field';
import { readVersions } from './article-versions-api';
import {
  recordServiceEntry,
  serviceKinds,
  type EntryKind,
  type ServiceKind,
  type UnitPart,
} from './delivered-unit-api';
import type { Message } from './messages';
import { Preferences } from './preferences';
import { findArticleBySku } from './supplier-catalog-api';
import type { ServiceCase } from './service-case-api';
import { Feedback } from './ui';
import { shownDecimal, typedDecimal } from './typed-number';
import { UnitPipe } from './unit-pipe';
import { fileAt, WaitingFiles } from './waiting-files';

/** How a part reads in the form: `NM-DRIVE · Drive module v1.0 · S/N D-17`. */
export type PartText = (part: UnitPart) => string;

const scale = 1_000_000n;
const scaled = (value: string) => {
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole) * scale + BigInt((fraction + '000000').slice(0, 6));
};
const unscaled = (value: bigint) => {
  const fraction = (value % scale)
    .toString()
    .padStart(6, '0')
    .replace(/0+$/, '');
  return `${value / scale}${fraction ? `.${fraction}` : ''}`;
};
const typedQuantity = (text: string, german: boolean) => {
  const value = typedDecimal(text, german, 6);
  return value && value.length <= 19 && scaled(value) > 0n ? value : null;
};
const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const tomorrowUtc = () =>
  new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

/** The installed parts after replacing one of them: a part inside a numbered
 * sub-unit is changed by removing the sub-unit and installing it again with
 * the new inner part (the owner keeps nesting to one level). */
export function replacement(
  parts: readonly UnitPart[],
  key: string,
  quantity: string,
  installed: UnitPart,
): { removed: UnitPart[]; installed: UnitPart[] } | null {
  const [outer, inner] = key.split('.').map(Number);
  const top = parts[outer];
  if (!top) return null;
  const take = (part: UnitPart) => {
    const left = scaled(part.quantity.value) - scaled(quantity);
    return left < 0n ? null : unscaled(left);
  };
  if (inner === undefined) {
    if (take(top) === null) return null;
    return {
      removed: [
        {
          ...top,
          quantity: { ...top.quantity, value: quantity },
          components: [],
        },
      ],
      installed: [installed],
    };
  }
  const part = top.components[inner];
  const left = part ? take(part) : null;
  if (!part || left === null) return null;
  const alike = (item: UnitPart) =>
    JSON.stringify(item.details) === JSON.stringify(installed.details);
  const components = top.components.flatMap((item, index) =>
    index !== inner
      ? [item]
      : left === '0'
        ? []
        : [{ ...item, quantity: { ...item.quantity, value: left } }],
  );
  const same = components.findIndex(
    (item) =>
      !item.serial &&
      !item.unitId &&
      !installed.serial &&
      alike(item) &&
      item.articleId === installed.articleId &&
      item.versionId === installed.versionId &&
      item.quantity.unit === installed.quantity.unit,
  );
  if (same >= 0)
    components[same] = {
      ...components[same],
      quantity: {
        ...components[same].quantity,
        value: unscaled(
          scaled(components[same].quantity.value) +
            scaled(installed.quantity.value),
        ),
      },
    };
  // It stands where the old one was.
  else components.splice(inner, 0, installed);
  return {
    removed: [{ ...top, components: [] }],
    installed: [{ ...top, components }],
  };
}

/** The part that came out was never written down. */
const unrecorded = 'unrecorded';

interface Choice {
  key: string;
  part: UnitPart;
  inner: boolean;
}

// "Record service" on a delivered unit: kind, day and text of the work and,
// for a replaced part, which installed part came out and what went in. The
// owner checks the revision; a stale form is reloaded, never overwritten.
@Component({
  selector: 'nabs-delivered-unit-service',
  imports: [
    UnitPipe,
    WaitingFiles,
    DateField,
    RequiredFields,
    ActionIcon,
    ArticleNumberField,
    Feedback,
    HlmButton,
    HlmCheckbox,
    HlmDialogImports,
    HlmInput,
    HlmLabel,
    HlmNativeSelectImports,
    HlmTextarea,
    ReactiveFormsModule,
  ],
  template: `
    <hlm-dialog (closed)="reset()">
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        class="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl"
        [closeLabel]="t()('shellClose')"
      >
        <hlm-dialog-header>
          <h2 hlmDialogTitle>{{ t()('unitServiceRecord') }}</h2>
          <p hlmDialogDescription>{{ heading() }}</p>
        </hlm-dialog-header>
        <form
          id="unit-service-form"
          class="grid gap-3"
          (submit)="$event.preventDefault(); submit()"
        >
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="grid gap-1.5">
              <label hlmLabel for="unit-service-kind">{{
                t()('unitServiceKind')
              }}</label>
              <hlm-native-select
                selectId="unit-service-kind"
                class="min-w-0 max-w-full"
                [formControl]="kind"
              >
                @for (item of kinds(); track item) {
                  <option hlmNativeSelectOption [value]="item">
                    {{ t()(kindLabel(item)) }}
                  </option>
                }
              </hlm-native-select>
            </div>
            <div class="grid gap-1.5">
              <label hlmLabel for="unit-service-day">{{
                t()('unitServiceDay')
              }}</label>
              <nabs-date-field
                inputId="unit-service-day"
                [max]="latestDay()"
                required
                [formControl]="day"
              />
            </div>
          </div>
          <div class="grid gap-1.5">
            <label hlmLabel for="unit-service-text">{{
              t()('unitServiceText')
            }}</label>
            <textarea
              hlmTextarea
              id="unit-service-text"
              class="min-h-16"
              maxlength="500"
              required
              [formControl]="reason"
            ></textarea>
          </div>
          @if (kindValue() === 'part_replaced') {
            <fieldset
              class="m-0 grid gap-3 rounded-lg border border-border p-3"
              [hidden]="!choices().length"
            >
              <legend class="px-1 text-sm font-medium">
                {{ t()('unitServiceRemovedPart') }}
              </legend>
              <div class="grid gap-1.5">
                <label hlmLabel for="unit-service-remove">{{
                  t()('unitServicePart')
                }}</label>
                <hlm-native-select
                  selectId="unit-service-remove"
                  class="min-w-0 max-w-full"
                  required
                  [formControl]="remove"
                  (change)="chooseRemoved()"
                >
                  <option hlmNativeSelectOption value="">
                    {{ t()('unitServiceChoosePart') }}
                  </option>
                  @for (choice of choices(); track choice.key) {
                    <option hlmNativeSelectOption [value]="choice.key">
                      {{ choice.inner ? ' ↳ ' : '' }}{{ label(choice.part) }}
                    </option>
                  }
                  <option hlmNativeSelectOption [value]="unrecorded">
                    {{ t()('unitServicePartUnrecorded') }}
                  </option>
                </hlm-native-select>
              </div>
              @if (removedPart(); as part) {
                @if (!numbered(part)) {
                  <div class="grid gap-1.5 sm:max-w-48">
                    <label hlmLabel for="unit-service-remove-quantity"
                      >{{ t()('unitServiceRemoveQuantity') }} ({{
                        part.quantity.unit | nabsUnit
                      }})</label
                    >
                    <input
                      hlmInput
                      id="unit-service-remove-quantity"
                      inputmode="decimal"
                      autocomplete="off"
                      [formControl]="removeQuantity"
                    />
                  </div>
                }
              }
            </fieldset>
            <fieldset
              class="m-0 grid gap-3 rounded-lg border border-border p-3"
            >
              <legend class="px-1 text-sm font-medium">
                {{ t()('unitServiceInstalledPart') }}
              </legend>
              <div class="grid gap-1.5">
                <label hlmLabel for="unit-service-sku">{{
                  t()('unitServiceSku')
                }}</label>
                <nabs-article-number-field
                  inputId="unit-service-sku"
                  [control]="sku"
                />
                @if (article(); as found) {
                  <p class="m-0 text-sm text-muted-foreground">
                    {{ found.name }}
                  </p>
                } @else if (unreadable(); as message) {
                  <p class="m-0 text-sm text-muted-foreground">
                    {{ t()(message) }}
                  </p>
                }
              </div>
              <div class="grid gap-3 sm:grid-cols-3">
                @if (article()) {
                  <div class="grid content-start gap-1.5">
                    <label hlmLabel for="unit-service-version">{{
                      t()('unitVersionLabel')
                    }}</label>
                    <hlm-native-select
                      selectId="unit-service-version"
                      class="min-w-0 max-w-full"
                      [formControl]="version"
                    >
                      @for (item of versions(); track item.id) {
                        <option hlmNativeSelectOption [value]="item.id">
                          {{ item.label }}
                        </option>
                      }
                    </hlm-native-select>
                  </div>
                }
                <div class="grid gap-1.5">
                  <label hlmLabel for="unit-service-serial">{{
                    t()('unitServiceSerial')
                  }}</label>
                  <input
                    hlmInput
                    id="unit-service-serial"
                    autocomplete="off"
                    maxlength="64"
                    [formControl]="serial"
                  />
                </div>
                @if (!serialValue().trim()) {
                  <div class="grid gap-1.5">
                    <label hlmLabel for="unit-service-quantity"
                      >{{ t()('unitQuantity') }} ({{
                        installUnit() | nabsUnit
                      }})</label
                    >
                    <input
                      hlmInput
                      id="unit-service-quantity"
                      inputmode="decimal"
                      autocomplete="off"
                      [formControl]="installQuantity"
                    />
                  </div>
                }
              </div>
            </fieldset>
          }
          @if (commissioning()) {
            <div class="grid gap-1">
              <label hlmLabel>
                <hlm-checkbox
                  inputId="unit-service-accepted"
                  aria-describedby="unit-service-accepted-help"
                  [formControl]="accepted"
                />
                {{ t()('unitServiceAccepted') }}
              </label>
              <small
                id="unit-service-accepted-help"
                class="text-muted-foreground"
                >{{
                  t()(
                    acceptedValue()
                      ? 'unitServiceAcceptedHelp'
                      : 'unitServiceNotAcceptedHelp'
                  )
                }}</small
              >
            </div>
          }
          @if (canFile()) {
            <nabs-waiting-files
              fieldId="unit-service-files"
              hint="unitServiceFilesHint"
              action="unitServiceFilesAdd"
              waits="unitServiceFilesWait"
              [disabled]="busy()"
              [(files)]="files"
            />
          }
          <nabs-feedback
            [message]="notice() ? t()(notice()!) : ''"
            [tone]="noticeTone()"
          />
        </form>
        <hlm-dialog-footer>
          <button
            hlmBtn
            type="button"
            variant="outline"
            [disabled]="busy()"
            (click)="ctx.close()"
          >
            <nabs-action-icon action="cancel" />
            {{ t()('cancel') }}
          </button>
          <button
            hlmBtn
            type="submit"
            form="unit-service-form"
            [disabled]="busy()"
          >
            <nabs-action-icon action="save" />
            {{ t()(acceptedValue() ? 'unitServiceAccept' : 'unitServiceSave') }}
          </button>
        </hlm-dialog-footer>
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
export class DeliveredUnitService {
  private readonly api = inject(ArticleApi);
  protected readonly t = inject(Preferences).t;
  private readonly german = inject(Preferences).german;
  readonly unitId = input.required<string>();
  readonly serialNumber = input.required<string>();
  readonly revision = input.required<number>();
  readonly parts = input.required<readonly UnitPart[]>();
  readonly text = input.required<PartText>();
  /** The article number of a known article, to start a replacement from. */
  readonly skuOf = input.required<(articleId: string) => string | null>();
  /** The service case this work closes. */
  protected readonly serviceCase = signal<ServiceCase | null>(null);
  /** The entry was recorded, or the unit changed meanwhile: read it again. */
  readonly changed = output<'recorded' | 'stale'>();
  private readonly dialog = viewChild.required(HlmDialog);

  protected readonly commissioning = computed(
    () => this.serviceCase()?.kind === 'commissioning',
  );
  protected readonly accepted = new FormControl(false, { nonNullable: true });
  protected readonly acceptedValue = toSignal(this.accepted.valueChanges, {
    initialValue: false,
  });
  /** Commissioning work belongs to its case. */
  protected readonly kinds = computed(() =>
    serviceKinds.filter(
      (kind) => kind !== 'commissioning' || this.commissioning(),
    ),
  );
  protected readonly kind = new FormControl<ServiceKind>('maintenance', {
    nonNullable: true,
  });
  protected readonly day = new FormControl('', { nonNullable: true });
  protected readonly reason = new FormControl('', { nonNullable: true });
  protected readonly remove = new FormControl('', { nonNullable: true });
  protected readonly removeQuantity = new FormControl('1', {
    nonNullable: true,
  });
  protected readonly sku = new FormControl('', { nonNullable: true });
  protected readonly version = new FormControl('', { nonNullable: true });
  protected readonly serial = new FormControl('', { nonNullable: true });
  protected readonly installQuantity = new FormControl('1', {
    nonNullable: true,
  });
  protected readonly kindValue = toSignal(this.kind.valueChanges, {
    initialValue: this.kind.value,
  });
  private readonly removeValue = toSignal(this.remove.valueChanges, {
    initialValue: '',
  });
  protected readonly serialValue = toSignal(this.serial.valueChanges, {
    initialValue: '',
  });
  /** Photos and files of the work, filed with the product once it is recorded. */
  protected readonly files = signal<readonly File[]>([]);
  private readonly documents = inject(DocumentsContext);
  protected readonly canFile = computed(
    () =>
      this.documents.can(documentGrants.upload, documentGrants.link) &&
      this.documents.canAttach('delivered-unit'),
  );
  protected readonly busy = signal(false);
  protected readonly notice = signal<Message | null>(null);
  protected readonly noticeTone = signal<'neutral' | 'error'>('neutral');
  /** Why the article behind the number could not be read. */
  protected readonly unreadable = signal<Message | null>(null);
  protected readonly article = signal<{
    id: string;
    name: string;
    unit: string;
  } | null>(null);
  protected readonly versions = signal<{ id: string; label: string }[]>([]);
  protected readonly latestDay = signal(tomorrowUtc());
  private commandId = crypto.randomUUID();

  constructor() {
    // The acceptance was meant for the work chosen at that moment.
    this.kind.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.accepted.setValue(false));
    this.sku.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.article.set(null));
    this.sku.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe((sku) => void this.readArticle(sku));
  }

  protected readonly heading = computed(() => {
    const item = this.serviceCase();
    const serial = this.t()('unitSerial').replace(
      '{serial}',
      this.serialNumber(),
    );
    return item ? `${item.number} · ${item.problem}` : serial;
  });
  protected readonly choices = computed<Choice[]>(() =>
    this.parts().flatMap((part, outer) => [
      { key: `${outer}`, part, inner: false },
      ...part.components.map((component, inner) => ({
        key: `${outer}.${inner}`,
        part: component,
        inner: true,
      })),
    ]),
  );
  protected readonly unrecorded = unrecorded;
  protected readonly removedPart = computed(
    () =>
      this.choices().find((choice) => choice.key === this.removeValue())
        ?.part ?? null,
  );
  protected readonly installUnit = computed(
    () => this.article()?.unit ?? this.removedPart()?.quantity.unit ?? 'EA',
  );

  protected kindLabel(kind: ServiceKind): Message {
    return unitKindLabel(kind);
  }

  /** A sub-unit's own line; its parts follow as their own options. */
  protected label(part: UnitPart) {
    return this.text()({ ...part, components: [] });
  }

  protected numbered(part: UnitPart) {
    return !!part.serial || !!part.unitId;
  }

  /** Opens the form; with a case, saving the work closes the case. */
  open(serviceCase: ServiceCase | null = null) {
    this.serviceCase.set(serviceCase);
    if (serviceCase)
      this.kind.setValue(
        serviceCase.kind === 'commissioning' ? 'commissioning' : 'repair',
      );
    this.latestDay.set(tomorrowUtc());
    if (!this.day.value) this.day.setValue(isoDay(new Date()));
    this.dialog().open();
  }

  protected reset() {
    this.kind.setValue('maintenance');
    this.day.setValue('');
    this.reason.setValue('');
    this.files.set([]);
    this.accepted.setValue(false);
    this.remove.setValue('');
    this.clearInstalled();
    this.notice.set(null);
    this.commandId = crypto.randomUUID();
  }

  private clearInstalled() {
    this.sku.setValue('');
    this.serial.setValue('');
    this.installQuantity.setValue('1');
    this.removeQuantity.setValue('1');
  }

  // Most replacements put in the same article; start from it.
  protected chooseRemoved() {
    const part = this.removedPart();
    this.clearInstalled();
    if (!part) return;
    this.removeQuantity.setValue(
      shownDecimal(part.quantity.value, this.german()),
    );
    this.installQuantity.setValue(
      this.numbered(part) ? '1' : part.quantity.value,
    );
    this.sku.setValue(this.skuOf()(part.articleId) ?? '');
  }

  /** The article behind the typed number and its released versions. */
  private async readArticle(sku: string) {
    this.unreadable.set(null);
    if (!sku) return;
    const signal = AbortSignal.timeout(10_000);
    const headers = this.api.requestHeaders();
    const found = await findArticleBySku(sku, headers, signal);
    if (this.sku.value !== sku) return;
    // The field itself says that no article fits.
    if (found.kind === 'missing' || found.kind === 'invalid') return;
    const read =
      found.kind === 'found'
        ? await readVersions(found.article.id, headers, signal)
        : found;
    if (this.sku.value !== sku) return;
    if (found.kind !== 'found' || read.kind !== 'ok') {
      this.unreadable.set(
        read.kind === 'denied'
          ? 'unitServiceSkuDenied'
          : 'unitServiceSkuUnavailable',
      );
      return;
    }
    const released = read.value.items.flatMap((item) =>
      item.state === 'released' && item.label
        ? [{ id: item.id, label: item.label }]
        : [],
    );
    this.versions.set(released);
    this.version.setValue(read.value.currentId ?? released[0]?.id ?? '');
    this.article.set({ ...found.article, unit: read.value.unit });
  }

  private fail(message: Message, field?: string) {
    this.noticeTone.set('error');
    this.notice.set(message);
    if (field) focusField(`unit-service-${field}`);
  }

  protected async submit() {
    if (this.busy()) return;
    this.notice.set(null);
    const reason = this.reason.value.trim();
    const day = this.day.value;
    if (day > tomorrowUtc()) return this.fail('unitServiceNeedDay', 'day');
    if (!reason || !day || this.day.invalid) return;
    let removed: UnitPart[] = [];
    let installed: UnitPart[] = [];
    if (this.kind.value === 'part_replaced') {
      const part = this.removedPart();
      if (!part && this.choices().length && this.remove.value !== unrecorded)
        return this.fail('unitServiceNeedPart', 'remove');
      const take =
        !part || this.numbered(part)
          ? part?.quantity.value
          : typedQuantity(this.removeQuantity.value, this.german());
      if (part && (!take || scaled(take) > scaled(part.quantity.value)))
        return this.fail('unitServiceNeedRemoveQuantity', 'remove-quantity');
      const article = this.article();
      if (!article || !this.version.value)
        return this.fail(
          'unitServiceNeedInstalled',
          article ? 'version' : 'sku',
        );
      const serial = this.serial.value.trim();
      const quantity = serial
        ? '1'
        : typedQuantity(this.installQuantity.value, this.german());
      if (!quantity) return this.fail('unitServiceNeedQuantity', 'quantity');
      const fresh: UnitPart = {
        articleId: article.id,
        versionId: this.version.value,
        quantity: { value: quantity, unit: serial ? 'EA' : article.unit },
        unitId: null,
        serial: serial || null,
        lot: null,
        components: [],
        details: [],
      };
      const change = take
        ? replacement(this.parts(), this.remove.value, take, fresh)
        : { removed: [], installed: [fresh] };
      if (!change)
        return this.fail('unitServiceNeedRemoveQuantity', 'remove-quantity');
      ({ removed, installed } = change);
    }
    const open = this.commissioning() && !this.accepted.value;
    this.busy.set(true);
    const result = await recordServiceEntry(
      this.unitId(),
      {
        commandId: this.commandId,
        expectedRevision: this.revision(),
        reason,
        kind: this.kind.value,
        performedOn: day,
        // Work before the acceptance leaves the commissioning open.
        caseId: open ? undefined : this.serviceCase()?.id,
        accepted: this.commissioning() && !open,
        removed,
        installed,
      },
      {
        headers: this.api.requestHeaders(),
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (result.kind === 'ok') {
      const missing = await this.fileWork(reason);
      for (const name of missing)
        toast.error(this.t()('unitServiceFileFailed').replace('{name}', name));
      this.busy.set(false);
      this.changed.emit('recorded');
      this.dialog().close();
      return;
    }
    this.busy.set(false);
    if (result.kind === 'unknown') return this.fail('unitServiceUnknown');
    // Anything else did not record: the next attempt is a new command.
    this.commandId = crypto.randomUUID();
    if (result.kind === 'conflict') {
      this.remove.setValue('');
      this.clearInstalled();
      this.changed.emit('stale');
      return this.fail('unitServiceStale');
    }
    this.fail(
      result.kind === 'denied'
        ? 'unitServiceDenied'
        : result.kind === 'missing'
          ? 'unitNotFound'
          : 'unitServiceInvalid',
    );
  }

  /** The files are named after the work, so its history shows what they are of. */
  private fileWork(reason: string) {
    const line = reason.replace(/\s+/g, ' ');
    const work = line.length > 100 ? `${line.slice(0, 99)}…` : line;
    return fileAt(
      { kind: 'delivered-unit', id: this.unitId() },
      this.files(),
      (file) => `${work} · ${file.name}`.slice(0, 200),
      this.api,
      AbortSignal.timeout(120_000),
    );
  }
}

export function unitKindLabel(kind: EntryKind): Message {
  return (
    {
      maintenance: 'unitKindMaintenance',
      repair: 'unitKindRepair',
      part_replaced: 'unitKindPartReplaced',
      retrofit: 'unitKindRetrofit',
      inspection: 'unitKindInspection',
      commissioning: 'unitKindCommissioning',
      details: 'unitDetails',
      assembly: 'unitKindAssembly',
    } as const
  )[kind];
}
