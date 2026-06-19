/// <reference types="vite/client" />

import { Buffer } from 'buffer';

// 全局 polyfill
declare global {
  interface Window {
    Buffer: typeof Buffer;
  }
}

// 将 Buffer 挂载到全局
if (typeof window !== 'undefined') {
  window.Buffer = window.Buffer || Buffer;
}
