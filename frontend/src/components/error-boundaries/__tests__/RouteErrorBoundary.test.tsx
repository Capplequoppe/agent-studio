import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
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
    (window as unknown as { location: unknown }).location = undefined;
    (window as unknown as { location: typeof originalLocation }).location = {
      ...originalLocation,
      reload: vi.fn(),
    };

    // Suppress console.error for expected errors
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restore original window.location
    (window as unknown as { location: unknown }).location = undefined;
    (window as unknown as { location: typeof originalLocation }).location =
      originalLocation;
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
    it('renders 404 error from route response - routes to NotFoundPage', async () => {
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
        expect(screen.getByText('Page Not Found')).toBeInTheDocument();
      });

      expect(
        screen.getByText(
          /the page you're looking for doesn't exist or has been moved/i,
        ),
      ).toBeInTheDocument();
    });

    it('renders 404 error from plan route - routes to PlanNotFoundPage', async () => {
      const router = createMemoryRouter(
        [
          {
            path: '/plans/:id',
            loader: () => {
              throw new Response('Not Found', {
                status: 404,
                statusText: 'Not Found',
              });
            },
            element: <div>Plan</div>,
            errorElement: <RouteErrorBoundary />,
          },
        ],
        {
          initialEntries: ['/plans/123'],
        },
      );

      render(<RouterProvider router={router} />);

      await waitFor(() => {
        expect(screen.getByText('Plan Not Found')).toBeInTheDocument();
      });

      expect(
        screen.getByText(/this plan doesn't exist or has been deleted/i),
      ).toBeInTheDocument();
    });

    it('renders 403 error from route response - routes to ForbiddenPage', async () => {
      const router = createMemoryRouter(
        [
          {
            path: '/',
            loader: () => {
              throw new Response('Forbidden', {
                status: 403,
                statusText: 'Forbidden',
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
        expect(screen.getByText('Access Denied')).toBeInTheDocument();
      });

      expect(
        screen.getByText(/you don't have permission to access this resource/i),
      ).toBeInTheDocument();
    });

    it('renders 500 error from route response - routes to ServerErrorPage', async () => {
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
        expect(screen.getByText('Server Error')).toBeInTheDocument();
      });

      expect(
        screen.getByText(/something went wrong on our end/i),
      ).toBeInTheDocument();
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
        // Generic error fallback uses h2, specific error pages use h1
        const heading = screen.getByRole('heading');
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
