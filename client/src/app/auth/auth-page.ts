import { Component, ElementRef, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Auth, DEMO_CREDENTIALS } from '../core/auth';
import { errorMessage } from '../core/error-message';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';
import { SlowHint } from '../shared/slow-hint';
import { CoverWall } from './cover-wall';

@Component({
  selector: 'app-auth-page',
  imports: [ReactiveFormsModule, RouterLink, CoverWall, Icon, Logo, SlowHint],
  templateUrl: './auth-page.html',
})
export class AuthPage {
  /** From the route's data. */
  readonly mode = input.required<'login' | 'register'>();

  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly demo = DEMO_CREDENTIALS;
  protected readonly isLogin = computed(() => this.mode() === 'login');
  protected readonly pending = signal<'form' | 'demo' | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly passwordVisible = signal(false);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected get emailError(): string | null {
    const { email } = this.form.controls;
    if (!email.touched || email.valid) return null;
    return email.hasError('required')
      ? 'Введіть пошту.'
      : 'Перевірте адресу: має бути на зразок name@mail.com.';
  }

  protected get passwordError(): string | null {
    const { password } = this.form.controls;
    if (!password.touched) return null;
    if (!password.value) return 'Введіть пароль.';
    return this.passwordTooShort ? 'Пароль має містити щонайменше 8 символів.' : null;
  }

  private get passwordTooShort(): boolean {
    return !this.isLogin() && this.form.controls.password.value.length < 8;
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.passwordTooShort) {
      const invalid = this.form.controls.email.invalid ? '#email' : '#password';
      this.host.nativeElement.querySelector<HTMLInputElement>(invalid)?.focus();
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.run('form', this.isLogin() ? 'login' : 'register', email, password);
  }

  protected enterDemo(): void {
    this.run('demo', 'login', this.demo.email, this.demo.password);
  }

  private run(
    source: 'form' | 'demo',
    action: 'login' | 'register',
    email: string,
    password: string,
  ): void {
    if (this.pending()) return;
    this.pending.set(source);
    this.error.set(null);
    this.auth[action](email.trim(), password).subscribe({
      next: () => void this.router.navigateByUrl('/'),
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.pending.set(null);
      },
    });
  }
}
