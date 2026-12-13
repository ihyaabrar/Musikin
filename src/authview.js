import { logoSvg } from './brand.js';
import { icon } from './icons.js';
import { esc } from './format.js';
import { MIN_PASSWORD } from './auth.js';

// Sign-in / create-account screen. mode: 'in' | 'up'
export function authScreen(mode = 'in', email = '') {
  const up = mode === 'up';
  return `
  <div class="auth">
    <aside class="auth-art" aria-hidden="true">${logoSvg({ size: 320, bg: false })}</aside>
    <div class="auth-panel">
      <header class="auth-hero">
        <div class="auth-brand">${logoSvg({ size: 64 })}<span class="wordmark">Musikin</span></div>
        <h1 class="display">${up ? 'Create your account' : 'Welcome back'}</h1>
        <p class="muted">${up ? 'Your likes, playlists and files stay with this account.' : 'Sign in to pick up your library.'}</p>
      </header>
      <div class="auth-card">
      <div class="seg" role="group" aria-label="Account">
        <button type="button" class="seg-btn" data-auth-mode="in" aria-pressed="${!up}">Sign in</button>
        <button type="button" class="seg-btn" data-auth-mode="up" aria-pressed="${up}">Create account</button>
      </div>
      <form class="auth-form" data-form="auth" data-mode="${mode}" novalidate>
        <label class="field"><span>Email</span>
          <input name="email" type="email" autocomplete="email" inputmode="email" value="${esc(email)}" aria-describedby="err-email" required>
        </label>
        <p class="field-error" id="err-email" hidden></p>
        <div class="field"><label class="field-label" for="auth-password">Password</label>
          <span class="pw">
            <input id="auth-password" name="password" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" aria-describedby="err-password${up ? ' pw-hint' : ''}" required minlength="${MIN_PASSWORD}">
            <button type="button" class="icon-btn pw-toggle" data-pw-toggle aria-label="Show password" aria-pressed="false">${icon('eye')}</button>
          </span>
        </div>
        ${up ? `<p class="field-hint" id="pw-hint">At least ${MIN_PASSWORD} characters.</p>` : ''}
        <p class="field-error" id="err-password" hidden></p>
        <button class="btn btn-solid btn-block" type="submit">${up ? 'Create account' : 'Sign in'}</button>
      </form>
      </div>
      <p class="auth-note">Accounts live on this device only. Musikin has no server, so a forgotten password cannot be reset. Keep it somewhere safe.</p>
    </div>
  </div>`;
}
