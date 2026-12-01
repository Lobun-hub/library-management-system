import { useCallback, useEffect, useState } from 'react';
import { api, getErrorMessage } from '../api.js';
import { AUTH_TOKEN_KEY } from '../authStorage.js';
import { AuthContext } from './authContext.js';

function getStoredToken() {
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(getStoredToken);
  const [profileResult, setProfileResult] = useState({
    key: '',
    user: null,
    error: '',
  });
  const [retry, setRetry] = useState(0);
  const requestKey = `${token || ''}\u0000${retry}`;
  const loading = Boolean(token) && profileResult.key !== requestKey;
  const user = loading || !token ? null : profileResult.user;
  const error = loading || !token ? '' : profileResult.error;

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    const controller = new AbortController();
    api
      .get('/users/profile', { signal: controller.signal })
      .then(({ data }) => {
        setProfileResult({ key: requestKey, user: data, error: '' });
      })
      .catch((requestError) => {
        if (controller.signal.aborted) {
          return;
        }

        if ([401, 403].includes(requestError.response?.status)) {
          window.localStorage.removeItem(AUTH_TOKEN_KEY);
          setToken(null);
          return;
        }

        setProfileResult({
          key: requestKey,
          user: null,
          error: getErrorMessage(requestError),
        });
      });

    return () => controller.abort();
  }, [token, retry, requestKey]);

  const authenticate = useCallback(async (mode, formData) => {
    const { data } = await api.post(`/auth/${mode}`, formData);
    window.localStorage.setItem(AUTH_TOKEN_KEY, data.accessToken);
    setProfileResult({ key: '', user: null, error: '' });
    setToken(data.accessToken);
    return data.user;
  }, []);

  const signOut = useCallback(() => {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setProfileResult({ key: '', user: null, error: '' });
  }, []);

  const retryProfile = useCallback(() => setRetry((value) => value + 1), []);
  const updateUser = useCallback(
    (updatedUser) =>
      setProfileResult({ key: requestKey, user: updatedUser, error: '' }),
    [requestKey],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        authenticate,
        signOut,
        retryProfile,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
