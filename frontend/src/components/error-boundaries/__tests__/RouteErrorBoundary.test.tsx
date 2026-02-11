import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouteErrorBoundary } from '../RouteErrorBoundary';

// Component that throws error for testing
function ThrowError({ error }: { error: Error }): never {
  throw error;
}

describe('RouteErrorBoundary', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    // Mock window.location.reload
    // biome-ignore lint/suspicious/noExplicitAny: Required for test setup to bypass readonly
    delete (window as any).location;
    // biome-ignore lint/suspicious/noExplicitAny: Required for test setup to bypass readonly
    (window as any).location = { ...originalLocation, reload: vi.fn() };

    // Suppress console.error for expected errors
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // biome-ignore lint/suspicious/noExplicitAny: Required for test cleanup to bypass readonly
    delete (window as any).location;
    // biome-ignore lint/suspicious/noExplicitAny: Required for test cleanup to bypass readonly
    (window as any).location = originalLocation;
    vi.restoreAllMocks();
  });

  describe('Error from Error object', () => {
    it('renders error message from Error instance', async () => {
      const testError = new Error('Test error message');

      const router = createMemoryRouter(
        [
          {
            path: '/',
            element: <ThrowError error={testError} />,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      await waitFor(() => {
        expect(screen.getByText('Test error message')).toBeInTheDocument();
      });

      expect(
        screen.getByText(/this page encountered an error/i),
      ).toBeInTheDocument();
    });
  });

  describe('Error from route response', () => {
    it('renders 404 error from route response', async () => {
      const router = createMemoryRouter(
        [
          {
            path: '/',
            loader: () => {
              throw new Response('Not Found', {
                status: 404,
                statusText: 'Not Found',
              });
            },
            element: <div>Home</div>,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      await waitFor(() => {
        expect(screen.getByText(/error 404/i)).toBeInTheDocument();
      });

      expect(screen.getByText('Not Found')).toBeInTheDocument();
    });

    it('renders 500 error from route response', async () => {
      const router = createMemoryRouter(
        [
          {
            path: '/',
            loader: () => {
              throw new Response('Internal Server Error', {
                status: 500,
                statusText: 'Internal Server Error',
              });
            },
            element: <div>Home</div>,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      await waitFor(() => {
        expect(screen.getByText(/error 500/i)).toBeInTheDocument();
      });

      expect(screen.getByText('Internal Server Error')).toBeInTheDocument();
    });
  });

  describe('Action buttons', () => {
    it('renders reload page button', async () => {
      const testError = new Error('Test error');

      const router = createMemoryRouter(
        [
          {
            path: '/',
            element: <ThrowError error={testError} />,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /reload page/i }),
        ).toBeInTheDocument();
      });
    });

    it('reloads page when reload button is clicked', async () => {
      const user = userEvent.setup();
      const testError = new Error('Test error');

      const router = createMemoryRouter(
        [
          {
            path: '/',
            element: <ThrowError error={testError} />,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      const reloadButton = await waitFor(() =>
        screen.getByRole('button', { name: /reload page/i }),
      );

      await user.click(reloadButton);

      expect(window.location.reload).toHaveBeenCalledTimes(1);
    });

    it('renders go home link', async () => {
      const testError = new Error('Test error');

      const router = createMemoryRouter(
        [
          {
            path: '/',
            element: <ThrowError error={testError} />,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      const homeLink = await waitFor(() =>
        screen.getByRole('link', { name: /go home/i }),
      );

      expect(homeLink).toBeInTheDocument();
      expect(homeLink).toHaveAttribute('href', '/');
    });
  });

  describe('Accessibility', () => {
    it('has proper heading structure', async () => {
      const testError = new Error('Test error');

      const router = createMemoryRouter(
        [
          {
            path: '/',
            element: <ThrowError error={testError} />,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      await waitFor(() => {
        const heading = screen.getByRole('heading', { level: 2 });
        expect(heading).toBeInTheDocument();
      });
    });

    it('has accessible button labels', async () => {
      const testError = new Error('Test error');

      const router = createMemoryRouter(
        [
          {
            path: '/',
            element: <ThrowError error={testError} />,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /reload page/i }),
        ).toBeInTheDocument();
      });

      expect(
        screen.getByRole('link', { name: /go home/i }),
      ).toBeInTheDocument();
    });

    it('error icon has accessible title', async () => {
      const testError = new Error('Test error');

      const router = createMemoryRouter(
        [
          {
            path: '/',
            element: <ThrowError error={testError} />,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/'],
        },
      );

      render(<RouterProvider router={router} />);

      await waitFor(() => {
        expect(screen.getByTitle('Error icon')).toBeInTheDocument();
      });
    });
  });
});
