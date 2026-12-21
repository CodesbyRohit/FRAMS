import { BadRequestException } from '@nestjs/common';
import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request } from 'express';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';

import { CurrentPerson } from '../common/current-person.decorator';
import type { AuthenticatedPerson } from '../common/jwt-auth.guard';
import { Public } from '../common/public.decorator';
import { normalizeEmail, optionalText, requireText, textList } from '../common/validation';
import { AuthPayloadGql, OnboardingGql, PasskeyChallengeGql } from '../graphql/models';
import { AuthService, type RequestMeta } from './auth.service';

function requestMeta(req: Request): RequestMeta {
  return { ip: req.ip, userAgent: req.get('user-agent') };
}

function credential<T>(value: string): T {
  try {
    if (Buffer.byteLength(value, 'utf8') > 128 * 1024) throw new Error();
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    // The WebAuthn library verifies the credential and ceremony in the service.
    return parsed as T;
  } catch {
    throw new BadRequestException('Invalid WebAuthn response.');
  }
}

@Resolver()
export class AuthResolver {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Mutation(() => OnboardingGql)
  async onboard(
    @Context('req') req: Request,
    @Args('email') email: string,
    @Args('displayName') displayName: string,
    @Args('roles', { type: () => [String], nullable: true }) roles?: string[],
  ): Promise<OnboardingGql> {
    const { person, ticket, expiresAt } = await this.auth.onboard({
      email: normalizeEmail(email),
      displayName: requireText(displayName, 'Display name', { max: 80 }),
      roles: textList(roles, 'Roles', { maxItems: 10, maxLength: 40 }),
    }, requestMeta(req));
    return { person, registrationTicket: ticket, expiresAt };
  }

  @Public()
  @Query(() => String)
  async passkeyRegistrationOptions(@Args('ticket') ticket: string): Promise<string> {
    return JSON.stringify(await this.auth.firstPasskeyOptions(ticket));
  }

  @Public()
  @Mutation(() => AuthPayloadGql)
  registerPasskey(
    @Context('req') req: Request,
    @Args('ticket') ticket: string,
    @Args('deviceName', { type: () => String, nullable: true }) deviceName: string | undefined,
    @Args('attestation') attestation: string,
  ): Promise<AuthPayloadGql> {
    return this.auth.registerFirstPasskey(ticket, optionalText(deviceName, 'Device name', 80) || 'Passkey',
      credential<RegistrationResponseJSON>(attestation), requestMeta(req));
  }

  @Public()
  @Query(() => PasskeyChallengeGql)
  passkeyLoginOptions(@Context('req') req: Request): Promise<PasskeyChallengeGql> {
    return this.auth.passkeyLoginOptions(requestMeta(req));
  }

  @Public()
  @Mutation(() => AuthPayloadGql)
  loginWithPasskey(
    @Context('req') req: Request,
    @Args('ceremonyId') ceremonyId: string,
    @Args('assertion') assertion: string,
  ): Promise<AuthPayloadGql> {
    return this.auth.loginWithPasskey(requireText(ceremonyId, 'Ceremony', { max: 64 }),
      credential<AuthenticationResponseJSON>(assertion), requestMeta(req));
  }

  @Mutation(() => Boolean)
  logout(@CurrentPerson() person: AuthenticatedPerson): Promise<boolean> {
    return this.auth.logout(person.personId, person.sessionId);
  }
}
