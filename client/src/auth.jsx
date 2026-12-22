import { createContext, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => JSON.parse(localStorage.getItem('swm-auth') || 'null'));

  function login(value) {
    localStorage.setItem('swm-auth', JSON.stringify(value));
    setAuth(value);
  }

  function logout() {
    localStorage.removeItem('swm-auth');
    setAuth(null);
  }

  const value = useMemo(() => ({ auth, login, logout }), [auth]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
