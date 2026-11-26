import React, {
  createContext, useContext,
  useState, useEffect, useCallback,
} from 'react';
import { authService } from '../services/authService';
import { useIdleTimer } from '../hooks/useIdleTimer';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // При монтировании — проверяем токен
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }

    authService.getMe()
      .then(data => setUser(data))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: loginUser } = await authService.login(email, password);
    localStorage.setItem('token', token);
    setUser(loginUser);
    try {
      const freshUser = await authService.getMe();
      setUser(freshUser);
    } catch {
      // оставляем loginUser если getMe упал
    }
  }, []);

  // Вход через LTI — токен уже готов, просто сохраняем
  const loginWithToken = useCallback(async (token) => {
    localStorage.setItem('token', token);
    try {
      const freshUser = await authService.getMe();
      setUser(freshUser);
    } catch {
      localStorage.removeItem('token');
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  const updateUser = useCallback((fields) => {
    setUser(prev => ({ ...prev, ...fields }));
  }, []);

  useIdleTimer({
    onIdle: () => {
      if (user) {
        logout();
        window.location.href = '/login';
      }
    },
  });

  // Периодическая проверка токена каждые 5 минут
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(async () => {
      try {
        await authService.getMe();
      } catch {
        logout();
        window.location.href = '/login';
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user, logout]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser, loginWithToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}