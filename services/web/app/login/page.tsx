'use client';

import { useMutation } from '@apollo/client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { setAuth } from '@/lib/auth';
import { apolloClient } from '@/lib/apollo';
import { LOGIN_WITH_PASSKEY, PASSKEY_LOGIN_OPTIONS } from '@/lib/graphql';
import { getCredential, isWebAuthnSupported } from '@/lib/webauthn';

export default function LoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [login] = useMutation(LOGIN_WITH_PASSKEY);

  async function signIn() {
    setError('');
    if (!isWebAuthnSupported()) { setError('Passkeys are not available in this browser or on this connection.'); return; }
    setBusy(true);
    try {
      const { data } = await apolloClient.query({ query: PASSKEY_LOGIN_OPTIONS });
      const { ceremonyId, options } = data.passkeyLoginOptions;
      const assertion = await getCredential(options);
      const result = await login({ variables: { ceremonyId, assertion: JSON.stringify(assertion) } });
      const session = result.data.loginWithPasskey;
      setAuth(session.token, { personId: session.personId, displayName: session.displayName });
      router.push('/app');
    } catch {
      setError('Passkey sign-in didn’t finish. Try again with a passkey registered for this site.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="aurora-bg flex min-h-screen items-center justify-center px-6 py-16">
      <div className="glass w-full max-w-md space-y-5 p-7">
        <p className="font-display text-sm font-bold tracking-widest text-violet-200">ANIMA</p>
        <h1 className="font-display text-3xl font-bold text-white">Sign in to ANIMA</h1>
        <p className="text-sm text-slate-300">Choose the passkey you registered for ANIMA. No camera or password required.</p>
        <Button type="button" onClick={signIn} loading={busy} className="w-full !py-3">Continue with passkey</Button>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <p className="text-sm text-slate-300"><Link className="underline" href="/register">Create an account</Link> · <Link className="underline" href="/handoff">Try without an account</Link></p>
      </div>
    </main>
  );
}
