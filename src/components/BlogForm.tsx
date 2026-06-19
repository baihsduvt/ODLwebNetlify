import { useState, useEffect, useRef } from 'react';
import { X, Save, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Blog } from '../data/mockData';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuthStore } from '../stores/authStore';
import { uploadImage } from '../lib/storage';

interface BlogFormProps {
  blog?: Blog | null;
  onSave: (blog: any) => void;
  onCancel: () => void;
}

export default function BlogForm({ blog, onSave, onCancel }: BlogFormProps) {
  const { t } = useLanguage();
  const { currentUser: user } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    summary: '',
    content: '',
    tags: '',
    image_url: '',
  });

  useEffect(() => {
    if (blog) {
      setFormData({
        title: blog.title,
        summary: blog.summary || '',
        content: blog.content,
        tags: blog.tags?.join(', ') || '',
        image_url: blog.image_url || '',
      });
    }
  }, [blog]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // 上传图片到对象存储
      const { key, url } = await uploadImage(file);
      
      // 使用 coze-storage:// 协议存储 key（用于持久化），同时使用临时 URL 用于预览
      // 存储格式：![文件名](coze-storage://对象key)
      const imageMarkdown = `\n\n![${file.name}](coze-storage://${key})\n\n`;
      
      setFormData(prev => ({
        ...prev,
        content: prev.content + imageMarkdown
      }));
    } catch (error) {
      console.error('Failed to upload image:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      setIsUploading(false);
      // 清空 input 以便再次选择同一文件
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const parseTags = (tagsStr: string): string[] | undefined => {
      const tags = tagsStr.split(',').map(t => t.trim()).filter(t => t);
      return tags.length > 0 ? tags : undefined;
    };

    const blogData: any = {
      title: formData.title,
      content: formData.content,
      author_id: user?.id,
    };

    // 只在有值时添加可选字段
    if (formData.summary) {
      blogData.summary = formData.summary;
    }
    
    const parsedTags = parseTags(formData.tags);
    if (parsedTags) {
      blogData.tags = parsedTags;
    }
    
    if (formData.image_url) {
      blogData.image_url = formData.image_url;
    }

    onSave(blogData);
  };

  // 简单的内容渲染预览
  const renderContentPreview = () => {
    // 处理对象存储图片和 base64 图片的渲染
    const parts: JSX.Element[] = [];
    let lastIndex = 0;
    
    // 匹配图片标记：![alt](url)
    const regex = /!\[([^\]]*)\]\(([^)]+)\)/g;
    let match;
    
    while ((match = regex.exec(formData.content)) !== null) {
      // 添加图片前的文本
      if (match.index > lastIndex) {
        parts.push(
          <span key={`text-${lastIndex}`}>
            {formData.content.slice(lastIndex, match.index)}
          </span>
        );
      }
      
      const alt = match[1] || 'image';
      let src = match[2];
      
      // 如果是 coze-storage:// 协议，暂时不处理（预览时仍显示占位）
      // 实际显示时在博客页面再处理
      if (src.startsWith('coze-storage://')) {
        parts.push(
          <div key={`img-${match.index}`} className="my-2 p-4 bg-gray-100 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2 text-gray-600">
              <ImageIcon className="w-5 h-5" />
              <span>Image: {alt}</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">Image stored in object storage</p>
          </div>
        );
      } else {
        // 普通 URL 或 base64 图片直接显示
        parts.push(
          <img 
            key={`img-${match.index}`}
            src={src} 
            alt={alt} 
            className="max-w-full h-auto rounded-lg my-2"
          />
        );
      }
      
      lastIndex = regex.lastIndex;
    }
    
    // 添加剩余文本
    if (lastIndex < formData.content.length) {
      parts.push(
        <span key={`text-${lastIndex}`}>
          {formData.content.slice(lastIndex)}
        </span>
      );
    }
    
    return parts.length > 0 ? parts : <span>{formData.content}</span>;
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">
            {blog ? t('blogs.editBlog') : t('blogs.newBlog')}
          </h2>
          <button
            onClick={onCancel}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder={t('blogs.titlePlaceholder')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Summary (optional)
                </label>
                <input
                  type="text"
                  value={formData.summary}
                  onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                  placeholder={t('blogs.summaryPlaceholder')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tags (comma separated, optional)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  placeholder={t('blogs.tagsPlaceholder')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Featured Image URL (optional)
                </label>
                <input
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Insert Local Image
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label
                  htmlFor="image-upload"
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                    isUploading 
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4" />
                      Upload and Insert Image
                    </>
                  )}
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Images will be inserted at the end of the content
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Content
                </label>
                <textarea
                  required
                  rows={12}
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder={t('blogs.contentPlaceholder')}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all resize-none font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Preview
                </label>
                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 min-h-[200px] max-h-[300px] overflow-y-auto">
                  {formData.content ? (
                    <div className="text-gray-700 whitespace-pre-wrap">
                      {renderContentPreview()}
                    </div>
                  ) : (
                    <p className="text-gray-400 italic">Content preview will appear here...</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors"
            >
              {t('blogs.cancel')}
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {t('blogs.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
