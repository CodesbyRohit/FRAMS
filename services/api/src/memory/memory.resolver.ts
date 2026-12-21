import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';

import { CurrentPerson } from '../common/current-person.decorator';
import type { AuthenticatedPerson } from '../common/jwt-auth.guard';
import { MemoryEventGql, MemoryGql, MemorySearchResultGql, TwinGql } from '../graphql/models';
import { toTwinGql } from '../identity/identity.resolver';
import { TwinService } from '../twin/twin.service';
import { optionalText, requireText } from '../common/validation';
import { MemoryService } from './memory.service';
import type { MemoryEntity } from './memory.entity';
import { validateUserEvent } from './event-input';

function toMemoryGql(memory: MemoryEntity & { score?: number }): MemoryGql {
  return {
    id: memory.id, personId: memory.personId, kind: memory.kind,
    sourceEventId: memory.sourceEventId ?? null,
    title: memory.title, content: memory.content, importance: memory.importance,
    evidence: memory.evidence.map((row) => ({ type: row.type, refId: row.id, label: row.label, detail: row.label })),
    vectorIndexed: memory.vectorIndexed, graphSynced: memory.graphSynced,
    score: memory.score ?? null, createdAt: new Date(memory.createdAt).toISOString(),
  };
}

@Resolver()
export class MemoryResolver {
  constructor(
    private readonly memory: MemoryService,
    private readonly twins: TwinService,
  ) {}

  @Query(() => [MemoryGql], { description: 'Consolidated memories (the knowledge your twin holds).' })
  async myMemories(
    @CurrentPerson() person: AuthenticatedPerson,
    @Args('limit', { type: () => Int, nullable: true }) limit = 50,
  ): Promise<MemoryGql[]> {
    const rows = await this.memory.listMemories(person.personId, limit);
    return rows.map(toMemoryGql);
  }

  @Query(() => [MemoryEventGql], { description: 'The raw interaction stream.' })
  async myMemoryEvents(
    @CurrentPerson() person: AuthenticatedPerson,
    @Args('limit', { type: () => Int, nullable: true }) limit = 50,
  ): Promise<MemoryEventGql[]> {
    const rows = await this.memory.listEvents(person.personId, limit);
    return rows.map((e) => ({
      id: e.id,
      personId: e.personId,
      type: e.type,
      summary: e.summary,
      payload: JSON.stringify(e.payload ?? {}),
      occurredAt: e.occurredAt,
      createdAt: e.createdAt,
    }));
  }

  @Query(() => MemorySearchResultGql, { description: 'Semantic recall and index status.' })
  async searchMemories(
    @CurrentPerson() person: AuthenticatedPerson,
    @Args('query') query: string,
    @Args('limit', { type: () => Int, nullable: true }) limit = 8,
  ): Promise<MemorySearchResultGql> {
    const result = await this.memory.searchMemories(person.personId, requireText(query, 'Search', { max: 2000 }), limit ?? 8);
    return { ...result, items: result.items.map(toMemoryGql) };
  }

  @Mutation(() => MemoryEventGql, {
    description: 'Feed anything to your twin — a project update, a note, a memory.',
  })
  ingestMemory(
    @CurrentPerson() person: AuthenticatedPerson,
    @Args('type', { type: () => String }) type: string,
    @Args('summary') summary: string,
    @Args('payload', { type: () => String, nullable: true }) payloadJson?: string,
  ): Promise<MemoryEventGql> {
    const input = validateUserEvent(type, summary, payloadJson);
    return this.memory
      .ingest({ personId: person.personId, ...input, payload: { ...input.payload } })
      .then((e) => ({
        id: e.id,
        personId: e.personId,
        type: e.type,
        summary: e.summary,
        payload: JSON.stringify(e.payload),
        occurredAt: e.occurredAt,
        createdAt: e.createdAt,
      }));
  }

  @Mutation(() => TwinGql, { description: 'Record a skill you learned or practiced.' })
  async markSkillLearned(
    @CurrentPerson() person: AuthenticatedPerson,
    @Args('name') name: string,
  ): Promise<TwinGql> {
    name = requireText(name, 'Skill name', { max: 60 });
    await this.memory.ingest({
      personId: person.personId,
      type: 'SKILL_LEARNED',
      summary: `Practiced ${name}.`,
      payload: { skills: [name] },
    });
    return toTwinGql(await this.twins.getTwin(person.personId));
  }

  @Mutation(() => TwinGql, { description: 'Declare a goal. Your twin tracks it.' })
  async setGoal(
    @CurrentPerson() person: AuthenticatedPerson,
    @Args('title') title: string,
    @Args('description', { nullable: true }) description?: string,
  ): Promise<TwinGql> {
    title = requireText(title, 'Goal title', { max: 120 });
    const note = optionalText(description, 'Goal description', 1000);
    const twin = await this.twins.addGoal(person.personId, { title, description: note });
    await this.memory.ingest({ personId: person.personId, type: 'GOAL_SET',
      summary: 'Declared a goal: ' + title, payload: { goal: title, description: note } });
    return toTwinGql(twin);
  }
}
