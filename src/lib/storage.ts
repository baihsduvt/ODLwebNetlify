/**
 * 对象存储服务 - Supabase Storage
 *
 * 使用 Supabase Storage 实现图片上传、访问 URL 生成和管理功能
 * 无降级策略，出错时输出日志
 */

import { getSupabaseClient } from "../storage/database/supabase-client";

// 存储桶名称
const BUCKET_NAME = "blog-images";

// 检查 Supabase Storage 是否可用
const isStorageAvailable = (): boolean => {
  return !!(import.meta.env.COZE_SUPABASE_URL && import.meta.env.COZE_SUPABASE_ANON_KEY);
};

/**
 * 确保存储桶存在
 */
export async function ensureBucketExists(): Promise<void> {
  if (!isStorageAvailable()) {
    console.error("Supabase Storage 不可用：缺少环境变量");
    return;
  }

  try {
    const client = getSupabaseClient();
    // 检查存储桶是否存在
    const { data: buckets } = await client.storage.listBuckets();
    const bucketExists = buckets?.some((b) => b.name === BUCKET_NAME);

    if (!bucketExists) {
      console.log(`存储桶 ${BUCKET_NAME} 不存在，正在创建...`);
      // 创建存储桶
      const { error } = await client.storage.createBucket(BUCKET_NAME, {
        public: false, // 私有桶，通过签名 URL 访问
        fileSizeLimit: 5 * 1024 * 1024, // 5MB 限制
      });

      if (error) {
        console.error("创建存储桶失败:", error.message);
      } else {
        console.log(`存储桶 ${BUCKET_NAME} 创建成功`);
      }
    }
  } catch (error) {
    console.error("检查存储桶失败:", error);
  }
}

/**
 * 上传图片到 Supabase Storage
 * @param file 图片文件
 * @returns 返回 { key: 对象存储路径, url: 临时访问URL }
 */
export async function uploadImage(
  file: File
): Promise<{ key: string; url: string }> {
  // 检查对象存储是否可用
  if (!isStorageAvailable()) {
    const errorMsg = "Supabase Storage 不可用：缺少环境变量 COZE_SUPABASE_URL 或 COZE_SUPABASE_ANON_KEY";
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  // 验证文件类型
  if (!file.type.startsWith("image/")) {
    const errorMsg = "只允许上传图片文件";
    console.error(errorMsg, file.type);
    throw new Error(errorMsg);
  }

  // 验证文件大小（限制 5MB）
  const MAX_SIZE = 5 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    const errorMsg = `文件大小不能超过5MB，当前文件大小: ${(file.size / 1024 / 1024).toFixed(2)}MB`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  try {
    const client = getSupabaseClient();
    // 生成安全的文件名
    const safeFileName = generateSafeFileName(file.name);
    const filePath = `${Date.now()}_${safeFileName}`;

    console.log('[Storage] 正在上传图片:', filePath, '大小:', file.size, 'bytes');
    console.log('[Storage] 存储桶:', BUCKET_NAME);

    // 上传到 Supabase Storage
    const { data, error } = await client.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error('[Storage] 上传失败:', error);
      console.error('[Storage] 错误详情:', JSON.stringify(error, null, 2));
      
      // 如果桶不存在，尝试创建后再上传
      if (error.message?.includes("bucket") || error.message?.includes("Bucket")) {
        console.warn('[Storage] 存储桶不存在，尝试创建...');
        await ensureBucketExists();
        // 重试上传
        console.log('[Storage] 重试上传...');
        const { data: retryData, error: retryError } = await client.storage
          .from(BUCKET_NAME)
          .upload(filePath, file, {
            contentType: file.type,
            upsert: false,
          });

        if (retryError) {
          console.error('[Storage] 重试上传失败:', retryError);
          console.error('[Storage] 重试错误详情:', JSON.stringify(retryError, null, 2));
          throw retryError;
        }

        console.log('[Storage] 重试上传成功:', retryData!.path);

        // 获取签名 URL
        const { data: urlData } = await client.storage
          .from(BUCKET_NAME)
          .createSignedUrl(retryData!.path, 60 * 60 * 24 * 7); // 7天有效期

        return {
          key: `${BUCKET_NAME}/${retryData!.path}`,
          url: urlData?.signedUrl || "",
        };
      }

      throw error;
    }

    console.log("上传成功:", data.path);

    // 获取签名 URL（7天有效期）
    const { data: urlData } = await client.storage
      .from(BUCKET_NAME)
      .createSignedUrl(data.path, 60 * 60 * 24 * 7);

    return {
      key: `${BUCKET_NAME}/${data.path}`,
      url: urlData?.signedUrl || "",
    };
  } catch (error) {
    console.error("上传图片到 Supabase Storage 失败:", error);
    throw error;
  }
}

/**
 * 根据对象存储 key 生成临时访问 URL
 * @param key 对象存储 key (格式: bucket/path 或 path)
 * @param expireTime 有效期（秒），默认 1 天
 * @returns 临时访问 URL
 */
export async function getImageUrl(
  key: string,
  expireTime: number = 86400
): Promise<string> {
  // 检查对象存储是否可用
  if (!isStorageAvailable()) {
    const errorMsg = "Supabase Storage 不可用：缺少环境变量";
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  try {
    const client = getSupabaseClient();
    // 解析 key，提取 bucket 和 path
    let bucket = BUCKET_NAME;
    let path = key;

    if (key.includes("/")) {
      const parts = key.split("/");
      if (parts[0] === BUCKET_NAME) {
        bucket = parts[0];
        path = parts.slice(1).join("/");
      }
    }

    console.log(`正在获取图片 URL: ${key}, 有效期: ${expireTime}秒`);

    // 使用 Supabase 生成签名 URL
    const { data, error } = await client.storage
      .from(bucket)
      .createSignedUrl(path, expireTime);

    if (error) {
      console.error("生成签名 URL 失败:", error.message);
      throw error;
    }

    console.log("签名 URL 获取成功");
    return data.signedUrl;
  } catch (error) {
    console.error("生成图片访问 URL 失败:", error);
    throw error;
  }
}

/**
 * 删除图片
 * @param key 对象存储 key
 */
export async function deleteImage(key: string): Promise<void> {
  // 检查对象存储是否可用
  if (!isStorageAvailable()) {
    const errorMsg = "Supabase Storage 不可用：缺少环境变量";
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  try {
    const client = getSupabaseClient();
    // 解析 key
    let bucket = BUCKET_NAME;
    let path = key;

    if (key.includes("/")) {
      const parts = key.split("/");
      if (parts[0] === BUCKET_NAME) {
        bucket = parts[0];
        path = parts.slice(1).join("/");
      }
    }

    console.log(`正在删除图片: ${key}`);

    const { error } = await client.storage.from(bucket).remove([path]);

    if (error) {
      console.error("删除图片失败:", error.message);
      throw error;
    }

    console.log("图片删除成功");
  } catch (error) {
    console.error("删除图片失败:", error);
    throw error;
  }
}

/**
 * 从内容中提取所有对象存储的图片 key
 * @param content 博客内容
 * @returns 图片 key 数组
 */
export function extractImageKeys(content: string): string[] {
  const regex = /!\[.*?\]\(coze-storage:\/\/([^)]+)\)/g;
  const keys: string[] = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    keys.push(match[1]);
  }
  return keys;
}

/**
 * 将内容中的 coze-storage:// 协议链接替换为实际可访问的 URL
 * @param content 博客内容
 * @returns 替换后的内容
 */
export async function replaceStorageKeysWithUrls(
  content: string
): Promise<string> {
  const keys = extractImageKeys(content);
  let result = content;

  for (const key of keys) {
    try {
      const url = await getImageUrl(key);
      result = result.replace(`coze-storage://${key}`, url);
    } catch (error) {
      console.error(`Failed to replace URL for key ${key}:`, error);
      // 出错时保留原链接，不替换
    }
  }

  return result;
}

/**
 * 生成安全的文件名
 * @param originalFileName 原始文件名
 * @returns 安全的文件名
 */
function generateSafeFileName(originalFileName: string): string {
  // 获取文件扩展名
  const ext = originalFileName.split(".").pop() || "";
  // 生成基于时间的唯一文件名
  const baseName = Math.random().toString(36).substr(2, 9);
  // 过滤危险字符，只保留字母、数字、下划线、连字符和点
  const safeBaseName = baseName.replace(/[^a-zA-Z0-9._-]/g, "_");
  // 返回安全的文件名
  return ext ? `${safeBaseName}.${ext}` : safeBaseName;
}
