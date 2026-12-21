import type { Request } from 'express';
import { AuthResolver } from './auth.resolver';
import type { AuthService } from './auth.service';

describe('Passkey pilot GraphQL boundary', () => {
  const service = {
    onboard: jest.fn(), firstPasskeyOptions: jest.fn(), registerFirstPasskey: jest.fn(),
    passkeyLoginOptions: jest.fn(), loginWithPasskey: jest.fn(), logout: jest.fn(),
  };
  const req = { ip: '127.0.0.1', get: () => 'Test browser' } as unknown as Request;
  const resolver = new AuthResolver(service as unknown as AuthService);
  beforeEach(() => jest.clearAllMocks());

  it('returns the onboarding ticket and forwards validated identity fields', async () => {
    service.onboard.mockResolvedValueOnce({ person: { id: 'p1' }, ticket: 'ticket', expiresAt: 'expiry' });
    await expect(resolver.onboard(req, ' Person@Example.com ', ' Example ', ['engineer'])).resolves.toEqual({
      person: { id: 'p1' }, registrationTicket: 'ticket', expiresAt: 'expiry',
    });
    expect(service.onboard).toHaveBeenCalledWith(
      { email: 'person@example.com', displayName: 'Example', roles: ['engineer'] },
      { ip: '127.0.0.1', userAgent: 'Test browser' },
    );
  });
  it('passes the ticket to existing registration verification', async () => {
    service.firstPasskeyOptions.mockResolvedValueOnce({ challenge: 'example' });
    await expect(resolver.passkeyRegistrationOptions('onboarding-ticket')).resolves.toBe('{"challenge":"example"}');
    expect(service.firstPasskeyOptions).toHaveBeenCalledWith('onboarding-ticket');
    resolver.registerPasskey(req, 'onboarding-ticket', undefined, '{"id":"credential"}');
    expect(service.registerFirstPasskey).toHaveBeenCalledWith(
      'onboarding-ticket', 'Passkey', { id: 'credential' }, { ip: '127.0.0.1', userAgent: 'Test browser' },
    );
  });
  it('passes the ceremony ID to the existing passkey verifier', () => {
    resolver.loginWithPasskey(req, 'ceremony-a', '{"id":"credential"}');
    expect(service.loginWithPasskey).toHaveBeenCalledWith(
      'ceremony-a', { id: 'credential' }, { ip: '127.0.0.1', userAgent: 'Test browser' },
    );
  });
  it('revokes the authenticated session for its owner', () => {
    resolver.logout({ personId: 'caller', email: 'caller@example.com', sessionId: 'owned', method: 'passkey' });
    expect(service.logout).toHaveBeenCalledWith('caller', 'owned');
  });
});
