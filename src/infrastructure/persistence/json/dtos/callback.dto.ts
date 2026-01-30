export interface WebhookConfigDto {
  url: string;
  method: string;
  headers: Record<string, string>;
  retryCount: number;
  timeoutMs: number;
  includeResult: boolean;
}

export interface ReportToConfigDto {
  targetIdentityId: string;
  taskTitle: string;
  taskPromptTemplate: string;
  priority: number;
}

export interface CallbackDto {
  id: string;
  type: string;
  webhookConfig: WebhookConfigDto | null;
  reportToConfig: ReportToConfigDto | null;
  triggerOnSuccess: boolean;
  triggerOnFailure: boolean;
}
