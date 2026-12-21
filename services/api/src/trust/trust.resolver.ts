import { Query, Resolver } from '@nestjs/graphql';

import { CurrentPerson } from '../common/current-person.decorator';
import type { AuthenticatedPerson } from '../common/jwt-auth.guard';
import { TrustGql } from '../graphql/models';
import { TrustService } from './trust.service';

@Resolver()
export class TrustResolver {
  constructor(private readonly trust: TrustService) {}

  @Query(() => TrustGql, { description: 'Verification facts for the signed-in identity.' })
  async myTrustProfile(@CurrentPerson() person: AuthenticatedPerson): Promise<TrustGql> {
    const profile = await this.trust.getProfile(person.personId);
    return {
      personId: profile.personId,
      faceEnrolled: profile.faceEnrolled,
      faceConsentAt: profile.faceConsentAt?.toISOString() ?? null,
      lastFaceSimilarity: profile.lastFaceSimilarity ?? null,
      boundMethods: profile.boundMethods,
      lastVerifiedAt: profile.lastVerifiedAt?.toISOString() ?? null,
      lastVerificationMethod: profile.lastVerificationMethod ?? null,
      updatedAt: new Date(profile.updatedAt).toISOString(),
    };
  }
}
