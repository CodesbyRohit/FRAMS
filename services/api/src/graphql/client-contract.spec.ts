import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { GraphQLSchemaBuilderModule, GraphQLSchemaFactory } from '@nestjs/graphql';
import { Test } from '@nestjs/testing';
import { parse, validate } from 'graphql';

import { CopilotResolver } from '../agents/copilot.resolver';
import { AuthResolver } from '../auth/auth.resolver';
import { IdentityResolver } from '../identity/identity.resolver';
import { InsightsResolver } from '../insights/insights.resolver';
import { KnowledgeResolver } from '../knowledge/knowledge.resolver';
import { MemoryResolver } from '../memory/memory.resolver';
import { RagResolver } from '../rag/rag.resolver';
import { TrustResolver } from '../trust/trust.resolver';

it('validates every web GraphQL operation against the generated API schema', async () => {
  const module = await Test.createTestingModule({ imports: [GraphQLSchemaBuilderModule] }).compile();
  try {
    await module.init();
    const schema = await module.get(GraphQLSchemaFactory).create([
      CopilotResolver, AuthResolver, IdentityResolver, InsightsResolver, KnowledgeResolver,
      MemoryResolver, RagResolver, TrustResolver,
    ]);
    const source = readFileSync(resolve(__dirname, '../../../web/lib/graphql.ts'), 'utf8');
    const operations = Array.from(source.matchAll(/gql`([^\`]+)`/g)).map((match) => match[1]);
    expect(operations.length).toBeGreaterThan(15);
    expect(operations.flatMap((operation) => validate(schema, parse(operation)).map((error) => error.message))).toEqual([]);
  } finally { await module.close(); }
});
