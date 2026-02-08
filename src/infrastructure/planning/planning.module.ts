import { type DynamicModule, Module, type OnModuleInit } from '@nestjs/common';
import { AppConfigModule } from '../config/config.module.js';
import type { RemoteProviderConfigService } from '../config/remote-provider.config.js';
import { PersistenceModule } from '../persistence/persistence.module.js';
import { TaskModule } from '../task/task.module.js';
import { WorkItemTaskBridgeImpl } from './bridge/work-item-task-bridge.impl.js';
import { MarkdownPlanStorage } from './local/markdown-plan-storage.js';
import { PlanOrchestratorServiceImpl } from './plan-orchestrator.service.impl.js';
import {
  LOCAL_PLAN_STORAGE,
  PLAN_ORCHESTRATOR_SERVICE,
  PLAN_SYNC_SERVICE,
  REMOTE_PROVIDER_REGISTRY,
  WORK_ITEM_TASK_BRIDGE,
} from './planning.constants.js';
import { PlanningEventListener } from './planning-event.listener.js';
import { GitHubPlanProvider } from './remote/github-plan-provider.js';
import { GitLabPlanProvider } from './remote/gitlab-plan-provider.js';
import { RemoteProviderRegistry } from './remote/remote-provider-registry.js';
import { PlanSyncServiceImpl } from './sync/plan-sync.service.impl.js';

/**
 * PlanningModule - Infrastructure module for the Planning bounded context
 *
 * Wires together all planning-related infrastructure services including:
 * - WorkItemTaskBridge for cross-context communication
 * - PlanOrchestratorService for plan operations
 * - MarkdownPlanStorage for local file persistence
 * - PlanSyncService for remote synchronization
 * - Remote providers (GitLab, GitHub) conditionally registered based on config
 *
 * Feature flag: Set PLANNING_ENABLED=false to disable this module entirely
 */
@Module({})
export class PlanningModule implements OnModuleInit {
  constructor(
    private readonly providerRegistry: RemoteProviderRegistry,
    private readonly configService: RemoteProviderConfigService,
    private readonly gitlabProvider: GitLabPlanProvider,
    private readonly githubProvider: GitHubPlanProvider,
  ) {}

  /**
   * Register remote providers with the registry on module initialization
   * Providers are only registered if their respective tokens are configured
   */
  onModuleInit(): void {
    // Register GitLab provider if configured
    if (this.configService.isGitLabConfigured) {
      this.providerRegistry.register(this.gitlabProvider);
    }

    // Register GitHub provider if configured
    if (this.configService.isGitHubConfigured) {
      this.providerRegistry.register(this.githubProvider);
    }
  }

  /**
   * Static factory method to conditionally load the PlanningModule
   * based on PLANNING_ENABLED environment variable (default: true)
   */
  static forRoot(): DynamicModule {
    const isEnabled =
      process.env.PLANNING_ENABLED !== 'false' &&
      process.env.PLANNING_ENABLED !== '0';

    if (!isEnabled) {
      // Return empty module when feature is disabled
      return {
        module: PlanningModule,
        providers: [],
        exports: [],
      };
    }

    // Return fully configured module when feature is enabled
    return {
      module: PlanningModule,
      imports: [PersistenceModule, TaskModule, AppConfigModule],
      providers: [
        // Bridge for cross-context communication (Planning <-> Task)
        {
          provide: WORK_ITEM_TASK_BRIDGE,
          useClass: WorkItemTaskBridgeImpl,
        },
        // Orchestrator for plan operations
        {
          provide: PLAN_ORCHESTRATOR_SERVICE,
          useClass: PlanOrchestratorServiceImpl,
        },
        // Local markdown storage
        {
          provide: LOCAL_PLAN_STORAGE,
          useClass: MarkdownPlanStorage,
        },
        // Sync service for remote synchronization
        {
          provide: PLAN_SYNC_SERVICE,
          useClass: PlanSyncServiceImpl,
        },
        // Remote provider registry
        {
          provide: REMOTE_PROVIDER_REGISTRY,
          useClass: RemoteProviderRegistry,
        },
        // Remote providers (registered conditionally via onModuleInit)
        GitLabPlanProvider,
        GitHubPlanProvider,
        // Event listener for task completion/failure events
        PlanningEventListener,
      ],
      exports: [
        PLAN_ORCHESTRATOR_SERVICE,
        LOCAL_PLAN_STORAGE,
        PLAN_SYNC_SERVICE,
        REMOTE_PROVIDER_REGISTRY,
      ],
    };
  }
}
