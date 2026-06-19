import { create } from 'zustand';
import { Blog } from '../data/mockData';
import { dbBlogs, dbUsers } from '../storage/database/dbService';
import type { Blog as DbBlog, User as DbUser } from '../storage/database/schema';

interface BlogStore {
  blogs: Blog[];
  isLoading: boolean;
  error: string | null;
  fetchBlogs: () => Promise<void>;
  addBlog: (blog: Omit<Blog, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateBlog: (id: string, blog: Partial<Omit<Blog, 'id' | 'created_at' | 'updated_at' | 'author_id'>>) => Promise<void>;
  deleteBlog: (id: string) => Promise<void>;
}

// 将 DbBlog 转换为 Blog，同时补充作者信息
async function convertDbBlogToBlog(dbBlog: DbBlog, usersMap: Map<string, DbUser>): Promise<Blog> {
  const author = usersMap.get(dbBlog.author_id);
  const createdDate = typeof dbBlog.created_at === 'string' ? dbBlog.created_at : new Date(dbBlog.created_at).toISOString();
  const updatedDate = dbBlog.updated_at ? (typeof dbBlog.updated_at === 'string' ? dbBlog.updated_at : new Date(dbBlog.updated_at).toISOString()) : undefined;
  
  return {
    id: dbBlog.id,
    title: dbBlog.title,
    summary: dbBlog.summary,
    content: dbBlog.content,
    author_id: dbBlog.author_id,
    image_url: dbBlog.image_url,
    tags: dbBlog.tags,
    created_at: createdDate,
    updated_at: updatedDate,
    author: author?.username || 'Unknown',
    date: createdDate.split('T')[0],
  };
}

export const useBlogStore = create<BlogStore>((set, get) => ({
  blogs: [],
  isLoading: false,
  error: null,

  fetchBlogs: async () => {
    set({ isLoading: true, error: null });
    try {
      const dbBlogsList = await dbBlogs.getAll();
      const dbUsersList = await dbUsers.getAll();
      
      const usersMap = new Map<string, DbUser>();
      dbUsersList.forEach(user => {
        usersMap.set(user.id, user);
      });
      
      const blogs: Blog[] = await Promise.all(
        dbBlogsList.map(dbBlog => convertDbBlogToBlog(dbBlog, usersMap))
      );
      
      set({ blogs, isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to fetch blogs', 
        isLoading: false 
      });
    }
  },

  addBlog: async (blog) => {
    set({ isLoading: true, error: null });
    try {
      const newBlog = await dbBlogs.create({
        title: blog.title,
        summary: blog.summary,
        content: blog.content,
        tags: blog.tags,
        image_url: blog.image_url,
        author_id: blog.author_id!,
      });
      
      await get().fetchBlogs(); // 重新获取博客列表以补充作者信息
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to add blog', 
        isLoading: false 
      });
      throw error;
    }
  },

  updateBlog: async (id, blog) => {
    set({ isLoading: true, error: null });
    try {
      await dbBlogs.update(id, {
        title: blog.title,
        summary: blog.summary,
        content: blog.content,
        tags: blog.tags,
        image_url: blog.image_url,
      });
      
      await get().fetchBlogs();
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to update blog', 
        isLoading: false 
      });
      throw error;
    }
  },

  deleteBlog: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await dbBlogs.delete(id);
      
      const { blogs } = get();
      set({ blogs: blogs.filter(b => b.id !== id), isLoading: false });
    } catch (error) {
      set({ 
        error: error instanceof Error ? error.message : 'Failed to delete blog', 
        isLoading: false 
      });
      throw error;
    }
  },
}));
