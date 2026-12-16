import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '@/shared/api/errors';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { useAuth } from '../hooks/useAuth';
import { LoginForm } from './LoginForm';

/** Container: connects LoginForm to the auth facade and routing. */
export function LoginContainer() {
  const { login, loginState, isAuthenticated, signOutReason } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  if (isAuthenticated) return <Navigate to={from} replace />;

  const handleSubmit = async (email: string, password: string) => {
    setError(null);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (e) {
      setError(getErrorMessage(e as FetchBaseQueryError));
    }
  };

  return <LoginForm onSubmit={handleSubmit} isSubmitting={loginState.isLoading} error={error} notice={signOutReason} />;
}
