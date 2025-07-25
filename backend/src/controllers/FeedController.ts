import { query, withTransaction } from '../database/connection';
import { ImageService } from '../services/ImageService';
import { 
  ValidationError, 
  NotFoundError,
  throwIf,
  throwNotFound 
} from '../middleware/errorHandler';

export interface Post {
  id: string;
  user_id: string;
  description: string;
  image_url: string;
  clothing_item_ids: string[];
  tags: string[];
  occasion?: string;
  location?: string;
  weather_context?: any;
  likes_count: number;
  comments_count: number;
  bookmarks_count: number;
  is_public: boolean;
  is_featured: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  parent_comment_id?: string;
  content: string;
  created_at: Date;
  updated_at: Date;
}

export class FeedController {
  private imageService = new ImageService();

  // Get feed posts with filtering and pagination
  async getFeedPosts(userId: string, options: any = {}): Promise<{ success: boolean; posts: Post[]; total: number; pagination: any }> {
    const { limit = 20, offset = 0, filter = 'all', sort = 'recent' } = options;

    let whereConditions = ['is_public = true'];
    let orderBy = 'created_at DESC';
    
    // Apply filters
    if (filter === 'featured') {
      whereConditions.push('is_featured = true');
    }
    
    // Apply sorting
    if (sort === 'popular') {
      orderBy = 'likes_count DESC, created_at DESC';
    } else if (sort === 'trending') {
      orderBy = '(likes_count + comments_count) DESC, created_at DESC';
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM posts WHERE ${whereClause}`,
      []
    );
    const total = parseInt(countResult.rows[0].count);

    // Get posts
    const postsResult = await query(
      `SELECT p.*, u.display_name, u.username, u.avatar_url
       FROM posts p 
       JOIN users u ON p.user_id = u.id
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return {
      success: true,
      posts: postsResult.rows,
      total,
      pagination: {
        limit,
        offset,
        total,
        pages: Math.ceil(total / limit),
        current_page: Math.floor(offset / limit) + 1
      }
    };
  }

  // Get trending posts
  async getTrendingPosts(options: any = {}): Promise<{ success: boolean; posts: Post[] }> {
    const { limit = 10 } = options;

    const result = await query(
      `SELECT p.*, u.display_name, u.username, u.avatar_url,
              (p.likes_count * 2 + p.comments_count) as engagement_score
       FROM posts p 
       JOIN users u ON p.user_id = u.id
       WHERE p.is_public = true AND p.created_at >= NOW() - INTERVAL '7 days'
       ORDER BY engagement_score DESC, p.created_at DESC
       LIMIT $1`,
      [limit]
    );

    return {
      success: true,
      posts: result.rows
    };
  }

  // Get featured posts
  async getFeaturedPosts(options: any = {}): Promise<{ success: boolean; posts: Post[] }> {
    const { limit = 10 } = options;

    const result = await query(
      `SELECT p.*, u.display_name, u.username, u.avatar_url
       FROM posts p 
       JOIN users u ON p.user_id = u.id
       WHERE p.is_public = true AND p.is_featured = true
       ORDER BY p.created_at DESC
       LIMIT $1`,
      [limit]
    );

    return {
      success: true,
      posts: result.rows
    };
  }

  // Create a new post
  async createPost(userId: string, postData: any, imageFile?: any): Promise<{ success: boolean; message: string; post: Post }> {
    throwIf(!imageFile, 'Image file is required', 400, 'IMAGE_REQUIRED');

    return withTransaction(async (client) => {
      // Process image
      const { imageUrl } = await this.imageService.processClothingImage(imageFile);

      // Create post
      const result = await client.query(
        `INSERT INTO posts (
          user_id, description, image_url, clothing_item_ids, tags,
          occasion, location, weather_context, is_public
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          userId,
          postData.description,
          imageUrl,
          postData.clothing_item_ids || [],
          postData.tags || [],
          postData.occasion,
          postData.location,
          postData.weather_context ? JSON.stringify(postData.weather_context) : null,
          postData.is_public !== undefined ? postData.is_public : true
        ]
      );

      return {
        success: true,
        message: 'Post created successfully',
        post: result.rows[0]
      };
    });
  }

  // Get post by ID
  async getPostById(postId: string, viewerId?: string): Promise<{ success: boolean; post: Post & { user: any; user_liked?: boolean; user_bookmarked?: boolean } }> {
    const result = await query(
      `SELECT p.*, u.display_name, u.username, u.avatar_url
       FROM posts p 
       JOIN users u ON p.user_id = u.id
       WHERE p.id = $1 AND (p.is_public = true OR p.user_id = $2)`,
      [postId, viewerId]
    );

    throwNotFound('Post not found');

    const post = result.rows[0];

    // Check if user liked/bookmarked (if viewer is provided)
    if (viewerId) {
      const [likeResult, bookmarkResult] = await Promise.all([
        query('SELECT id FROM post_likes WHERE post_id = $1 AND user_id = $2', [postId, viewerId]),
        query('SELECT id FROM post_bookmarks WHERE post_id = $1 AND user_id = $2', [postId, viewerId])
      ]);

      post.user_liked = likeResult.rows.length > 0;
      post.user_bookmarked = bookmarkResult.rows.length > 0;
    }

    return {
      success: true,
      post
    };
  }

  // Update post
  async updatePost(userId: string, postId: string, postData: any, imageFile?: any): Promise<{ success: boolean; message: string; post: Post }> {
    return withTransaction(async (client) => {
      // Check if post belongs to user
      const existingPost = await client.query(
        'SELECT * FROM posts WHERE id = $1 AND user_id = $2',
        [postId, userId]
      );
      throwIf(existingPost.rows.length === 0, 'Post not found or access denied', 404, 'POST_NOT_FOUND');

      // Process new image if provided
      let imageUrl = existingPost.rows[0].image_url;
      if (imageFile) {
        const processedImage = await this.imageService.processClothingImage(imageFile);
        imageUrl = processedImage.imageUrl;
      }

      // Update post
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (postData.description !== undefined) {
        updateFields.push(`description = $${paramCount++}`);
        values.push(postData.description);
      }
      if (imageFile) {
        updateFields.push(`image_url = $${paramCount++}`);
        values.push(imageUrl);
      }
      if (postData.tags !== undefined) {
        updateFields.push(`tags = $${paramCount++}`);
        values.push(postData.tags);
      }
      if (postData.is_public !== undefined) {
        updateFields.push(`is_public = $${paramCount++}`);
        values.push(postData.is_public);
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(postId, userId);

      const result = await client.query(
        `UPDATE posts SET ${updateFields.join(', ')}
         WHERE id = $${paramCount++} AND user_id = $${paramCount++}
         RETURNING *`,
        values
      );

      return {
        success: true,
        message: 'Post updated successfully',
        post: result.rows[0]
      };
    });
  }

  // Delete post
  async deletePost(userId: string, postId: string): Promise<{ success: boolean; message: string }> {
    const result = await query(
      'DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING image_url',
      [postId, userId]
    );

    throwIf(result.rows.length === 0, 'Post not found or access denied', 404, 'POST_NOT_FOUND');

    // Clean up image
    if (result.rows[0].image_url) {
      await this.imageService.deleteImage(result.rows[0].image_url);
    }

    return {
      success: true,
      message: 'Post deleted successfully'
    };
  }

  // Toggle post like
  async togglePostLike(userId: string, postId: string, liked: boolean): Promise<{ success: boolean; message: string; likes_count: number }> {
    return withTransaction(async (client) => {
      if (liked) {
        // Add like
        await client.query(
          'INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [postId, userId]
        );
      } else {
        // Remove like
        await client.query(
          'DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2',
          [postId, userId]
        );
      }

      // Get updated likes count
      const countResult = await client.query(
        'SELECT likes_count FROM posts WHERE id = $1',
        [postId]
      );

      return {
        success: true,
        message: liked ? 'Post liked' : 'Post unliked',
        likes_count: countResult.rows[0]?.likes_count || 0
      };
    });
  }

  // Toggle post bookmark
  async togglePostBookmark(userId: string, postId: string, bookmarked: boolean): Promise<{ success: boolean; message: string }> {
    if (bookmarked) {
      await query(
        'INSERT INTO post_bookmarks (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [postId, userId]
      );
    } else {
      await query(
        'DELETE FROM post_bookmarks WHERE post_id = $1 AND user_id = $2',
        [postId, userId]
      );
    }

    return {
      success: true,
      message: bookmarked ? 'Post bookmarked' : 'Bookmark removed'
    };
  }

  // Get post comments
  async getPostComments(postId: string, options: any = {}): Promise<{ success: boolean; comments: Comment[]; total: number; pagination: any }> {
    const { limit = 20, offset = 0 } = options;

    // Get total count
    const countResult = await query(
      'SELECT COUNT(*) FROM post_comments WHERE post_id = $1',
      [postId]
    );
    const total = parseInt(countResult.rows[0].count);

    // Get comments
    const commentsResult = await query(
      `SELECT c.*, u.display_name, u.username, u.avatar_url
       FROM post_comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC
       LIMIT $2 OFFSET $3`,
      [postId, limit, offset]
    );

    return {
      success: true,
      comments: commentsResult.rows,
      total,
      pagination: {
        limit,
        offset,
        total,
        pages: Math.ceil(total / limit),
        current_page: Math.floor(offset / limit) + 1
      }
    };
  }

  // Add comment
  async addComment(userId: string, postId: string, commentData: any): Promise<{ success: boolean; message: string; comment: Comment }> {
    const result = await query(
      `INSERT INTO post_comments (post_id, user_id, parent_comment_id, content)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [postId, userId, commentData.parent_comment_id, commentData.content]
    );

    return {
      success: true,
      message: 'Comment added successfully',
      comment: result.rows[0]
    };
  }

  // Update comment
  async updateComment(userId: string, commentId: string, content: string): Promise<{ success: boolean; message: string; comment: Comment }> {
    const result = await query(
      `UPDATE post_comments 
       SET content = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING *`,
      [content, commentId, userId]
    );

    throwIf(result.rows.length === 0, 'Comment not found or access denied', 404, 'COMMENT_NOT_FOUND');

    return {
      success: true,
      message: 'Comment updated successfully',
      comment: result.rows[0]
    };
  }

  // Delete comment
  async deleteComment(userId: string, commentId: string): Promise<{ success: boolean; message: string }> {
    const result = await query(
      'DELETE FROM post_comments WHERE id = $1 AND user_id = $2',
      [commentId, userId]
    );

    throwIf(result.rowCount === 0, 'Comment not found or access denied', 404, 'COMMENT_NOT_FOUND');

    return {
      success: true,
      message: 'Comment deleted successfully'
    };
  }

  // Get user's posts
  async getUserPosts(userId: string, options: any = {}): Promise<{ success: boolean; posts: Post[]; total: number; pagination: any }> {
    const { limit = 20, offset = 0 } = options;

    // Get total count
    const countResult = await query(
      'SELECT COUNT(*) FROM posts WHERE user_id = $1',
      [userId]
    );
    const total = parseInt(countResult.rows[0].count);

    // Get posts
    const postsResult = await query(
      `SELECT * FROM posts 
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    return {
      success: true,
      posts: postsResult.rows,
      total,
      pagination: {
        limit,
        offset,
        total,
        pages: Math.ceil(total / limit),
        current_page: Math.floor(offset / limit) + 1
      }
    };
  }

  // Get user's bookmarked posts
  async getUserBookmarks(userId: string, options: any = {}): Promise<{ success: boolean; posts: Post[]; total: number; pagination: any }> {
    const { limit = 20, offset = 0 } = options;

    // Get total count
    const countResult = await query(
      `SELECT COUNT(*) FROM post_bookmarks pb
       JOIN posts p ON pb.post_id = p.id
       WHERE pb.user_id = $1 AND p.is_public = true`,
      [userId]
    );
    const total = parseInt(countResult.rows[0].count);

    // Get bookmarked posts
    const postsResult = await query(
      `SELECT p.*, u.display_name, u.username, u.avatar_url, pb.created_at as bookmarked_at
       FROM post_bookmarks pb
       JOIN posts p ON pb.post_id = p.id
       JOIN users u ON p.user_id = u.id
       WHERE pb.user_id = $1 AND p.is_public = true
       ORDER BY pb.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    return {
      success: true,
      posts: postsResult.rows,
      total,
      pagination: {
        limit,
        offset,
        total,
        pages: Math.ceil(total / limit),
        current_page: Math.floor(offset / limit) + 1
      }
    };
  }
} 