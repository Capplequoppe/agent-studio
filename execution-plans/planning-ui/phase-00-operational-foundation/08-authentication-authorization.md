# Task 0.8: Authentication & Authorization Strategy

## Status
✅ **DECISION MADE: JWT with Backend Auth Endpoints (Option 1)**

**Date:** 2026-02-09
**Decided By:** Stakeholder
**Rationale:** Full control, simple implementation for MVP, works offline, easy to add OAuth later

## Description

Define and implement authentication and authorization strategy for the Planning UI application. This addresses **Critical Finding C-18** (Missing Authentication Strategy) and ensures only authorized users can access the application and perform actions based on their role.

Authentication & authorization includes:
- **Authentication:** Verify user identity (login/logout)
- **Authorization:** Verify user permissions (RBAC - Role-Based Access Control)
- **Protected Routes:** Redirect unauthenticated users to login
- **Token Management:** Store and refresh JWT tokens securely
- **API Client Integration:** Attach auth tokens to API requests

## Acceptance Criteria

- [ ] Authentication provider decision documented (JWT, OAuth, or session-based)
- [ ] Auth context provider created with login/logout/user state
- [ ] Protected route component created (redirects to login if unauthenticated)
- [ ] Token storage strategy implemented (httpOnly cookies or localStorage with XSS protection)
- [ ] Token refresh mechanism implemented (before token expiry)
- [ ] API client configured to attach auth tokens to requests
- [ ] Login page created with form validation
- [ ] Logout functionality implemented (clears token and redirects)
- [ ] RBAC permissions defined (Admin, Editor, Viewer roles)
- [ ] Permission checking utilities created (can('edit:plan'))
- [ ] Integration tests for auth flows (login, logout, token refresh, protected routes)

## Decision Required

**Choose authentication provider before implementation:**

### Option 1: JWT with Backend Auth Endpoints
- Backend provides `/auth/login` and `/auth/refresh` endpoints
- Frontend stores JWT in httpOnly cookie or localStorage
- Token refresh handled by frontend (before expiry)

**Pros:** Full control, works offline, simple implementation
**Cons:** Requires backend auth endpoints, manual token refresh logic

### Option 2: OAuth (Google, GitHub, GitLab)
- Use OAuth provider for authentication
- Backend validates OAuth tokens
- Frontend redirects to OAuth provider for login

**Pros:** No password management, trusted providers, built-in MFA
**Cons:** Requires internet connection, user must trust third-party

### Option 3: Session-Based (Cookies)
- Backend creates session on login, stores in database
- Frontend receives session cookie (httpOnly, secure)
- Backend validates session on each request

**Pros:** Simple, no token management in frontend, easy logout
**Cons:** Requires backend session storage, CSRF protection needed

## ✅ FINAL DECISION: JWT with Backend Auth Endpoints (Option 1)

**Status:** APPROVED
**Date:** 2026-02-09
**Decided By:** Stakeholder

**Implementation Approach:**
- ✅ Backend provides `POST /auth/login` and `POST /auth/refresh` endpoints
- ✅ Frontend stores JWT in localStorage (with strict CSP for XSS protection)
- ✅ Token refresh handled by frontend (5 minutes before expiry)
- ✅ API client attaches Bearer token to all requests
- ✅ RBAC with Admin/Editor/Viewer roles

**Migration Path:** OAuth can be added later without changing component interfaces (same `useAuth` hook).

## Implementation Steps

### 1. Install Auth Dependencies

```bash
cd frontend
pnpm add jwt-decode
pnpm add -D @types/jwt-decode
```

### 2. Create Auth Context

Create `frontend/src/contexts/AuthContext.tsx`:

```typescript
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';
import { planningClient } from '../api/planning-client';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'viewer';
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from token on mount
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      try {
        const decoded = jwtDecode<User & { exp: number }>(token);
        // Check if token is expired
        if (decoded.exp * 1000 > Date.now()) {
          setUser({
            id: decoded.id,
            email: decoded.email,
            name: decoded.name,
            role: decoded.role,
          });
        } else {
          localStorage.removeItem('auth_token');
        }
      } catch {
        localStorage.removeItem('auth_token');
      }
    }
    setIsLoading(false);
  }, []);

  // Set up token refresh
  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem('auth_token');
    if (!token) return;

    const decoded = jwtDecode<{ exp: number }>(token);
    const expiresIn = decoded.exp * 1000 - Date.now();

    // Refresh token 5 minutes before expiry
    const refreshTime = expiresIn - 5 * 60 * 1000;

    if (refreshTime > 0) {
      const timeout = setTimeout(async () => {
        try {
          const response = await planningClient.post<{ token: string }>('/auth/refresh');
          localStorage.setItem('auth_token', response.data.token);
        } catch {
          logout();
        }
      }, refreshTime);

      return () => clearTimeout(timeout);
    }
  }, [user]);

  const login = async (email: string, password: string) => {
    const response = await planningClient.post<{ token: string; user: User }>(
      '/auth/login',
      { email, password }
    );

    localStorage.setItem('auth_token', response.data.token);
    setUser(response.data.user);
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
```

### 3. Configure API Client to Attach Tokens

Update `frontend/src/api/planning-client.ts`:

```typescript
import axios from 'axios';
import { env } from '../config/env';

export const planningClient = axios.create({
  baseURL: env.api.baseUrl,
  timeout: 30000,
});

// Attach auth token to all requests
planningClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 (Unauthorized) responses
planningClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, redirect to login
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

### 4. Create Protected Route Component

Create `frontend/src/components/ProtectedRoute.tsx`:

```typescript
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';

interface Props {
  children: React.ReactNode;
  requiredRole?: 'admin' | 'editor' | 'viewer';
}

export function ProtectedRoute({ children, requiredRole }: Props) {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check role if required
  if (requiredRole) {
    const roleHierarchy = { admin: 3, editor: 2, viewer: 1 };
    const userRoleLevel = roleHierarchy[user!.role];
    const requiredRoleLevel = roleHierarchy[requiredRole];

    if (userRoleLevel < requiredRoleLevel) {
      return <Navigate to="/forbidden" replace />;
    }
  }

  return <>{children}</>;
}
```

### 5. Create Login Page

Create `frontend/src/pages/LoginPage.tsx`:

```typescript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/plans');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <h1>Planning UI - Login</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <div className="error">{error}</div>}

        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
}
```

### 6. Update App Routes with Protected Routes

Update `frontend/src/App.tsx`:

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
// ... other imports

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Protected routes */}
          <Route
            path="/plans"
            element={
              <ProtectedRoute>
                <PlansPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/plans/:id"
            element={
              <ProtectedRoute>
                <PlanDetailPage />
              </ProtectedRoute>
            }
          />

          {/* Admin-only route */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminPage />
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Navigate to="/plans" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
```

### 7. Define RBAC Permissions

Create `frontend/src/utils/permissions.ts`:

```typescript
type Role = 'admin' | 'editor' | 'viewer';

type Permission =
  | 'create:plan'
  | 'edit:plan'
  | 'delete:plan'
  | 'create:epic'
  | 'edit:epic'
  | 'delete:epic'
  | 'create:work-item'
  | 'edit:work-item'
  | 'delete:work-item'
  | 'sync:plan';

/**
 * Role-based permissions matrix
 */
const rolePermissions: Record<Role, Permission[]> = {
  admin: [
    'create:plan',
    'edit:plan',
    'delete:plan',
    'create:epic',
    'edit:epic',
    'delete:epic',
    'create:work-item',
    'edit:work-item',
    'delete:work-item',
    'sync:plan',
  ],
  editor: [
    'create:plan',
    'edit:plan',
    'create:epic',
    'edit:epic',
    'create:work-item',
    'edit:work-item',
    'sync:plan',
  ],
  viewer: [], // No write permissions
};

/**
 * Check if user has permission
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}

/**
 * Hook to check permissions in components
 */
import { useAuth } from '../contexts/AuthContext';

export function usePermission(permission: Permission): boolean {
  const { user } = useAuth();
  if (!user) return false;
  return hasPermission(user.role, permission);
}
```

### 8. Use Permissions in Components

Example:

```typescript
import { usePermission } from '../utils/permissions';

function PlanActions({ planId }: { planId: string }) {
  const canEdit = usePermission('edit:plan');
  const canDelete = usePermission('delete:plan');

  return (
    <div>
      {canEdit && <button>Edit Plan</button>}
      {canDelete && <button>Delete Plan</button>}
    </div>
  );
}
```

### 9. Add Logout Functionality

Create `frontend/src/components/Header.tsx`:

```typescript
import { useAuth } from '../contexts/AuthContext';

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header>
      <h1>Planning UI</h1>
      {user && (
        <div>
          <span>{user.name} ({user.role})</span>
          <button onClick={logout}>Logout</button>
        </div>
      )}
    </header>
  );
}
```

## Additional Notes

### Token Storage Security

**localStorage vs httpOnly Cookies:**

- **localStorage:** Vulnerable to XSS, but simpler to implement
- **httpOnly Cookies:** Not accessible by JavaScript, more secure

**Recommendation for MVP:** Use localStorage with strict CSP headers (implemented in Task 0.4) to prevent XSS.

**Post-MVP:** Migrate to httpOnly cookies for enhanced security.

### OAuth Integration (Post-MVP)

If OAuth is needed later:

1. Install OAuth library: `pnpm add @auth0/auth0-react` or similar
2. Replace `AuthProvider` with OAuth provider
3. Update backend to validate OAuth tokens
4. No changes needed in components (same `useAuth` hook interface)

### Backend Requirements

This task assumes backend provides:

- `POST /auth/login` - Returns JWT token and user object
- `POST /auth/refresh` - Returns new JWT token
- `POST /auth/logout` - Invalidates token (optional for JWT)

If backend doesn't exist, this task is blocked.

## Test Cases

### Login Flow
1. Navigate to `/plans` without being logged in
2. Verify redirect to `/login`
3. Enter valid email and password
4. Click "Login"
5. Verify redirect to `/plans`
6. Verify user name and role displayed in header

### Login with Invalid Credentials
1. Navigate to `/login`
2. Enter invalid email/password
3. Click "Login"
4. Verify error message displayed
5. Verify still on `/login` page

### Protected Route Access
1. Log in as viewer
2. Navigate to `/plans`
3. Verify plans page loads
4. Navigate to `/admin`
5. Verify redirect to `/forbidden` (viewer cannot access admin routes)

### Token Refresh
1. Log in with short-lived token (e.g., 10 minutes)
2. Wait 5 minutes
3. Verify token refresh happens automatically
4. Verify no logout or redirect
5. Verify API requests still work

### Logout Flow
1. Log in
2. Click "Logout" button
3. Verify redirect to `/login`
4. Verify token removed from localStorage
5. Navigate to `/plans`
6. Verify redirect to `/login` (no longer authenticated)

### Permission Checking
1. Log in as editor
2. Navigate to plan detail page
3. Verify "Edit Plan" button is visible
4. Verify "Delete Plan" button is NOT visible (editor cannot delete)

## How It Contributes to the Overall Execution Plan

This task establishes **security foundation** that ensures:
- **Access Control:** Only authenticated users can access the app
- **Role-Based Permissions:** Users can only perform actions they're authorized for
- **Token Management:** Secure storage and automatic refresh of auth tokens
- **User Experience:** Seamless login/logout with protected routes

**Unblocks:**
- All implementation phases (all features require authentication)
- Production launch (cannot deploy without authentication)

## How It Applies DDD, Clean Architecture, Clean Code and SOLID Principles

### Clean Architecture
- **Infrastructure Concern:** Authentication is an outer-layer infrastructure concern
- **Dependency Rule:** Core domain logic never imports auth context; only UI components check permissions

### SOLID Principles
- **Single Responsibility Principle:** Auth context handles authentication, permissions utility handles authorization
- **Open/Closed Principle:** New roles can be added without modifying existing permission checks

### Clean Code
- **Explicit Over Implicit:** Permissions are explicitly checked (`canEdit`, `canDelete`)
- **Fail Securely:** Protected routes redirect to login, not render empty state
- **Single Source of Truth:** Auth context is the single source of truth for user state
