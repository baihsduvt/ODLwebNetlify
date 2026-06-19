import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tsconfigPaths from "vite-tsconfig-paths";
import fs from 'fs';
import path from 'path';

// 手动加载 .env 文件
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const trimmedLine = line.trim();
    if (trimmedLine && !trimmedLine.startsWith('#')) {
      const equalsIndex = trimmedLine.indexOf('=');
      if (equalsIndex > 0) {
        const key = trimmedLine.substring(0, equalsIndex).trim();
        const value = trimmedLine.substring(equalsIndex + 1).trim().replace(/^['"]|['"]$/g, '');
        if (key && !process.env[key]) {
          process.env[key] = value;
        }
      }
    }
  });
}

// https://vite.dev/config/
export default defineConfig({
  build: {
    sourcemap: 'hidden',
  },
  plugins: [
    react(),
    tsconfigPaths()
  ],
  define: {
    // 注入 Supabase 环境变量到浏览器端
    'import.meta.env.COZE_SUPABASE_URL': JSON.stringify(process.env.COZE_SUPABASE_URL || ''),
    'import.meta.env.COZE_SUPABASE_ANON_KEY': JSON.stringify(process.env.COZE_SUPABASE_ANON_KEY || ''),
    'import.meta.env.COZE_SUPABASE_SERVICE_ROLE_KEY': JSON.stringify(process.env.COZE_SUPABASE_SERVICE_ROLE_KEY || ''),
  },
})
