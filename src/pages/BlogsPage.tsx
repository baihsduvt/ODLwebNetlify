import { useState, useEffect } from 'react';
import { BookOpen, Calendar, User, Tag, Plus, Edit2, Trash2 } from 'lucide-react';
import { useBlogStore } from '../stores/blogStore';
import { useAuthStore } from '../stores/authStore';
import { useLanguage } from '../contexts/LanguageContext';
import BlogForm from '../components/BlogForm';
import BlogContent from '../components/BlogContent';
import { Blog } from '../data/mockData';

export default function BlogsPage() {
  const { blogs, addBlog, updateBlog, deleteBlog, fetchBlogs, isLoading } = useBlogStore();
  const { currentUser: user } = useAuthStore();
  const { t } = useLanguage();
  const [expandedBlog, setExpandedBlog] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin';

  // 页面加载时从数据库获取博客
  useEffect(() => {
    fetchBlogs();
  }, []); // 空依赖数组，只在组件挂载时执行一次

  const toggleExpanded = (id: string) => {
    setExpandedBlog(expandedBlog === id ? null : id);
  };

  const handleAddBlog = () => {
    setEditingBlog(null);
    setShowForm(true);
  };

  const handleEditBlog = (blog: Blog) => {
    setEditingBlog(blog);
    setShowForm(true);
  };

  const handleSaveBlog = (blogData: any) => {
    if (editingBlog) {
      updateBlog(editingBlog.id, blogData);
    } else {
      addBlog(blogData);
    }
    setShowForm(false);
    setEditingBlog(null);
  };

  const handleDeleteBlog = (id: string) => {
    deleteBlog(id);
    setShowDeleteConfirm(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="bg-white shadow-sm border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{t('blogs.title')}</h1>
              <p className="text-gray-600 mt-1">{t('blogs.description')}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-primary" />
                <span className="text-sm text-gray-500">
                  {t('blogs.total')} {blogs.length}
                </span>
              </div>
              {isAdmin && (
                <button
                  onClick={handleAddBlog}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  {t('blogs.writeBlog')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-500">{t('blogs.loading') || 'Loading...'}</p>
          </div>
        ) : blogs.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-gray-400 mb-4">
              <BookOpen className="w-16 h-16 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {t('blogs.noBlogs')}
            </h3>
            <p className="text-gray-500">
              {t('blogs.noBlogsDesc')}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {blogs.map((blog) => (
              <div
                key={blog.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="p-6">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <div className="flex items-center gap-2 text-gray-500 text-sm">
                          <Calendar className="w-4 h-4" />
                          <span>{t('blogs.publishedOn')} {blog.date}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-500 text-sm">
                          <User className="w-4 h-4" />
                          <span>{t('blogs.by')} {blog.author}</span>
                        </div>
                      </div>
                      <h2 className="text-xl font-bold text-gray-900 mb-2">
                        {blog.title}
                      </h2>
                      {blog.summary && (
                        <p className="text-gray-600">{blog.summary}</p>
                      )}
                      
                      {blog.tags && blog.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 mt-4">
                          <Tag className="w-4 h-4 text-gray-400" />
                          {blog.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="px-3 py-1 bg-primary/10 text-primary text-sm font-medium rounded-full"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditBlog(blog)}
                          className="p-2 text-gray-400 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                          title={t('blogs.editBlog')}
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(blog.id)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title={t('blogs.deleteBlog')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {expandedBlog === blog.id && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      {blog.image_url && (
                        <img
                          src={blog.image_url}
                          alt={blog.title}
                          className="w-full h-64 object-cover rounded-xl mb-4"
                        />
                      )}
                      <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                        <BlogContent content={blog.content} />
                      </div>
                    </div>
                  )}
                  
                  <button
                    onClick={() => toggleExpanded(blog.id)}
                    className="mt-4 text-primary font-medium hover:text-primary/80 transition-colors flex items-center gap-2"
                  >
                    {expandedBlog === blog.id ? t('blogs.readLess') : t('blogs.readMore')}
                  </button>
                </div>

                {showDeleteConfirm === blog.id && (
                  <div className="bg-red-50 p-4 border-t border-red-100">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <p className="text-red-700">
                        {t('blogs.confirmDelete')}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setShowDeleteConfirm(null)}
                          className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                        >
                          {t('blogs.cancel')}
                        </button>
                        <button
                          onClick={() => handleDeleteBlog(blog.id)}
                          className="px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
                        >
                          {t('blogs.deleteBlog')}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <BlogForm
          blog={editingBlog}
          onSave={handleSaveBlog}
          onCancel={() => {
            setShowForm(false);
            setEditingBlog(null);
          }}
        />
      )}
    </div>
  );
}
