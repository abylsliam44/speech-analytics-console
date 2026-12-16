import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { useLoginMutation } from '../api/authApi';
import { loggedOut, selectCurrentUser, selectIsAuthenticated, selectSignOutReason } from '../model/authSlice';

/** Facade hook: components use auth without knowing about slices or endpoints. */
export function useAuth() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const signOutReason = useAppSelector(selectSignOutReason);
  const [loginRequest, loginState] = useLoginMutation();

  const login = useCallback((email: string, password: string) => loginRequest({ email, password }).unwrap(), [loginRequest]);
  const logout = useCallback(() => dispatch(loggedOut()), [dispatch]);

  return { user, isAuthenticated, signOutReason, login, logout, loginState };
}
