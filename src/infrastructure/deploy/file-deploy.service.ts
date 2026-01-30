import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type {
  DeployAllResult,
  DeployOptions,
  DeployResult,
  DeployService,
} from '../../application/deploy/deploy.service.js';
import type { Identity } from '../../domain/identity/identity.aggregate.js';
import type { IdentityRepository } from '../../domain/identity/identity.repository.js';
import type { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import type { SkillRepository } from '../../domain/skill/skill.repository.js';
import type { SubAgentRepository } from '../../domain/subagent/subagent.repository.js';
import {
  type ClaudeCodeHooksConfig,
  getIdentityFolderName,
  getSkillFilePath,
  getSubAgentFilePath,
  serializeHooksToJson,
  serializeIdentityToClaudeMd,
  serializeSkillToMarkdown,
  serializeSubAgentToMarkdown,
} from './serializers/index.js';

export class FileDeployService implements DeployService {
  constructor(
    private readonly identityRepository: IdentityRepository,
    private readonly skillRepository: SkillRepository,
    private readonly subAgentRepository: SubAgentRepository,
  ) {}

  async deployIdentity(
    identity: Identity,
    options: DeployOptions,
  ): Promise<DeployResult> {
    const folderName = getIdentityFolderName(identity);
    const identityPath = path.join(options.outputPath, folderName);

    // Check if folder exists
    if (!options.overwrite) {
      const exists = await this.pathExists(identityPath);
      if (exists) {
        throw new Error(
          `Deployment folder already exists: ${identityPath}. Use overwrite: true to replace.`,
        );
      }
    }

    // Create directory structure
    await fs.mkdir(identityPath, { recursive: true });
    await fs.mkdir(path.join(identityPath, '.claude', 'skills'), {
      recursive: true,
    });
    await fs.mkdir(path.join(identityPath, '.claude', 'agents'), {
      recursive: true,
    });

    // Write CLAUDE.md
    const claudeMdContent = serializeIdentityToClaudeMd(identity);
    await fs.writeFile(
      path.join(identityPath, 'CLAUDE.md'),
      claudeMdContent,
      'utf-8',
    );

    // Deploy skills
    let skillsDeployed = 0;
    for (const skillRef of identity.skillRefs) {
      const skill = await this.skillRepository.findById(skillRef);
      if (skill) {
        const skillContent = serializeSkillToMarkdown(skill);
        const skillPath = path.join(
          identityPath,
          '.claude',
          'skills',
          getSkillFilePath(skill),
        );
        await fs.mkdir(path.dirname(skillPath), { recursive: true });
        await fs.writeFile(skillPath, skillContent, 'utf-8');
        skillsDeployed++;
      }
    }

    // Deploy subagents
    let subAgentsDeployed = 0;
    for (const subAgentRef of identity.subAgentRefs) {
      const subAgent = await this.subAgentRepository.findById(subAgentRef);
      if (subAgent) {
        const subAgentContent = serializeSubAgentToMarkdown(subAgent);
        const subAgentPath = path.join(
          identityPath,
          '.claude',
          'agents',
          getSubAgentFilePath(subAgent),
        );
        await fs.writeFile(subAgentPath, subAgentContent, 'utf-8');
        subAgentsDeployed++;

        // Also deploy any skills referenced by the subagent
        for (const skillRef of subAgent.skillRefs) {
          const skill = await this.skillRepository.findById(skillRef);
          if (skill) {
            const skillContent = serializeSkillToMarkdown(skill);
            const skillPath = path.join(
              identityPath,
              '.claude',
              'skills',
              getSkillFilePath(skill),
            );
            // Check if already deployed
            const skillExists = await this.pathExists(skillPath);
            if (!skillExists) {
              await fs.mkdir(path.dirname(skillPath), { recursive: true });
              await fs.writeFile(skillPath, skillContent, 'utf-8');
              skillsDeployed++;
            }
          }
        }
      }
    }

    // Collect all hooks and write settings.json
    let hooksDeployed = 0;
    const allHooksConfig = await this.collectAllHooks(identity);
    if (allHooksConfig.hooks && Object.keys(allHooksConfig.hooks).length > 0) {
      const settingsPath = path.join(identityPath, '.claude', 'settings.json');
      await fs.writeFile(
        settingsPath,
        JSON.stringify(allHooksConfig, null, 2),
        'utf-8',
      );
      hooksDeployed = Object.values(allHooksConfig.hooks).reduce(
        (sum, matchers) => sum + matchers.length,
        0,
      );
    }

    return {
      identityId: identity.id.value,
      identityName: identity.name.value,
      deployedPath: identityPath,
      skillsDeployed,
      subAgentsDeployed,
      hooksDeployed,
    };
  }

  async deployIdentityById(
    identityId: IdentityId,
    options: DeployOptions,
  ): Promise<DeployResult> {
    const identity = await this.identityRepository.findById(identityId);
    if (!identity) {
      throw new Error(`Identity not found: ${identityId.value}`);
    }
    return this.deployIdentity(identity, options);
  }

  async deployAll(options: DeployOptions): Promise<DeployAllResult> {
    const identities = await this.identityRepository.findAll();
    const results: DeployResult[] = [];
    let successfulDeployments = 0;
    let failedDeployments = 0;

    for (const identity of identities) {
      try {
        const result = await this.deployIdentity(identity, options);
        results.push(result);
        successfulDeployments++;
      } catch {
        failedDeployments++;
      }
    }

    return {
      results,
      totalIdentities: identities.length,
      successfulDeployments,
      failedDeployments,
    };
  }

  private async collectAllHooks(
    identity: Identity,
  ): Promise<ClaudeCodeHooksConfig> {
    const allHooksConfig: ClaudeCodeHooksConfig = { hooks: {} };

    // Collect hooks from subagents (hooks defined in subagent frontmatter
    // are scoped to the subagent, but we can also collect them for
    // project-level settings if needed)
    for (const subAgentRef of identity.subAgentRefs) {
      const subAgent = await this.subAgentRepository.findById(subAgentRef);
      if (subAgent && subAgent.hooks.length > 0) {
        const subAgentHooks = serializeHooksToJson([...subAgent.hooks]);
        this.mergeHooksConfig(allHooksConfig, subAgentHooks);
      }
    }

    // Collect hooks from skills
    for (const skillRef of identity.skillRefs) {
      const skill = await this.skillRepository.findById(skillRef);
      if (skill && skill.hooks.length > 0) {
        const skillHooks = serializeHooksToJson([...skill.hooks]);
        this.mergeHooksConfig(allHooksConfig, skillHooks);
      }
    }

    return allHooksConfig;
  }

  private mergeHooksConfig(
    target: ClaudeCodeHooksConfig,
    source: ClaudeCodeHooksConfig,
  ): void {
    if (!source.hooks) return;

    for (const [eventName, matchers] of Object.entries(source.hooks)) {
      if (!target.hooks) {
        target.hooks = {};
      }
      if (!target.hooks[eventName]) {
        target.hooks[eventName] = [];
      }
      target.hooks[eventName].push(...matchers);
    }
  }

  private async pathExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}
