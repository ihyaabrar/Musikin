// Email and password accounts kept on this device. Passwords are never stored:
// only a salted PBKDF2-SHA256 hash. Each account gets its own library.
const ACCOUNTS = 'musikin:accounts';
const SESSION = 'musikin:session';
const ITERATIONS = 150000;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MIN_PASSWORD = 8;

const enc = new TextEncoder();
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)));

function accounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS) || '{}'); } catch { return {}; }
}
const saveAccounts = (a) => localStorage.setItem(ACCOUNTS, JSON.stringify(a));
export const normalizeEmail = (e) => String(e || '').trim().toLowerCase();

async function hash(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: ITERATIONS }, key, 256);
  return toHex(bits);
}

// Constant-time compare so a wrong password does not leak how much matched.
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export class AuthError extends Error {
  constructor(field, message) { super(message); this.field = field; }
}

export function validate(email, password) {
  if (!EMAIL_RE.test(normalizeEmail(email))) throw new AuthError('email', 'Enter a valid email address, like name@example.com.');
  if (String(password || '').length < MIN_PASSWORD) throw new AuthError('password', `Use at least ${MIN_PASSWORD} characters.`);
}

export const currentUser = () => {
  const email = localStorage.getItem(SESSION);
  return email && accounts()[email] ? email : null;
};

export const accountInfo = (email) => accounts()[email] || null;
export const isFirstAccount = () => Object.keys(accounts()).length === 0;

export async function signUp(email, password) {
  validate(email, password);
  const e = normalizeEmail(email);
  const all = accounts();
  if (all[e]) throw new AuthError('email', 'An account with this email already exists on this device. Sign in instead.');
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  all[e] = { salt, hash: await hash(password, salt), createdAt: Date.now() };
  saveAccounts(all);
  localStorage.setItem(SESSION, e);
  return e;
}

export async function signIn(email, password) {
  const e = normalizeEmail(email);
  if (!EMAIL_RE.test(e)) throw new AuthError('email', 'Enter a valid email address, like name@example.com.');
  const acc = accounts()[e];
  if (!acc) throw new AuthError('email', 'No account with this email on this device. Create one first.');
  if (!same(await hash(String(password || ''), acc.salt), acc.hash)) throw new AuthError('password', 'That password is not right. Try again.');
  localStorage.setItem(SESSION, e);
  return e;
}

export function signOut() {
  localStorage.removeItem(SESSION);
}

async function verify(email, password) {
  const acc = accounts()[email];
  if (!acc || !same(await hash(String(password || ''), acc.salt), acc.hash)) {
    throw new AuthError('current', 'Your current password is not right.');
  }
}

export async function changePassword(email, current, next) {
  await verify(email, current);
  if (String(next || '').length < MIN_PASSWORD) throw new AuthError('next', `Use at least ${MIN_PASSWORD} characters.`);
  const all = accounts();
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  all[email] = { ...all[email], salt, hash: await hash(next, salt) };
  saveAccounts(all);
}

// Removes the account record; the caller clears that account's library.
export async function deleteAccount(email, password) {
  await verify(email, password);
  const all = accounts();
  delete all[email];
  saveAccounts(all);
  signOut();
}
