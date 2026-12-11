import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [FormsModule],
  template: `
    <form class="admin-card" (ngSubmit)="submit()">
      <div class="admin-card-header"><h3>Change Password</h3></div>
      <div class="settings-grid">
        <div class="field">
          <label for="pw-current">Current password</label>
          <input id="pw-current" name="current" type="password" autocomplete="current-password" [(ngModel)]="current">
        </div>
        <div class="field">
          <label for="pw-new">New password</label>
          <input id="pw-new" name="next" type="password" autocomplete="new-password" maxlength="72" [(ngModel)]="next" aria-describedby="pw-rules">
          <ul id="pw-rules" class="pw-rules">
            @for (rule of rules; track rule.label) {
              <li [class.met]="rule.test(next)">{{ rule.test(next) ? '✓' : '○' }} {{ rule.label }}</li>
            }
          </ul>
        </div>
        <div class="field">
          <label for="pw-repeat">Repeat new password</label>
          <input id="pw-repeat" name="repeat" type="password" autocomplete="new-password" maxlength="72" [(ngModel)]="repeat">
        </div>
      </div>
      @if (error) {
        <p class="form-error" role="alert">{{ error }}</p>
      }
      <div style="display:flex;align-items:center;gap:14px;margin-top:8px">
        <button class="btn gold" type="submit" [disabled]="busy">{{ busy ? 'Changing…' : 'Change Password' }}</button>
        @if (done) {
          <span class="inline-success" role="status">✓ Password changed. Other devices have been signed out.</span>
        }
      </div>
    </form>
  `,
  styles: [`
    .form-error { color: #a61b1b; font-size: .85rem; margin: 4px 0 8px; }
    .pw-rules { list-style: none; margin: 8px 0 0; padding: 0; font-size: .82rem; line-height: 1.7; color: var(--ink-soft); }
    .pw-rules .met { color: var(--success); font-weight: 600; }
  `],
})
export class ChangePasswordComponent {
  private auth = inject(AuthService);
  // The API enforces the same rules (password_problem in backend/app/auth.py).
  readonly rules = [
    { label: 'At least 12 characters', test: (p: string) => p.length >= 12 },
    { label: 'An uppercase letter (A-Z)', test: (p: string) => /\p{Lu}/u.test(p) },
    { label: 'A lowercase letter (a-z)', test: (p: string) => /\p{Ll}/u.test(p) },
    { label: 'A number (0-9)', test: (p: string) => /\p{Nd}/u.test(p) },
    { label: 'A special character (! # @ …)', test: (p: string) => /[^\p{L}\p{N}\s]/u.test(p) },
  ];
  current = '';
  next = '';
  repeat = '';
  error = '';
  busy = false;
  done = false;

  submit() {
    if (this.busy) return;
    this.done = false;
    this.error =
      !this.current ? 'Enter your current password.'
      : !this.rules.every(rule => rule.test(this.next)) ? 'The new password does not meet every rule in the list.'
      : this.next !== this.repeat ? 'The two new passwords do not match.'
      : '';
    if (this.error) return;
    this.busy = true;
    this.auth.changePassword(this.current, this.next).subscribe({
      next: () => {
        this.current = this.next = this.repeat = '';
        this.busy = false;
        this.done = true;
      },
      error: err => {
        this.busy = false;
        this.error =
          err?.status === 400 && typeof err.error?.detail === 'string' ? `${err.error.detail}.`
          : err?.status === 401 ? 'Your session has ended. Please sign in again.'
          : err?.status === 429 ? 'Too many attempts. Please wait a minute and try again.'
          : 'Could not change the password. Please try again.';
      },
    });
  }
}
