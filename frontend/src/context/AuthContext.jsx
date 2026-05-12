import { createContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const email = localStorage.getItem('email');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser({ token, role: role || null, email: email || null });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const requestInterceptor = axios.interceptors.request.use((config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error?.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('role');
          localStorage.removeItem('email');
          delete axios.defaults.headers.common['Authorization'];
          setUser(null);
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(requestInterceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  const login = async (identifier, password, role) => {
    const storeSession = (token, userPayload) => {
      localStorage.setItem('token', token);
      localStorage.setItem('role', userPayload?.role || '');
      localStorage.setItem('email', userPayload?.email || '');
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser({ token, role: userPayload?.role || null, email: userPayload?.email || null });
    };

    try {
      const normalizedRole = (role || '').toLowerCase();
      const endpoint = normalizedRole === 'customer' ? '/api/customer/auth/login' : '/api/auth/login';
      const payload = normalizedRole === 'customer'
        ? { identifier, password }
        : { identifier, password, role: 'admin' };

      const response = await axios.post(endpoint, payload);
      const { token, user: userPayload } = response.data;
      storeSession(token, userPayload);
      return { success: true, role: userPayload?.role };
    } catch (error) {
      // fallback: if endpoint selection was wrong, try generic auth once.
      if (role) {
        try {
          const fallbackResponse = await axios.post('/api/auth/login', { identifier, password });
          const { token, user: userPayload } = fallbackResponse.data;
          storeSession(token, userPayload);
          return { success: true, role: userPayload?.role };
        } catch (fallbackError) {
          return {
            success: false,
            error: fallbackError.response?.data?.error || (fallbackError.message === 'Network Error' ? 'Server unreachable' : 'Login failed'),
          };
        }
      }

      return {
        success: false,
        error: error.response?.data?.error || (error.message === 'Network Error' ? 'Server unreachable' : 'Login failed'),
      };
    }
  };

  const customerLogin = async (identifier, password) => {
    try {
      const response = await axios.post('/api/customer/auth/login', { identifier, password });
      const { token, user: userPayload } = response.data;
      localStorage.setItem('token', token);
      localStorage.setItem('role', userPayload?.role || 'customer');
      localStorage.setItem('email', userPayload?.email || '');
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser({ token, role: userPayload?.role || 'customer', email: userPayload?.email || null });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Login failed' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('email');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  const updateSession = ({ token, email, role }) => {
    const currentToken = token || localStorage.getItem('token') || null;
    const currentRole = role || localStorage.getItem('role') || null;
    const currentEmail = email ?? localStorage.getItem('email') ?? null;

    if (currentToken) {
      localStorage.setItem('token', currentToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${currentToken}`;
    }

    if (currentRole !== null) {
      localStorage.setItem('role', currentRole || '');
    }

    if (currentEmail !== null) {
      localStorage.setItem('email', currentEmail || '');
    }

    setUser({ token: currentToken, role: currentRole, email: currentEmail });
  };

  return (
    <AuthContext.Provider value={{ user, login, customerLogin, logout, updateSession, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;