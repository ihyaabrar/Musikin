import { test } from 'node:test';
import assert from 'node:assert/strict';

// Minimal localStorage for Node.
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

const A = await import('../src/auth.js');
const PW = 'correct-horse-1';

test('sign up stores a salted hash, never the password', async () => {
  const email = await A.signUp('  Ana@Example.COM ', PW);
  assert.equal(email, 'ana@example.com');
  assert.equal(A.currentUser(), email);
  const raw = localStorage.getItem('musikin:accounts');
  assert.ok(!raw.includes(PW));
  assert.match(JSON.parse(raw)[email].hash, /^[0-9a-f]{64}$/);
});

test('validation and duplicate checks', async () => {
  await assert.rejects(A.signUp('nope', PW), { field: 'email' });
  await assert.rejects(A.signUp('b@example.com', 'short'), { field: 'password' });
  await assert.rejects(A.signUp('ana@example.com', PW), { field: 'email' });
});

test('sign in checks the password', async () => {
  A.signOut();
  assert.equal(A.currentUser(), null);
  await assert.rejects(A.signIn('ana@example.com', 'wrong-password'), { field: 'password' });
  await assert.rejects(A.signIn('ghost@example.com', PW), { field: 'email' });
  assert.equal(await A.signIn('ANA@example.com', PW), 'ana@example.com');
});

test('change password and delete account need the current password', async () => {
  await assert.rejects(A.changePassword('ana@example.com', 'wrong-password', 'new-password-1'), { field: 'current' });
  await A.changePassword('ana@example.com', PW, 'new-password-1');
  await assert.rejects(A.signIn('ana@example.com', PW), { field: 'password' });
  await assert.rejects(A.deleteAccount('ana@example.com', PW), { field: 'current' });
  await A.deleteAccount('ana@example.com', 'new-password-1');
  assert.equal(A.accountInfo('ana@example.com'), null);
  assert.equal(A.currentUser(), null);
});
