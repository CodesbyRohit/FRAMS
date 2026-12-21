'use client';

/**
 * Thin, typed wrappers around the WebAuthn browser APIs. The server-side
 * contract is @simplewebauthn's JSON types; these produce exactly that shape.
 */

function base64UrlToArrayBuffer(base64Url: string): ArrayBuffer {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
  const raw = atob(base64 + pad);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function createCredential(
  optionsJson: string,
): Promise<Record<string, unknown>> {
  const options = JSON.parse(optionsJson) as PublicKeyCredentialCreationOptions;
  options.challenge = base64UrlToArrayBuffer(options.challenge as unknown as string);
  options.user.id = base64UrlToArrayBuffer(options.user.id as unknown as string);
  if (options.excludeCredentials) {
    options.excludeCredentials = options.excludeCredentials.map((c) => ({
      ...c,
      id: base64UrlToArrayBuffer(c.id as unknown as string),
    }));
  }
  const credential = (await navigator.credentials.create({
    publicKey: options,
  })) as PublicKeyCredential;
  if (!credential) throw new Error('No passkey was returned.');
  if (typeof credential.toJSON === 'function') return credential.toJSON() as unknown as Record<string, unknown>;
  return serializeCredential(credential);
}

export async function getCredential(
  optionsJson: string,
): Promise<Record<string, unknown>> {
  const options = JSON.parse(optionsJson) as PublicKeyCredentialRequestOptions;
  options.challenge = base64UrlToArrayBuffer(options.challenge as unknown as string);
  if (options.allowCredentials) {
    options.allowCredentials = options.allowCredentials.map((c) => ({
      ...c,
      id: base64UrlToArrayBuffer(c.id as unknown as string),
    }));
  }
  const credential = (await navigator.credentials.get({
    publicKey: options,
  })) as PublicKeyCredential;
  if (!credential) throw new Error('No passkey was returned.');
  if (typeof credential.toJSON === 'function') return credential.toJSON() as unknown as Record<string, unknown>;
  return serializeCredential(credential);
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function serializeCredential(credential: PublicKeyCredential): Record<string, unknown> {
  const response = credential.response;
  const clientDataJSON = bufferToBase64Url(response.clientDataJSON);
  const data = response instanceof AuthenticatorAttestationResponse
    ? { clientDataJSON, attestationObject: bufferToBase64Url(response.attestationObject),
        transports: response.getTransports?.() ?? [] }
    : response instanceof AuthenticatorAssertionResponse
      ? { clientDataJSON, authenticatorData: bufferToBase64Url(response.authenticatorData),
          signature: bufferToBase64Url(response.signature),
          userHandle: response.userHandle ? bufferToBase64Url(response.userHandle) : undefined }
      : null;
  if (!data) throw new Error('This browser returned an unsupported passkey response.');
  return { id: credential.id, rawId: bufferToBase64Url(credential.rawId), type: credential.type,
    authenticatorAttachment: credential.authenticatorAttachment ?? undefined,
    clientExtensionResults: credential.getClientExtensionResults(), response: data };
}

export function isWebAuthnSupported(): boolean {
  return typeof window !== 'undefined' && window.isSecureContext && typeof PublicKeyCredential !== 'undefined' && !!navigator.credentials;
}
