'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, UserRole } from '@/types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean; // حالة جديدة لمعرفة إذا تم تحميل البيانات
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  hasPermission: (permission: string) => boolean;
  isAdmin: () => boolean;
  initialize: () => Promise<void>; // دالة جديدة للتهيئة
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      isInitialized: false,

      login: async (username: string, password: string) => {
        set({ isLoading: true });
        
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.message || 'فشل تسجيل الدخول');
          }

          const { user, token } = result.data;
          
          // Store token in localStorage
          localStorage.setItem('auth_token', token);
          
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            isInitialized: true,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        localStorage.removeItem('auth_token');
        set({
          user: null,
          isAuthenticated: false,
          isInitialized: true,
        });
      },

      setUser: (user: User) => {
        set({
          user,
          isAuthenticated: true,
          isInitialized: true,
        });
      },

      hasPermission: (permission: string) => {
        const { user, isInitialized } = get();
        
        // إذا لم يتم تحميل البيانات بعد، إرجاع false
        if (!isInitialized) return false;
        
        // إذا لا يوجد مستخدم، إرجاع false
        if (!user) return false;
        
        // السماح لجميع المستخدمين برؤية كل الصفحات (حسب طلب المستخدم)
        return true;
      },

      isAdmin: () => {
        const { user } = get();
        return user?.role === 'admin';
      },

      initialize: async () => {
        const token = localStorage.getItem('auth_token');
        
        if (!token) {
          set({ isInitialized: true });
          return;
        }

        try {
          set({ isLoading: true });
          
          const response = await fetch('/api/auth/me', {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (!response.ok) {
            throw new Error('Invalid token');
          }

          const result = await response.json();
          
          set({
            user: result.data,
            isAuthenticated: true,
            isLoading: false,
            isInitialized: true,
          });
        } catch (error) {
          console.error('Auth initialization error:', error);
          localStorage.removeItem('auth_token');
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            isInitialized: true,
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Hook for checking authentication status on app load
export function useAuthInitialization() {
  const { initialize } = useAuth();

  return { initializeAuth: initialize };
}