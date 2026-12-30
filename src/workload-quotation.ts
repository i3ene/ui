import { computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ArticleApi, isArticleId } from './article-api';
import { calculationGrants } from './calculation-api';

/** A calculation that is still written, to see where it would fit. */
export function askedQuotation() {
  const api = inject(ArticleApi);
  const query = toSignal(inject(ActivatedRoute).queryParamMap, {
    requireSync: true,
  });
  return computed(() => {
    const id = query().get('quotation');
    return id &&
      isArticleId(id) &&
      api.grant()?.permissions.includes(calculationGrants.read)
      ? id.toLowerCase()
      : undefined;
  });
}
