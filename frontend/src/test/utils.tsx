import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type RenderOptions, render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';

/**
 * Custom render with providers (React Query + Router)
 */
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>{children}</BrowserRouter>
      </QueryClientProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...options });
}

/**
 * Mock factories for domain entities
 */
export const mockIdentity = (overrides = {}) => ({
  id: '1',
  name: 'Test Identity',
  description: 'Test Description',
  model: 'claude-3-5-sonnet-20241022',
  systemPrompt: 'You are a helpful assistant',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const mockSkill = (overrides = {}) => ({
  id: '1',
  name: 'test-skill',
  description: 'Test Skill Description',
  prompt: 'Test prompt',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const mockSubAgent = (overrides = {}) => ({
  id: '1',
  name: 'test-subagent',
  description: 'Test SubAgent Description',
  model: 'claude-3-5-sonnet-20241022',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const mockTask = (overrides = {}) => ({
  id: '1',
  title: 'Test Task',
  description: 'Test Task Description',
  status: 'pending' as const,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const mockSession = (overrides = {}) => ({
  id: '1',
  identityId: '1',
  title: 'Test Session',
  status: 'active' as const,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

// Re-export testing library utilities
export * from '@testing-library/react';
export { default as userEvent } from '@testing-library/user-event';
