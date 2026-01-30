import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  Identity,
  type IdentityProps,
} from '../../../domain/identity/identity.aggregate.js';
import { IdentityId } from '../../../domain/identity/value-objects/identity-id.js';
import { isOk } from '../../../domain/shared/result.js';
import { Description } from '../../../domain/shared/value-objects/description.js';
import { Name } from '../../../domain/shared/value-objects/name.js';
import { PromptContent } from '../../../domain/shared/value-objects/prompt-content.js';
import { SkillId } from '../../../domain/skill/value-objects/skill-id.js';
import { SubAgentId } from '../../../domain/subagent/value-objects/subagent-id.js';
import { IdentityJsonRepository } from './identity-json.repository.js';

function createTestIdentityProps(
  overrides?: Partial<IdentityProps>,
): IdentityProps {
  const nameResult = Name.create('testIdentity');
  const descriptionResult = Description.create('A test identity');
  const contentResult = PromptContent.create('Identity content');

  if (!isOk(nameResult) || !isOk(descriptionResult) || !isOk(contentResult)) {
    throw new Error('Failed to create valid props');
  }

  return {
    id: IdentityId.generate(),
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    subAgentRefs: undefined,
    skillRefs: undefined,
    defaultCallbacks: [],
    ...overrides,
  };
}

describe('IdentityJsonRepository', () => {
  let tempDir: string;
  let repository: IdentityJsonRepository;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'identity-repo-test-'));
    repository = new IdentityJsonRepository(tempDir);
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('save and findById', () => {
    it('should save and retrieve an identity', async () => {
      const props = createTestIdentityProps();
      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const identity = identityResult.value;
      await repository.save(identity);

      const retrieved = await repository.findById(identity.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(identity.id.value);
      expect(retrieved?.name.value).toBe(identity.name.value);
      expect(retrieved?.description.value).toBe(identity.description.value);
      expect(retrieved?.content.value).toBe(identity.content.value);
    });

    it('should save identity with subagent and skill refs', async () => {
      const subAgentId = SubAgentId.generate();
      const skillId = SkillId.generate();

      const props = createTestIdentityProps({
        subAgentRefs: [subAgentId],
        skillRefs: [skillId],
      });

      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const identity = identityResult.value;
      await repository.save(identity);

      const retrieved = await repository.findById(identity.id);
      expect(retrieved).not.toBeNull();
      if (retrieved === null) return;
      expect(retrieved.subAgentRefs).toHaveLength(1);
      const firstSubAgentRef = retrieved.subAgentRefs[0];
      expect(firstSubAgentRef).toBeDefined();
      expect(firstSubAgentRef?.value).toBe(subAgentId.value);
      expect(retrieved.skillRefs).toHaveLength(1);
      const firstSkillRef = retrieved.skillRefs[0];
      expect(firstSkillRef).toBeDefined();
      expect(firstSkillRef?.value).toBe(skillId.value);
    });

    it('should save identity with multiple refs', async () => {
      const subAgentId1 = SubAgentId.generate();
      const subAgentId2 = SubAgentId.generate();
      const skillId1 = SkillId.generate();
      const skillId2 = SkillId.generate();
      const skillId3 = SkillId.generate();

      const props = createTestIdentityProps({
        subAgentRefs: [subAgentId1, subAgentId2],
        skillRefs: [skillId1, skillId2, skillId3],
      });

      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const identity = identityResult.value;
      await repository.save(identity);

      const retrieved = await repository.findById(identity.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.subAgentRefs).toHaveLength(2);
      expect(retrieved?.skillRefs).toHaveLength(3);
    });

    it('should return null for non-existent identity', async () => {
      const nonExistentId = IdentityId.generate();
      const retrieved = await repository.findById(nonExistentId);
      expect(retrieved).toBeNull();
    });
  });

  describe('findByName', () => {
    it('should find identity by name', async () => {
      const props = createTestIdentityProps();
      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const identity = identityResult.value;
      await repository.save(identity);

      const retrieved = await repository.findByName('testIdentity');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(identity.id.value);
    });

    it('should return null for non-existent name', async () => {
      const retrieved = await repository.findByName('nonExistent');
      expect(retrieved).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all identities', async () => {
      const props1 = createTestIdentityProps();
      const name2Result = Name.create('testIdentity2');
      expect(isOk(name2Result)).toBe(true);
      if (!isOk(name2Result)) return;

      const props2 = createTestIdentityProps({ name: name2Result.value });

      const identity1Result = Identity.create(props1);
      const identity2Result = Identity.create(props2);
      expect(isOk(identity1Result) && isOk(identity2Result)).toBe(true);
      if (!isOk(identity1Result) || !isOk(identity2Result)) return;

      await repository.save(identity1Result.value);
      await repository.save(identity2Result.value);

      const allIdentities = await repository.findAll();
      expect(allIdentities).toHaveLength(2);
    });

    it('should return empty array when no identities exist', async () => {
      const allIdentities = await repository.findAll();
      expect(allIdentities).toHaveLength(0);
    });
  });

  describe('delete', () => {
    it('should delete an identity', async () => {
      const props = createTestIdentityProps();
      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const identity = identityResult.value;
      await repository.save(identity);

      let retrieved = await repository.findById(identity.id);
      expect(retrieved).not.toBeNull();

      await repository.delete(identity.id);

      retrieved = await repository.findById(identity.id);
      expect(retrieved).toBeNull();
    });
  });

  describe('update', () => {
    it('should update existing identity', async () => {
      const props = createTestIdentityProps();
      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const identity = identityResult.value;
      await repository.save(identity);

      const newDescResult = Description.create('Updated description');
      expect(isOk(newDescResult)).toBe(true);
      if (!isOk(newDescResult)) return;

      const updatedProps = createTestIdentityProps({
        id: identity.id,
        description: newDescResult.value,
      });
      const updatedIdentityResult = Identity.create(updatedProps);
      expect(isOk(updatedIdentityResult)).toBe(true);
      if (!isOk(updatedIdentityResult)) return;

      await repository.save(updatedIdentityResult.value);

      const retrieved = await repository.findById(identity.id);
      expect(retrieved?.description.value).toBe('Updated description');
    });
  });
});
