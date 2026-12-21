import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = new URL(process.env.ANIMA_SMOKE_API_URL ?? 'http://localhost:4000');
if (!['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
  throw new Error('Use this smoke test only against an isolated local database.');
}

async function graphql(query, variables = {}) {
  const response = await fetch(new URL('/api/graphql', base), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return response.json();
}

const health = await fetch(new URL('/api/health', base)).then((r) => r.json());
assert.equal(health.status, 'ok');
const email = 'pilot-' + randomUUID() + '@example.test';
const result = await graphql('mutation($email:String!){ onboard(email:$email, displayName:"Synthetic pilot member"){ person{id email} registrationTicket expiresAt } }', { email });
assert.equal(result.data?.onboard?.person?.email, email, JSON.stringify(result.errors ?? []));
const ticket = result.data.onboard.registrationTicket;
assert.ok(ticket);
assert.ok(Date.parse(result.data.onboard.expiresAt) > Date.now());
const registration = await graphql('query($ticket:String!){ passkeyRegistrationOptions(ticket:$ticket) }', { ticket });
assert.equal(JSON.parse(registration.data?.passkeyRegistrationOptions).authenticatorSelection.userVerification, 'required');
const signIn = await graphql('{ passkeyLoginOptions { ceremonyId options } }');
assert.ok(signIn.data?.passkeyLoginOptions?.ceremonyId);
assert.equal(JSON.parse(signIn.data.passkeyLoginOptions.options).userVerification, 'required');
const anonymous = await graphql('{ me { id } }');
assert.ok(anonymous.errors?.length);
assert.equal(anonymous.data?.me ?? null, null);
console.log('PASS: health, GraphQL routing, synthetic onboarding, passkey options, anonymous access rejection.');
