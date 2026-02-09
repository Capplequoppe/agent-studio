import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import type {
  CreateIdentityRequest,
  CreateSkillRequest,
  CreateSubAgentRequest,
  CreateTaskRequest,
  IdentityDto,
  SendMessageResult,
  SessionDto,
  SessionMessageDto,
  SkillDto,
  SubAgentDto,
  TaskDto,
  TaskExecutionResult,
  TaskStatus,
  UpdateTaskRequest,
} from '../types';

export const api = axios.create({
  baseURL: env.api.baseUrl,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add correlation ID to all requests
api.interceptors.request.use((config) => {
  const correlationId = uuidv4();
  config.headers['X-Correlation-ID'] = correlationId;
  logger.setCorrelationId(correlationId);
  return config;
});

// Attach auth token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Log errors with correlation ID and handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    logger.error('API request failed', error, {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
    });

    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      // Only redirect if not already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  },
);

// Identities
export const identitiesApi = {
  getAll: async (): Promise<IdentityDto[]> => {
    const { data } = await api.get<IdentityDto[]>('/identities');
    return data;
  },

  getById: async (id: string): Promise<IdentityDto> => {
    const { data } = await api.get<IdentityDto>(`/identities/${id}`);
    return data;
  },

  create: async (identity: CreateIdentityRequest): Promise<IdentityDto> => {
    const { data } = await api.post<IdentityDto>('/identities', identity);
    return data;
  },

  update: async (
    id: string,
    identity: Partial<CreateIdentityRequest>,
  ): Promise<IdentityDto> => {
    const { data } = await api.put<IdentityDto>(`/identities/${id}`, identity);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/identities/${id}`);
  },
};

// Skills
export const skillsApi = {
  getAll: async (): Promise<SkillDto[]> => {
    const { data } = await api.get<SkillDto[]>('/skills');
    return data;
  },

  getById: async (id: string): Promise<SkillDto> => {
    const { data } = await api.get<SkillDto>(`/skills/${id}`);
    return data;
  },

  create: async (skill: CreateSkillRequest): Promise<SkillDto> => {
    const { data } = await api.post<SkillDto>('/skills', skill);
    return data;
  },

  update: async (
    id: string,
    skill: Partial<CreateSkillRequest>,
  ): Promise<SkillDto> => {
    const { data } = await api.put<SkillDto>(`/skills/${id}`, skill);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/skills/${id}`);
  },
};

// SubAgents
export const subAgentsApi = {
  getAll: async (): Promise<SubAgentDto[]> => {
    const { data } = await api.get<SubAgentDto[]>('/subagents');
    return data;
  },

  getById: async (id: string): Promise<SubAgentDto> => {
    const { data } = await api.get<SubAgentDto>(`/subagents/${id}`);
    return data;
  },

  create: async (subAgent: CreateSubAgentRequest): Promise<SubAgentDto> => {
    const { data } = await api.post<SubAgentDto>('/subagents', subAgent);
    return data;
  },

  update: async (
    id: string,
    subAgent: Partial<CreateSubAgentRequest>,
  ): Promise<SubAgentDto> => {
    const { data } = await api.put<SubAgentDto>(`/subagents/${id}`, subAgent);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/subagents/${id}`);
  },
};

// Tasks
export const tasksApi = {
  getAll: async (filters?: {
    identityId?: string;
    status?: TaskStatus;
  }): Promise<TaskDto[]> => {
    const params = new URLSearchParams();
    if (filters?.identityId) params.set('identityId', filters.identityId);
    if (filters?.status) params.set('status', filters.status);
    const query = params.toString();
    const { data } = await api.get<TaskDto[]>(
      `/tasks${query ? `?${query}` : ''}`,
    );
    return data;
  },

  getById: async (id: string): Promise<TaskDto> => {
    const { data } = await api.get<TaskDto>(`/tasks/${id}`);
    return data;
  },

  create: async (task: CreateTaskRequest): Promise<TaskDto> => {
    const { data } = await api.post<TaskDto>('/tasks', task);
    return data;
  },

  update: async (id: string, task: UpdateTaskRequest): Promise<TaskDto> => {
    const { data } = await api.put<TaskDto>(`/tasks/${id}`, task);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/tasks/${id}`);
  },

  start: async (id: string): Promise<TaskExecutionResult> => {
    const { data } = await api.post<TaskExecutionResult>(`/tasks/${id}/start`);
    return data;
  },

  cancel: async (id: string): Promise<TaskDto> => {
    const { data } = await api.post<TaskDto>(`/tasks/${id}/cancel`);
    return data;
  },
};

// Sessions
export const sessionsApi = {
  getAll: async (identityId?: string): Promise<SessionDto[]> => {
    const query = identityId ? `?identityId=${identityId}` : '';
    const { data } = await api.get<SessionDto[]>(`/sessions${query}`);
    return data;
  },

  getActive: async (): Promise<SessionDto[]> => {
    const { data } = await api.get<SessionDto[]>('/sessions/active');
    return data;
  },

  getById: async (id: string): Promise<SessionDto> => {
    const { data } = await api.get<SessionDto>(`/sessions/${id}`);
    return data;
  },

  stop: async (id: string): Promise<SessionDto> => {
    const { data } = await api.post<SessionDto>(`/sessions/${id}/stop`);
    return data;
  },

  sendMessage: async (
    id: string,
    message: string,
  ): Promise<SendMessageResult> => {
    const { data } = await api.post<SendMessageResult>(
      `/sessions/${id}/message`,
      { message },
    );
    return data;
  },

  getHistory: async (id: string): Promise<SessionMessageDto[]> => {
    const { data } = await api.get<SessionMessageDto[]>(
      `/sessions/${id}/history`,
    );
    return data;
  },

  // Returns EventSource URL for SSE streaming
  getMessagesStreamUrl: (id: string): string => {
    return `${env.api.baseUrl}/sessions/${id}/messages`;
  },
};
