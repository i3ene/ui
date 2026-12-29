import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { ActionIcon } from './action-icon';
import { ArticleApi, isLoopback } from './article-api';
import { authCallbackPath, BrowserIdentity } from './browser-identity';
import { Preferences } from './preferences';
import { Feedback, PageHeading } from './ui';

@Component({
  imports: [ActionIcon, Feedback, HlmButton, PageHeading, RouterLink],
  template: `
    <nabs-page-heading [title]="t()('signIn')" />
    <nabs-feedback
      [message]="
        t()(failed() ? (noRole() ? 'signInNoRole' : 'signInFailed') : 'busy')
      "
    />
    @if (failed() && noRole()) {
      <button
        hlmBtn
        variant="outline"
        type="button"
        class="mt-3"
        (click)="identity.signOut()"
      >
        <nabs-action-icon action="logout" />
        {{ t()('signOut') }}
      </button>
    } @else if (failed()) {
      <a routerLink="/local-access">{{
        t()(loopback ? 'access' : 'workspaceAccess')
      }}</a>
    }
  `,
})
export class SignInCallback {
  readonly loopback = isLoopback();
  readonly t = inject(Preferences).t;
  protected readonly identity = inject(BrowserIdentity);
  protected readonly noRole = inject(ArticleApi).noRole;
  private readonly router = inject(Router);
  readonly failed = signal(false);

  constructor() {
    const params = new URLSearchParams(location.search);
    // Remove the authorization code from the visible URL before networking.
    history.replaceState(history.state, '', authCallbackPath);
    void this.identity.complete(params).then((target) => {
      if (target) void this.router.navigateByUrl(target, { replaceUrl: true });
      // false: the browser is on its way to the provider's login form.
      else if (target === null) this.failed.set(true);
    });
  }
}
