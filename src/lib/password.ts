/**
 * 密码安全工具
 * 使用 Web Crypto API 进行密码哈希和验证
 * 比明文存储更安全
 */

// 将字符串转换为 ArrayBuffer
function stringToArrayBuffer(str: string): ArrayBuffer {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

// 将 ArrayBuffer 转换为十六进制字符串
function arrayBufferToHex(buffer: ArrayBuffer): string {
  const byteArray = new Uint8Array(buffer);
  return Array.from(byteArray)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * 使用 Web Crypto API 生成密码哈希
 * 使用 PBKDF2 算法
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    // 生成随机盐值
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const saltHex = arrayBufferToHex(salt);

    // 将密码转换为 ArrayBuffer
    const passwordBuffer = stringToArrayBuffer(password);

    // 导入密码作为密钥
    const key = await crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );

    // 派生密钥
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: 100000,
        hash: 'SHA-256',
      },
      key,
      256
    );

    const hashHex = arrayBufferToHex(derivedBits);

    // 返回格式：迭代次数:盐值:哈希
    return `100000:${saltHex}:${hashHex}`;
  } catch (error) {
    console.error('密码哈希失败:', error);
    // 如果 Web Crypto API 不可用，降级到简单的哈希
    return simpleHash(password);
  }
}

/**
 * 验证密码
 */
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  try {
    // 检查是否是我们的格式：迭代次数:盐值:哈希
    const parts = hashedPassword.split(':');
    if (parts.length !== 3) {
      // 如果不是我们的格式，可能是旧的明文密码
      console.warn('检测到旧格式密码，使用明文比较');
      return password === hashedPassword;
    }

    const [iterationsStr, saltHex, storedHash] = parts;
    const iterations = parseInt(iterationsStr, 10);

    // 将盐值从十六进制转换回 ArrayBuffer
    const salt = hexToArrayBuffer(saltHex);

    // 将密码转换为 ArrayBuffer
    const passwordBuffer = stringToArrayBuffer(password);

    // 导入密码作为密钥
    const key = await crypto.subtle.importKey(
      'raw',
      passwordBuffer,
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );

    // 派生密钥
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: iterations,
        hash: 'SHA-256',
      },
      key,
      256
    );

    const hashHex = arrayBufferToHex(derivedBits);

    // 比较哈希值
    return hashHex === storedHash;
  } catch (error) {
    console.error('密码验证失败:', error);
    // 如果验证过程出错，降级到简单比较
    return simpleVerify(password, hashedPassword);
  }
}

/**
 * 简单的哈希降级方案（备用）
 */
function simpleHash(password: string): string {
  // 使用简单的 Base64 编码 + 前缀
  // 注意：这不是安全的加密，仅作为降级方案
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'secure_salt_2024');
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data[i];
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return `simple:${Math.abs(hash).toString(16)}`;
}

function simpleVerify(password: string, hashedPassword: string): boolean {
  if (hashedPassword.startsWith('simple:')) {
    return simpleHash(password) === hashedPassword;
  }
  // 否则可能是明文密码
  return password === hashedPassword;
}

// 将十六进制字符串转换回 ArrayBuffer
function hexToArrayBuffer(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}
