import { Component, inject, input } from '@angular/core';
import { LucideTriangleAlert } from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import type { MailPrefill } from './mail-prefill';
import { Preferences } from './preferences';
import { RecordLink } from './record-link';
import { Feedback } from './ui';

/** Above a form filled in from a mail: where it comes from, and what the
 * person has to settle before saving. */
@Component({
  selector: 'nabs-mail-prefill-notes',
  imports: [Feedback, HlmAlertImports, LucideTriangleAlert, RecordLink],
  host: { class: 'mb-(--section-gap) flex flex-col gap-(--control-gap)' },
  template: `
    @let mail = from();
    <nabs-feedback
      [message]="t()(mail.notice).replace('{subject}', mail.mail.subject)"
    />
    @if (mail.orders.length || mail.differing.length || mail.open.length) {
      <div hlmAlert role="note" data-mail-notes>
        <svg lucideTriangleAlert aria-hidden="true"></svg>
        <p hlmAlertTitle class="m-0">{{ t()('mailPrefillCheck') }}</p>
        <div hlmAlertDescription>
          <ul class="m-0 list-disc ps-4">
            @for (order of mail.orders; track order.id) {
              <li>
                {{
                  t()('mailPrefillOrdered').replace(
                    '{reference}',
                    mail.prefill.reference ?? ''
                  )
                }}&ngsp;<nabs-record-link kind="sales-order" [ref]="order.id">{{
                  order.number ?? t()('salesStatusDraft')
                }}</nabs-record-link>
              </li>
            }
            @for (line of mail.differing; track line.sku) {
              <li>
                {{
                  t()('mailPrefillQuantities')
                    .replace('{article}', line.sku)
                    .replace('{one}', '' + line.quantity)
                    .replace('{other}', '' + line.otherQuantity)
                }}
              </li>
            }
            @for (line of mail.open; track $index) {
              <li>
                {{
                  t()('mailPrefillOpen')
                    .replace('{quantity}', '' + line.quantity)
                    .replace('{article}', line.article)
                }}
              </li>
            }
          </ul>
        </div>
      </div>
    }
  `,
})
export class MailPrefillNotes {
  readonly from = input.required<MailPrefill>();
  protected readonly t = inject(Preferences).t;
}
