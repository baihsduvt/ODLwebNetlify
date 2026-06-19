import { useState, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getImageUrl } from '../lib/storage';

interface BlogContentProps {
  content: string;
}

export default function BlogContent({ content }: BlogContentProps) {
  const [processedContent, setProcessedContent] = useState<JSX.Element[]>([]);
  const [isProcessing, setIsProcessing] = useState(true);

  useEffect(() => {
    async function processContent() {
      setIsProcessing(true);
      
      const parts: JSX.Element[] = [];
      let lastIndex = 0;
      
      // 匹配图片标记：![alt](url)
      const regex = /!\[([^\]]*)\]\(([^)]+)\)/g;
      let match;
      
      while ((match = regex.exec(content)) !== null) {
        // 添加图片前的文本
        if (match.index > lastIndex) {
          parts.push(
            <span key={`text-${lastIndex}`}>
              {content.slice(lastIndex, match.index)}
            </span>
          );
        }
        
        const alt = match[1] || 'image';
        const src = match[2];
        
        // 如果是 coze-storage:// 协议，需要异步获取 URL
        if (src.startsWith('coze-storage://')) {
          const key = src.replace('coze-storage://', '');
          parts.push(
            <StorageImage key={`img-${match.index}`} storageKey={key} alt={alt} />
          );
        } else {
          // 普通 URL 或 base64 图片直接显示
          parts.push(
            <img 
              key={`img-${match.index}`}
              src={src} 
              alt={alt} 
              className="max-w-full h-auto rounded-lg my-4"
            />
          );
        }
        
        lastIndex = regex.lastIndex;
      }
      
      // 添加剩余文本
      if (lastIndex < content.length) {
        parts.push(
          <span key={`text-${lastIndex}`}>
            {content.slice(lastIndex)}
          </span>
        );
      }
      
      setProcessedContent(parts);
      setIsProcessing(false);
    }
    
    processContent();
  }, [content]);

  if (isProcessing) {
    return <div className="text-gray-500">Loading content...</div>;
  }

  return <>{processedContent}</>;
}

interface StorageImageProps {
  storageKey: string;
  alt: string;
}

function StorageImage({ storageKey, alt }: StorageImageProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadImage() {
      try {
        console.log(`正在从 Supabase Storage 加载图片: ${storageKey}`);
        const url = await getImageUrl(storageKey, 86400); // 1 天有效期
        setImageUrl(url);
      } catch (err) {
        console.error('Failed to load image:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    
    loadImage();
  }, [storageKey]);

  if (loading) {
    return (
      <div className="my-4 p-8 bg-gray-100 rounded-lg flex items-center justify-center">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !imageUrl) {
    return (
      <div className="my-4 p-4 bg-red-50 rounded-lg border border-red-200">
        <div className="flex items-center gap-2 text-red-600">
          <ImageIcon className="w-5 h-5" />
          <span>Failed to load image: {alt}</span>
        </div>
      </div>
    );
  }

  return (
    <img 
      src={imageUrl} 
      alt={alt} 
      className="max-w-full h-auto rounded-lg my-4"
      loading="lazy"
    />
  );
}
