import { getSupabaseClient } from './supabase-client';
import type { User as DbUser, InsertUser, Blog as DbBlog, InsertBlog } from './schema';

const supabase = getSupabaseClient();

// ==================== 用户表操作 ====================

export const dbUsers = {
  // 获取所有用户
  getAll: async (): Promise<DbUser[]> => {
    console.log('[DB] 获取所有用户...');
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('[DB] 获取所有用户失败:', error);
      console.error('[DB] 错误详情:', JSON.stringify(error, null, 2));
      throw error;
    }
    console.log('[DB] 获取所有用户成功:', data);
    return data as DbUser[];
  },

  // 根据 ID 获取用户
  getById: async (id: string): Promise<DbUser | null> => {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data as DbUser | null;
  },

  // 根据 username 获取用户
  getByUsername: async (username: string): Promise<DbUser | null> => {
    console.log('[DB] 根据用户名获取用户:', username);
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('username', username)
      .single();
    
    if (error && error.code !== 'PGRST116') {
      console.error('[DB] 获取用户失败:', error);
      console.error('[DB] 错误详情:', JSON.stringify(error, null, 2));
      throw error;
    }
    console.log('[DB] 获取用户结果:', data);
    return data as DbUser | null;
  },

  // 创建用户
  create: async (user: InsertUser): Promise<DbUser> => {
    const { data, error } = await supabase
      .from('users')
      .insert(user)
      .select()
      .single();
    
    if (error) throw error;
    return data as DbUser;
  },

  // 更新用户
  update: async (id: string, updates: Partial<InsertUser>): Promise<DbUser> => {
    const { data, error } = await supabase
      .from('users')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as DbUser;
  },

  // 删除用户
  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};

// ==================== 博客表操作 ====================

export const dbBlogs = {
  // 获取所有博客（带作者信息）
  getAll: async (): Promise<DbBlog[]> => {
    const { data, error } = await supabase
      .from('blogs')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as DbBlog[];
  },

  // 根据 ID 获取博客
  getById: async (id: string): Promise<DbBlog | null> => {
    const { data, error } = await supabase
      .from('blogs')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data as DbBlog | null;
  },

  // 根据作者 ID 获取博客
  getByAuthorId: async (authorId: string): Promise<DbBlog[]> => {
    const { data, error } = await supabase
      .from('blogs')
      .select('*')
      .eq('author_id', authorId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as DbBlog[];
  },

  // 创建博客
  create: async (blog: InsertBlog): Promise<DbBlog> => {
    const { data, error } = await supabase
      .from('blogs')
      .insert(blog)
      .select()
      .single();
    
    if (error) throw error;
    return data as DbBlog;
  },

  // 更新博客
  update: async (id: string, updates: Partial<InsertBlog>): Promise<DbBlog> => {
    const { data, error } = await supabase
      .from('blogs')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as DbBlog;
  },

  // 删除博客
  delete: async (id: string): Promise<void> => {
    const { error } = await supabase
      .from('blogs')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};
