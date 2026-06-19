import { createClient, SupabaseClient } from '@supabase/supabase-js';

// 检查是否在浏览器环境中
const isBrowser = typeof window !== 'undefined';

interface SupabaseCredentials {
  url: string;
  anonKey: string;
}

// 环境变量缓存
let cachedCredentials: SupabaseCredentials | null = null;

// Supabase 客户端单例
let cachedClient: SupabaseClient | null = null;

function getSupabaseCredentials(): SupabaseCredentials {
  if (cachedCredentials) {
    return cachedCredentials;
  }

  // 从 import.meta.env 获取（由 vite.config.ts 注入）
  const url = import.meta.env.COZE_SUPABASE_URL;
  const anonKey = import.meta.env.COZE_SUPABASE_ANON_KEY;

  if (!url) {
    throw new Error('COZE_SUPABASE_URL is not set. Please ensure Supabase is enabled for this project.');
  }
  if (!anonKey) {
    throw new Error('COZE_SUPABASE_ANON_KEY is not set. Please ensure Supabase is enabled for this project.');
  }

  cachedCredentials = { url, anonKey };
  return cachedCredentials;
}

function getSupabaseServiceRoleKey(): string | undefined {
  return import.meta.env.COZE_SUPABASE_SERVICE_ROLE_KEY;
}

function getSupabaseClient(token?: string): SupabaseClient {
  // 如果有 token，每次都创建新客户端
  if (token) {
    const { url, anonKey } = getSupabaseCredentials();
    console.log('[Supabase] 为认证用户创建临时客户端...');
    
    const globalOptions: Record<string, any> = {
      headers: { Authorization: `Bearer ${token}` }
    };

    return createClient(url, anonKey, {
      global: globalOptions,
      db: {
        timeout: 60000,
      },
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        storage: isBrowser ? window.localStorage : undefined,
      },
    });
  }

  // 无 token 时使用单例
  if (cachedClient) {
    return cachedClient;
  }

  const { url, anonKey } = getSupabaseCredentials();

  console.log('[Supabase] 初始化客户端（单例）...');
  console.log('[Supabase] URL:', url);
  console.log('[Supabase] Anon Key:', anonKey ? `${anonKey.substring(0, 20)}...` : 'not set');

  cachedClient = createClient(url, anonKey, {
    db: {
      timeout: 60000,
    },
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      storage: isBrowser ? window.localStorage : undefined,
    },
  });

  return cachedClient;
}

export { getSupabaseCredentials, getSupabaseServiceRoleKey, getSupabaseClient };
