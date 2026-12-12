import { useState, useEffect, useCallback } from 'react';
import { AuthContext } from './auth-context';
import { http, clearSession, TOKEN_KEY, USER_KEY } from '../services/http';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // Only loading while a saved token is being checked.
  const [isLoading, setIsLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY));

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  // On load: if there is a saved token, check it is still valid before trusting it.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      clearSession();
      return;
    }
    http('/auth/me')
      .then(() => {
        const stored = localStorage.getItem(USER_KEY);
        setUser(stored ? JSON.parse(stored) : null);
      })
      .catch(() => logout())
      .finally(() => setIsLoading(false));
  }, [logout]);

  // Any request that gets a 401 (expired token) logs the user out.
  useEffect(() => {
    window.addEventListener('axis:logout', logout);
    return () => window.removeEventListener('axis:logout', logout);
  }, [logout]);

  const login = async (email, password) => {
    try {
      const { token, user: loggedIn } = await http('/auth/login', { method: 'POST', body: { email, password } });
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(loggedIn));
      setUser(loggedIn);
      return { success: true };
    } catch (err) {
      return { success: false, message: err.status === 401 ? 'Invalid email or password' : err.message };
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
