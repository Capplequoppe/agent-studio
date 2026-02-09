import { Module, type OnModuleInit } from '@nestjs/common';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class
import { ConfigService } from '@nestjs/config';
import { AppConfigModule } from '../config/config.module.js';
import type { RemoteProviderConfigService } from '../config/remote-provider.config.js';
import { PersistenceModule } from '../persistence/persistence.module.js';
import { TaskModule } from '../task/task.module.js';
import { WorkItemTaskBridgeImpl } from './bridge/work-item-task-bridge.impl.js';
import { MarkdownPlanStorage } from './local/markdown-plan-storage.js';
import { ObservabilityModule } from './observability/observability.module.js';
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
import { TemplateRegistry } from './templates/template-registry.js';

/**
 * PlanningModule - Infrastructure module for the Planning bounded context
 *
 * Wires together all planning-related infrastructure services including:
 * - WorkItemTaskBridge for cross-context communication
 * - PlanOrchestratorService for plan operations
 * - MarkdownPlanStorage for local file persistence
 * - PlanSyncService for remote synchronization
 * - Remote providers (GitLab, GitHub) conditionally registered based on config
 */
@Module({
  imports: [
    PersistenceModule,
    TaskModule,
    AppConfigModule,
    ObservabilityModule,
  ],
  providers: [
    // Template registry for markdown template selection
    TemplateRegistry,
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
    // Local markdown storage with template registry
    {
      provide: LOCAL_PLAN_STORAGE,
      useFactory: (templateRegistry: TemplateRegistry) => {
        return new MarkdownPlanStorage(templateRegistry);
      },
      inject: [TemplateRegistry],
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
})
export class PlanningModule implements OnModuleInit {
  constructor(
    private readonly templateRegistry: TemplateRegistry,
    private readonly providerRegistry: RemoteProviderRegistry,
    private readonly remoteProviderConfig: RemoteProviderConfigService,
    private readonly configService: ConfigService,
    private readonly gitlabProvider: GitLabPlanProvider,
    private readonly githubProvider: GitHubPlanProvider,
  ) {}

  /**
   * Initialize module:
   * - Set default template from environment configuration
   * - Register remote providers if configured
   */
  onModuleInit(): void {
    // Configure default template
    const defaultTemplate = this.configService.get<string>(
      'PLAN_TEMPLATE',
      'execution-plan',
    );
    this.templateRegistry.setDefaultTemplate(defaultTemplate);

    // Register GitLab provider if configured
    if (this.remoteProviderConfig.isGitLabConfigured) {
      this.providerRegistry.register(this.gitlabProvider);
    }

    // Register GitHub provider if configured
    if (this.remoteProviderConfig.isGitHubConfigured) {
      this.providerRegistry.register(this.githubProvider);
    }
  }
}
