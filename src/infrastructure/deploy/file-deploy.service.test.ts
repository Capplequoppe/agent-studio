import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  Identity,
  type IdentityProps,
} from '../../domain/identity/identity.aggregate.js';
import type { IdentityRepository } from '../../domain/identity/identity.repository.js';
import { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import { isOk } from '../../domain/shared/result.js';
import { Description } from '../../domain/shared/value-objects/description.js';
import { Name } from '../../domain/shared/value-objects/name.js';
import { PromptContent } from '../../domain/shared/value-objects/prompt-content.js';
import { Skill, type SkillProps } from '../../domain/skill/skill.aggregate.js';
import type { SkillRepository } from '../../domain/skill/skill.repository.js';
import { SkillId } from '../../domain/skill/value-objects/skill-id.js';
import {
  SubAgent,
  type SubAgentProps,
} from '../../domain/subagent/subagent.aggregate.js';
import type { SubAgentRepository } from '../../domain/subagent/subagent.repository.js';
import { SubAgentId } from '../../domain/subagent/value-objects/subagent-id.js';
import { FileDeployService } from './file-deploy.service.js';

function createTestIdentityProps(
  overrides?: Partial<IdentityProps>,
): IdentityProps {
  const nameResult = Name.create('testIdentity');
  const descriptionResult = Description.create('A test identity');
  const contentResult = PromptContent.create('Identity content here');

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

function createTestSkillProps(overrides?: Partial<SkillProps>): SkillProps {
  const nameResult = Name.create('testSkill');
  const descriptionResult = Description.create('A test skill');
  const contentResult = PromptContent.create('Skill instructions');

  if (!isOk(nameResult) || !isOk(descriptionResult) || !isOk(contentResult)) {
    throw new Error('Failed to create valid props');
  }

  return {
    id: SkillId.generate(),
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    context: undefined,
    disableModelInvocation: undefined,
    allowedTools: undefined,
    model: undefined,
    agentRef: undefined,
    hooks: undefined,
    userInvocable: undefined,
    ...overrides,
  };
}

function createTestSubAgentProps(
  overrides?: Partial<SubAgentProps>,
): SubAgentProps {
  const nameResult = Name.create('testAgent');
  const descriptionResult = Description.create('A test agent');
  const contentResult = PromptContent.create('Agent system prompt');

  if (!isOk(nameResult) || !isOk(descriptionResult) || !isOk(contentResult)) {
    throw new Error('Failed to create valid props');
  }

  return {
    id: SubAgentId.generate(),
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    allowedTools: undefined,
    disallowedTools: undefined,
    model: undefined,
    permissionMode: undefined,
    skillRefs: undefined,
    hooks: undefined,
    ...overrides,
  };
}

class MockIdentityRepository implements IdentityRepository {
  private identities = new Map<string, Identity>();

  async findById(id: IdentityId): Promise<Identity | null> {
    return this.identities.get(id.value) ?? null;
  }

  async findByName(name: string): Promise<Identity | null> {
    for (const identity of this.identities.values()) {
      if (identity.name.value === name) {
        return identity;
      }
    }
    return null;
  }

  async save(identity: Identity): Promise<void> {
    this.identities.set(identity.id.value, identity);
  }

  async delete(id: IdentityId): Promise<void> {
    this.identities.delete(id.value);
  }

  async findAll(): Promise<Identity[]> {
    return Array.from(this.identities.values());
  }
}

class MockSkillRepository implements SkillRepository {
  private skills = new Map<string, Skill>();

  async findById(id: SkillId): Promise<Skill | null> {
    return this.skills.get(id.value) ?? null;
  }

  async findByName(name: string): Promise<Skill | null> {
    for (const skill of this.skills.values()) {
      if (skill.name.value === name) {
        return skill;
      }
    }
    return null;
  }

  async save(skill: Skill): Promise<void> {
    this.skills.set(skill.id.value, skill);
  }

  async delete(id: SkillId): Promise<void> {
    this.skills.delete(id.value);
  }

  async findAll(): Promise<Skill[]> {
    return Array.from(this.skills.values());
  }
}

class MockSubAgentRepository implements SubAgentRepository {
  private subAgents = new Map<string, SubAgent>();

  async findById(id: SubAgentId): Promise<SubAgent | null> {
    return this.subAgents.get(id.value) ?? null;
  }

  async findByName(name: string): Promise<SubAgent | null> {
    for (const subAgent of this.subAgents.values()) {
      if (subAgent.name.value === name) {
        return subAgent;
      }
    }
    return null;
  }

  async save(subAgent: SubAgent): Promise<void> {
    this.subAgents.set(subAgent.id.value, subAgent);
  }

  async delete(id: SubAgentId): Promise<void> {
    this.subAgents.delete(id.value);
  }

  async findAll(): Promise<SubAgent[]> {
    return Array.from(this.subAgents.values());
  }
}

describe('FileDeployService', () => {
  let tempDir: string;
  let identityRepo: MockIdentityRepository;
  let skillRepo: MockSkillRepository;
  let subAgentRepo: MockSubAgentRepository;
  let deployService: FileDeployService;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'deploy-test-'));
    identityRepo = new MockIdentityRepository();
    skillRepo = new MockSkillRepository();
    subAgentRepo = new MockSubAgentRepository();
    deployService = new FileDeployService(
      identityRepo,
      skillRepo,
      subAgentRepo,
    );
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('deployIdentity', () => {
    it('should create folder structure with CLAUDE.md', async () => {
      const props = createTestIdentityProps();
      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const identity = identityResult.value;
      const result = await deployService.deployIdentity(identity, {
        outputPath: tempDir,
      });

      expect(result.identityName).toBe('testIdentity');
      expect(result.skillsDeployed).toBe(0);
      expect(result.subAgentsDeployed).toBe(0);

      // Check folder structure
      const claudeMdPath = path.join(result.deployedPath, 'CLAUDE.md');
      const claudeMdContent = await fs.readFile(claudeMdPath, 'utf-8');
      expect(claudeMdContent).toContain('testIdentity');
      expect(claudeMdContent).toContain('Identity content here');

      // Check .claude directory structure
      const skillsDir = path.join(result.deployedPath, '.claude', 'skills');
      const agentsDir = path.join(result.deployedPath, '.claude', 'agents');
      await expect(fs.access(skillsDir)).resolves.toBeUndefined();
      await expect(fs.access(agentsDir)).resolves.toBeUndefined();
    });

    it('should deploy referenced skills', async () => {
      const skillId = SkillId.generate();
      const skillProps = createTestSkillProps({ id: skillId });
      const skillResult = Skill.create(skillProps);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;
      await skillRepo.save(skillResult.value);

      const identityProps = createTestIdentityProps({ skillRefs: [skillId] });
      const identityResult = Identity.create(identityProps);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const result = await deployService.deployIdentity(identityResult.value, {
        outputPath: tempDir,
      });

      expect(result.skillsDeployed).toBe(1);

      const skillPath = path.join(
        result.deployedPath,
        '.claude',
        'skills',
        'testSkill',
        'SKILL.md',
      );
      const skillContent = await fs.readFile(skillPath, 'utf-8');
      expect(skillContent).toContain('name: testSkill');
      expect(skillContent).toContain('Skill instructions');
    });

    it('should deploy referenced subagents', async () => {
      const subAgentId = SubAgentId.generate();
      const subAgentProps = createTestSubAgentProps({ id: subAgentId });
      const subAgentResult = SubAgent.create(subAgentProps);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;
      await subAgentRepo.save(subAgentResult.value);

      const identityProps = createTestIdentityProps({
        subAgentRefs: [subAgentId],
      });
      const identityResult = Identity.create(identityProps);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      const result = await deployService.deployIdentity(identityResult.value, {
        outputPath: tempDir,
      });

      expect(result.subAgentsDeployed).toBe(1);

      const agentPath = path.join(
        result.deployedPath,
        '.claude',
        'agents',
        'testAgent.md',
      );
      const agentContent = await fs.readFile(agentPath, 'utf-8');
      expect(agentContent).toContain('name: testAgent');
      expect(agentContent).toContain('Agent system prompt');
    });

    it('should throw error if folder exists and overwrite is false', async () => {
      const props = createTestIdentityProps();
      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      // Create the folder first
      const existingPath = path.join(tempDir, 'testIdentity');
      await fs.mkdir(existingPath, { recursive: true });

      await expect(
        deployService.deployIdentity(identityResult.value, {
          outputPath: tempDir,
        }),
      ).rejects.toThrow('Deployment folder already exists');
    });

    it('should overwrite if overwrite is true', async () => {
      const props = createTestIdentityProps();
      const identityResult = Identity.create(props);
      expect(isOk(identityResult)).toBe(true);
      if (!isOk(identityResult)) return;

      // Create the folder first
      const existingPath = path.join(tempDir, 'testIdentity');
      await fs.mkdir(existingPath, { recursive: true });
      await fs.writeFile(path.join(existingPath, 'old.txt'), 'old content');

      const result = await deployService.deployIdentity(identityResult.value, {
        outputPath: tempDir,
        overwrite: true,
      });

      expect(result.deployedPath).toBe(existingPath);
      const claudeMdExists = await fs
        .access(path.join(existingPath, 'CLAUDE.md'))
        .then(() => true)
        .catch(() => false);
      expect(claudeMdExists).toBe(true);
    });
  });

  describe('deployAll', () => {
    it('should deploy all identities', async () => {
      const identity1Props = createTestIdentityProps();
      const name2Result = Name.create('identity2');
      expect(isOk(name2Result)).toBe(true);
      if (!isOk(name2Result)) return;

      const identity2Props = createTestIdentityProps({
        name: name2Result.value,
      });

      const identity1Result = Identity.create(identity1Props);
      const identity2Result = Identity.create(identity2Props);
      expect(isOk(identity1Result) && isOk(identity2Result)).toBe(true);
      if (!isOk(identity1Result) || !isOk(identity2Result)) return;

      await identityRepo.save(identity1Result.value);
      await identityRepo.save(identity2Result.value);

      const result = await deployService.deployAll({ outputPath: tempDir });

      expect(result.totalIdentities).toBe(2);
      expect(result.successfulDeployments).toBe(2);
      expect(result.failedDeployments).toBe(0);
      expect(result.results).toHaveLength(2);
    });

    it('should continue deploying if one fails', async () => {
      const identity1Props = createTestIdentityProps();
      const name2Result = Name.create('identity2');
      expect(isOk(name2Result)).toBe(true);
      if (!isOk(name2Result)) return;

      const identity2Props = createTestIdentityProps({
        name: name2Result.value,
      });

      const identity1Result = Identity.create(identity1Props);
      const identity2Result = Identity.create(identity2Props);
      expect(isOk(identity1Result) && isOk(identity2Result)).toBe(true);
      if (!isOk(identity1Result) || !isOk(identity2Result)) return;

      await identityRepo.save(identity1Result.value);
      await identityRepo.save(identity2Result.value);

      // Create first folder to cause conflict
      await fs.mkdir(path.join(tempDir, 'testIdentity'), { recursive: true });

      const result = await deployService.deployAll({ outputPath: tempDir });

      expect(result.totalIdentities).toBe(2);
      expect(result.successfulDeployments).toBe(1);
      expect(result.failedDeployments).toBe(1);
    });
  });
});
