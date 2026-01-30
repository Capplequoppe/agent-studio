import type { Identity } from '../../domain/identity/identity.aggregate.js';
import type { IdentityId } from '../../domain/identity/value-objects/identity-id.js';

export interface DeployResult {
  identityId: string;
  identityName: string;
  deployedPath: string;
  skillsDeployed: number;
  subAgentsDeployed: number;
  hooksDeployed: number;
}

export interface DeployAllResult {
  results: DeployResult[];
  totalIdentities: number;
  successfulDeployments: number;
  failedDeployments: number;
}

export interface DeployOptions {
  outputPath: string;
  overwrite?: boolean;
}

export interface DeployService {
  /**
   * Deploy a single identity to the specified output path.
   * Creates a folder for the identity with:
   * - CLAUDE.md (identity content)
   * - .claude/skills/ (skill files)
   * - .claude/agents/ (subagent files)
   * - .claude/settings.json (hooks configuration)
   */
  deployIdentity(
    identity: Identity,
    options: DeployOptions,
  ): Promise<DeployResult>;

  /**
   * Deploy an identity by its ID.
   */
  deployIdentityById(
    identityId: IdentityId,
    options: DeployOptions,
  ): Promise<DeployResult>;

  /**
   * Deploy all identities to the specified output path.
   * Each identity gets its own folder.
   */
  deployAll(options: DeployOptions): Promise<DeployAllResult>;
}
