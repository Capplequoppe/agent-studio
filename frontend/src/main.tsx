import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { RootErrorBoundary } from './components/error-boundaries';
import { validateEnv } from './config/env';
import { AuthProvider } from './contexts/AuthContext';
import { queryClient } from './lib/react-query';
import { initSentry } from './lib/sentry';
import { initWebVitals } from './lib/web-vitals';
import './index.css';

// Initialize observability
validateEnv();
initSentry();
initWebVitals();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <RootErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AuthProvider>
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </RootErrorBoundary>
  </StrictMode>,
);
