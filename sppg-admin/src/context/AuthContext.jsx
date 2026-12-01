// src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Inisialisasi dari localStorage → user tetap login setelah refresh
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  /* ---------- Refresh profile saat pertama load (opsional) ---------- */
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && user) {
      authService
        .me()
        .then((data) => {
          setUser(data);
          localStorage.setItem('user', JSON.stringify(data));
        })
        .catch(() => {
          // Token invalid → bersihkan
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * login(email, password) — async, panggil backend
   *   Atau login(userData) — kompatibilitas lama (sync, tanpa backend)
   */
  const login = async (emailOrUser, password) => {
    // Compat: dipanggil dengan object user langsung
    if (typeof emailOrUser === 'object' && emailOrUser !== null) {
      const u = emailOrUser;
      localStorage.setItem('user', JSON.stringify(u));
      if (u.token) localStorage.setItem('token', u.token);
      setUser(u);
      return u;
    }

    setLoading(true);
    try {
      const data = await authService.login({ email: emailOrUser, password });
      const token = data.token ?? data.access_token;
      const userData = data.user ?? data.admin ?? data;
      if (!token) throw new Error('Token tidak ditemukan di respons login.');

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return userData;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      /* ignore network error on logout */
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const changePassword = (payload) => authService.changePassword(payload);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);