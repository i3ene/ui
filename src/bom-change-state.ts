import {
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { ArticleApi } from './article-api';
import {
  assemblyGrants,
  listAssemblyOrders,
  type AssemblyOrder,
} from './assembly-order-api';
import { ActionIcon } from './action-icon';
import { ownerRead, type OwnerCall } from './owner-client';
import { exact, partFigure } from './part-quantity';
import { Preferences } from './preferences';
import { RecordLink } from './record-link';
import { Values } from './values';
import { readWorkload, stepAssemblies, workloadGrants } from './workload-api';

// Whether a part that a new version changes is already ordered, in the
// warehouse or being built. Inventory and Manufacturing know it; what a person
// may not read stays unsaid instead of reading as nothing.

export interface PartStock {
  inStock: number;
  onOrder: number;
  /** Of both figures. */
  unit: string;
  purchases: { id: string; number: string }[];
}
type Stock = PartStock | 'failed';
export interface OpenAssembly {
  order: AssemblyOrder;
  /** A work step began or a piece is finished. */
  begun: boolean;
}

type Fields = Record<string, unknown>;
const object = (value: unknown): value is Fields =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const rows = (value: unknown) =>
  Array.isArray(value) && value.every(object) ? (value as Fields[]) : null;

function decodeStock(raw: unknown): PartStock | null {
  const revisions = object(raw) ? rows(raw['revisions']) : null;
  if (!revisions?.length) return null;
  const all: PartStock = { inStock: 0, onOrder: 0, unit: '', purchases: [] };
  for (const revision of revisions) {
    const warehouses = rows(revision['warehouses']);
    if (!warehouses) return null;
    for (const own of warehouses) {
      const onOrder = partFigure(own['on_order']);
      // A pool that does not count its pieces still knows the free ones.
      const inStock = partFigure(own['in_stock'] ?? own['available']);
      const purchases = rows(own['purchase_orders']);
      if (!onOrder || !inStock || !purchases) return null;
      all.unit ||= onOrder.unit;
      if (onOrder.unit !== all.unit || inStock.unit !== all.unit) return null;
      all.onOrder = exact(all.onOrder + onOrder.value);
      all.inStock = exact(all.inStock + inStock.value);
      for (const order of purchases) {
        const { purchase_order_id: id, purchase_order_number: number } = order;
        if (
          typeof id === 'string' &&
          typeof number === 'string' &&
          partFigure(order['open'])?.value &&
          !all.purchases.some((known) => known.id === id)
        )
          all.purchases.push({ id, number });
      }
    }
  }
  return all;
}

const nothing: PartStock = {
  inStock: 0,
  onOrder: 0,
  unit: 'EA',
  purchases: [],
};

async function readStock(sku: string, call: OwnerCall): Promise<Stock> {
  const read = await ownerRead(
    `/v1/inventory/article-stock/revisions?${new URLSearchParams({ sku })}`,
    call,
    decodeStock,
  );
  return read.kind === 'ok'
    ? read.value
    : read.kind === 'missing'
      ? nothing
      : 'failed';
}

/** Every open assembly order, a few pages at most. */
async function openOrders({ headers, signal }: OwnerCall) {
  const orders: AssemblyOrder[] = [];
  let after: number | undefined;
  for (let page = 0; page < 5; page += 1) {
    const read = await listAssemblyOrders(
      headers,
      signal,
      { state: 'open' },
      after,
    );
    if (read.kind !== 'ok') return null;
    orders.push(...read.value.items);
    if (read.value.next === null) return orders;
    after = read.value.next;
  }
  return orders;
}

async function readAssemblies(
  call: OwnerCall,
  withSteps: boolean,
): Promise<OpenAssembly[] | 'failed'> {
  const [orders, work] = await Promise.all([
    openOrders(call),
    withSteps ? readWorkload(call) : null,
  ]);
  if (!orders) return 'failed';
  const begun = new Set(
    work?.kind === 'ok'
      ? work.value.jobs.flatMap((job) =>
          job.steps
            .filter((step) => step.begun || step.done)
            .flatMap((step) => stepAssemblies(job, step))
            .map(({ id }) => id),
        )
      : [],
  );
  return orders.map((order) => ({
    order,
    begun: order.completed > 0 || begun.has(order.id),
  }));
}

/** Reads what is known of these parts, a few at a time. Null reads nothing. */
export function changeStateReader(asked: () => readonly string[] | null) {
  const api = inject(ArticleApi);
  const stock = signal<ReadonlyMap<string, Stock>>(new Map());
  const assemblies = signal<OpenAssembly[] | 'failed' | null>(null);
  const may = (permission: string) =>
    api.grant()?.permissions.includes(permission) ?? false;
  const seesStock = computed(() => may(assemblyGrants.stock));
  const seesAssemblies = computed(() => may(assemblyGrants.read));
  const parts = computed(() => asked()?.join(' ') ?? null);
  const open = computed(() => parts() !== null);
  const start = (cleanup: (stop: () => void) => void) => {
    const controller = new AbortController();
    cleanup(() => controller.abort());
    return { headers: api.requestHeaders(), signal: controller.signal };
  };
  effect((cleanup) => {
    stock.set(new Map());
    const left = parts()?.split(' ').filter(Boolean) ?? [];
    if (!left.length || !seesStock()) return;
    const call = start(cleanup);
    const next = async (): Promise<void> => {
      const sku = left.shift();
      if (!sku) return;
      const read = await readStock(sku, call);
      if (call.signal.aborted) return;
      stock.update((known) => new Map(known).set(sku, read));
      return next();
    };
    for (let reader = 0; reader < 4; reader += 1) void next();
  });
  effect((cleanup) => {
    assemblies.set(null);
    if (!open() || !seesAssemblies()) return;
    const call = start(cleanup);
    void readAssemblies(call, may(workloadGrants.read)).then((read) => {
      if (!call.signal.aborted) assemblies.set(read);
    });
  });
  return {
    stock: stock.asReadonly(),
    assemblies: computed(() => {
      const read = assemblies();
      return read === 'failed' ? [] : (read ?? []);
    }),
    assembliesFailed: computed(() => assemblies() === 'failed'),
    seesStock,
    allowed: computed(() => seesStock() || seesAssemblies()),
  };
}
export type ChangeState = ReturnType<typeof changeStateReader>;

/** An open assembly order as a link, and how far it is. */
@Component({
  selector: 'nabs-assembly-progress',
  imports: [RecordLink],
  template: `<nabs-record-link kind="assembly-order" [ref]="own().order.id">{{
      own().order.number
    }}</nabs-record-link>
    <span class="text-muted-foreground tabular-nums"> ({{ text() }})</span>`,
})
export class AssemblyProgress {
  readonly own = input.required<OpenAssembly>();
  private readonly t = inject(Preferences).t;
  protected readonly text = computed(() => {
    const { order, begun } = this.own();
    return order.completed
      ? this.t()('workStepBuilt')
          .replace('{done}', String(order.completed))
          .replace('{total}', String(order.quantity))
      : this.t()(begun ? 'bwInWork' : 'bwPlanned');
  });
}

/** What is known of one changed part, each fact on its own line. */
@Component({
  selector: 'nabs-part-state',
  imports: [ActionIcon, AssemblyProgress, RecordLink],
  host: { class: 'grid gap-1' },
  template: `
    @if (state().seesStock()) {
      @let known = stock();
      @if (!known) {
        <span class="text-muted-foreground">{{ t()('busy') }}</span>
      } @else if (known === 'failed') {
        <span class="text-muted-foreground">{{ t()('bwStateUnknown') }}</span>
      } @else {
        @if (known.inStock) {
          <span
            ><nabs-action-icon class="me-1.5" action="reserve" />{{
              said('bwStateStock', known.inStock, known.unit)
            }}</span
          >
        }
        @if (known.onOrder) {
          <span
            ><nabs-action-icon class="me-1.5" action="dispatch" />{{
              said('bwStateOrdered', known.onOrder, known.unit)
            }}
            @for (order of known.purchases; track order.id) {
              <nabs-record-link
                class="me-1.5"
                kind="purchase-order"
                [ref]="order.number"
                >{{ order.number }}</nabs-record-link
              >
            }
          </span>
        }
        @if (!known.inStock && !known.onOrder) {
          <span class="text-muted-foreground">{{ t()('bwStateNothing') }}</span>
        }
      }
    }
    @for (own of assemblies(); track own.order.id) {
      <nabs-assembly-progress [own]="own" />
    }
  `,
})
export class PartState {
  readonly state = input.required<ChangeState>();
  readonly sku = input.required<string>();
  /** The article and its assemblies: other products say nothing here. */
  readonly builds = input.required<ReadonlySet<string>>();
  protected readonly t = inject(Preferences).t;
  private readonly format = inject(Values).format;
  protected readonly stock = computed(() =>
    this.state().stock().get(this.sku()),
  );
  protected readonly assemblies = computed(() =>
    this.state()
      .assemblies()
      .filter(
        ({ order }) =>
          order.sku === this.sku() ||
          (this.builds().has(order.sku) &&
            order.components.some(({ sku }) => sku === this.sku())),
      ),
  );

  protected said(
    message: 'bwStateStock' | 'bwStateOrdered',
    value: number,
    unit: string,
  ) {
    return this.t()(message).replace(
      '{quantity}',
      this.format().quantity(String(value), unit),
    );
  }
}
