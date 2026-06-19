import { create } from 'zustand';
import { User } from '../data/mockData';
import { dbUsers } from '../storage/database/dbService';
import type { User as DbUser } from '../storage/database/schema';
import { hashPassword, verifyPassword } from '../lib/password';

interface AuthState {
  currentUser: User | null;
  users: User[];
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  initAuth: () => Promise<void>;
  login: (username: string, password: string) => Promise<{ success: boolean; message: string }>;
  register: (username: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  clearError: () => void;
}

// 转换 DbUser 到 User 类型
const convertDbUserToUser = (dbUser: DbUser): User => ({
  id: dbUser.id,
  username: dbUser.username,
  password: dbUser.password,
  role: dbUser.role as 'admin' | 'user',
  createdAt: dbUser.created_at ? new Date(dbUser.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
});

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: null,
  users: [],
  isAuthenticated: false,
  isLoading: false,
  error: null,

  initAuth: async () => {
    try {
      set({ isLoading: true, error: null });
      
      console.log('[Auth] 初始化认证，正在获取用户列表...');
      const dbUsersList = await dbUsers.getAll();
      console.log('[Auth] 获取到用户列表:', dbUsersList);
      const usersList = dbUsersList.map(convertDbUserToUser);
      
      set({ users: usersList, isLoading: false });
    } catch (error: any) {
      console.error('[Auth] 初始化认证失败:', error);
      console.error('[Auth] 错误详情:', JSON.stringify(error, null, 2));
      set({ error: error.message || 'Failed to initialize', isLoading: false });
    }
  },

  login: async (username: string, password: string) => {
    try {
      set({ isLoading: true, error: null });
      
      console.log('[Auth] 尝试登录用户:', username);
      const dbUser = await dbUsers.getByUsername(username);
      console.log('[Auth] 查询到的用户:', dbUser);
      
      if (!dbUser) {
        console.log('[Auth] 用户不存在');
        set({ error: 'Invalid credentials', isLoading: false });
        return { success: false, message: 'Invalid credentials' };
      }
      
      console.log('[Auth] 正在验证密码...');
      const passwordValid = await verifyPassword(password, dbUser.password);
      
      if (!passwordValid) {
        console.log('[Auth] 密码验证失败');
        set({ error: 'Invalid credentials', isLoading: false });
        return { success: false, message: 'Invalid credentials' };
      }
      
      console.log('[Auth] 密码验证成功');
      const user = convertDbUserToUser(dbUser);
      
      set({ 
        currentUser: user,
        isAuthenticated: true,
        isLoading: false
      });
      
      console.log('[Auth] 登录成功');
      return { success: true, message: 'Login successful' };
    } catch (error: any) {
      console.error('[Auth] 登录失败:', error);
      console.error('[Auth] 错误详情:', JSON.stringify(error, null, 2));
      set({ error: error.message || 'Login failed', isLoading: false });
      return { success: false, message: error.message || 'Login failed' };
    }
  },

  register: async (username: string, password: string) => {
    try {
      set({ isLoading: true, error: null });
      
      console.log('[Auth] 注册新用户，正在哈希密码...');
      const existingUser = await dbUsers.getByUsername(username);
      
      if (existingUser) {
        set({ error: 'Username already exists', isLoading: false });
        return { success: false, message: 'Username already exists' };
      }
      
      // 对密码进行哈希
      const hashedPassword = await hashPassword(password);
      console.log('[Auth] 密码哈希完成');
      
      const dbUser = await dbUsers.create({
        username,
        password: hashedPassword, // 存储哈希后的密码
        role: 'user'
      });
      
      const newUser = convertDbUserToUser(dbUser);
      
      const { users } = get();
      const updatedUsers = [...users, newUser];
      
      set({ 
        users: updatedUsers,
        currentUser: newUser,
        isAuthenticated: true,
        isLoading: false
      });
      
      return { success: true, message: 'Registration successful' };
    } catch (error: any) {
      console.error('Registration error:', error);
      set({ error: error.message || 'Registration failed', isLoading: false });
      return { success: false, message: error.message || 'Registration failed' };
    }
  },

  logout: () => {
    set({ 
      currentUser: null,
      isAuthenticated: false
    });
  },

  clearError: () => {
    set({ error: null });
  }
}));
