-- Wearable Smart Wardrobe App Database Schema
-- Based on PRD requirements: Authentication, Wardrobe, Suggestions, Feed, Analytics, etc.

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For text search

-- =============================================
-- USERS & AUTHENTICATION
-- =============================================

-- Users table (replaces Supabase auth.users)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT, -- NULL for OAuth users
    display_name VARCHAR(100),
    username VARCHAR(50) UNIQUE,
    avatar_url TEXT,
    
    -- OAuth fields
    google_id VARCHAR(255) UNIQUE,
    apple_id VARCHAR(255) UNIQUE,
    
    -- Profile settings
    style_aesthetic VARCHAR(50) DEFAULT 'casual', -- minimalist, streetwear, old_money, vintage, casual
    preferred_colors TEXT[], -- Array of preferred colors
    avoid_colors TEXT[], -- Array of colors to avoid
    comfort_level INTEGER DEFAULT 5 CHECK (comfort_level >= 1 AND comfort_level <= 10),
    formality_preference VARCHAR(20) DEFAULT 'balanced', -- casual, formal, balanced
    weather_sensitivity BOOLEAN DEFAULT true,
    
    -- Account status
    email_verified BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    is_premium BOOLEAN DEFAULT false,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE,
    
    -- Constraints
    CONSTRAINT valid_style CHECK (style_aesthetic IN ('minimalist', 'streetwear', 'old_money', 'vintage', 'casual', 'formal')),
    CONSTRAINT valid_formality CHECK (formality_preference IN ('casual', 'formal', 'balanced'))
);

-- User sessions for JWT refresh tokens
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token TEXT NOT NULL,
    device_info JSONB, -- Browser, OS, etc.
    ip_address INET,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- WARDROBE MANAGEMENT
-- =============================================

-- Clothing items
CREATE TABLE clothing_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Basic info
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL, -- tops, bottoms, dresses, outerwear, shoes, accessories
    subcategory VARCHAR(50), -- shirt, jeans, sneakers, etc.
    brand VARCHAR(100),
    size VARCHAR(20),
    
    -- Visual properties
    primary_color VARCHAR(50) NOT NULL,
    secondary_colors TEXT[], -- Additional colors
    pattern VARCHAR(50), -- solid, stripes, floral, etc.
    material VARCHAR(100), -- cotton, denim, leather, etc.
    
    -- Style attributes
    style_tags TEXT[] NOT NULL, -- casual, formal, vintage, etc.
    season TEXT[] DEFAULT ARRAY['spring', 'summer', 'fall', 'winter'], -- Applicable seasons
    weather_conditions TEXT[] DEFAULT ARRAY['sunny', 'cloudy', 'rainy'], -- Weather suitability
    
    -- Care & maintenance
    care_instructions TEXT,
    washing_temperature INTEGER,
    dry_clean_only BOOLEAN DEFAULT false,
    
    -- Usage tracking
    wear_count INTEGER DEFAULT 0,
    last_worn DATE,
    purchase_date DATE,
    price DECIMAL(10,2),
    
    -- Images
    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    background_removed_url TEXT, -- After AI processing
    
    -- AI analysis results
    ai_tags JSONB, -- Results from AI image recognition
    ai_confidence DECIMAL(3,2), -- AI confidence score (0.00-1.00)
    
    -- Status
    is_favorite BOOLEAN DEFAULT false,
    is_archived BOOLEAN DEFAULT false,
    condition VARCHAR(20) DEFAULT 'good', -- excellent, good, fair, poor
    
    -- Search optimization
    search_vector tsvector,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT valid_category CHECK (category IN ('tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories', 'underwear', 'sleepwear', 'activewear', 'formal')),
    CONSTRAINT valid_condition CHECK (condition IN ('excellent', 'good', 'fair', 'poor')),
    CONSTRAINT valid_ai_confidence CHECK (ai_confidence >= 0.00 AND ai_confidence <= 1.00)
);

-- =============================================
-- OUTFIT SUGGESTIONS
-- =============================================

-- Daily outfit suggestions
CREATE TABLE daily_suggestions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Suggestion details
    date DATE NOT NULL,
    occasion VARCHAR(100) DEFAULT 'daily', -- work, casual, date, formal, etc.
    
    -- Weather context
    weather_data JSONB, -- Temperature, condition, humidity, etc.
    location_data JSONB, -- City, coordinates, etc.
    
    -- Outfit composition
    primary_outfit JSONB NOT NULL, -- Array of clothing item IDs with styling info
    alternative_outfits JSONB, -- Alternative outfit options
    
    -- AI reasoning
    styling_tips TEXT[],
    color_reasoning TEXT,
    weather_reasoning TEXT,
    style_reasoning TEXT,
    
    -- User feedback
    user_rating INTEGER CHECK (user_rating >= 1 AND user_rating <= 5),
    user_feedback TEXT,
    was_worn BOOLEAN DEFAULT false,
    was_liked BOOLEAN DEFAULT false,
    
    -- Algorithm metadata
    algorithm_version VARCHAR(20) DEFAULT '1.0',
    generation_time_ms INTEGER,
    confidence_score DECIMAL(3,2),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one suggestion per user per day
    UNIQUE(user_id, date)
);

-- Outfit combinations (for tracking what works well together)
CREATE TABLE outfit_combinations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    name VARCHAR(255), -- User-given name or auto-generated
    clothing_item_ids UUID[] NOT NULL, -- Array of clothing item IDs
    occasion_tags TEXT[], -- work, casual, date, etc.
    season_tags TEXT[], -- spring, summer, fall, winter
    
    -- User engagement
    times_worn INTEGER DEFAULT 0,
    last_worn DATE,
    user_rating INTEGER CHECK (user_rating >= 1 AND user_rating <= 5),
    is_favorite BOOLEAN DEFAULT false,
    
    -- Analytics
    color_harmony_score DECIMAL(3,2),
    style_consistency_score DECIMAL(3,2),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- SOCIAL FEATURES (FEED)
-- =============================================

-- User posts (outfit sharing)
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Content
    description TEXT NOT NULL,
    image_url TEXT NOT NULL,
    clothing_item_ids UUID[], -- Referenced clothing items
    tags TEXT[], -- User-added tags
    
    -- Location & context
    occasion VARCHAR(100),
    location TEXT, -- City/venue if shared
    weather_context JSONB,
    
    -- Engagement
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0,
    bookmarks_count INTEGER DEFAULT 0,
    
    -- Visibility
    is_public BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    
    -- Moderation
    is_flagged BOOLEAN DEFAULT false,
    moderation_status VARCHAR(20) DEFAULT 'approved', -- pending, approved, rejected
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_moderation_status CHECK (moderation_status IN ('pending', 'approved', 'rejected'))
);

-- Post interactions
CREATE TABLE post_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(post_id, user_id)
);

CREATE TABLE post_bookmarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(post_id, user_id)
);

CREATE TABLE post_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_comment_id UUID REFERENCES post_comments(id) ON DELETE CASCADE, -- For replies
    
    content TEXT NOT NULL,
    is_flagged BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- MOODBOARDS
-- =============================================

CREATE TABLE moodboards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    name VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Grid configuration
    grid_layout JSONB NOT NULL, -- Grid structure and item positions
    clothing_item_ids UUID[], -- Items in the moodboard
    
    -- Sharing
    is_public BOOLEAN DEFAULT false,
    share_token VARCHAR(255) UNIQUE, -- For read-only public links
    view_count INTEGER DEFAULT 0,
    
    -- Export tracking
    exported_as_png BOOLEAN DEFAULT false,
    exported_as_pdf BOOLEAN DEFAULT false,
    last_exported TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- STORE INTEGRATION
-- =============================================

-- Partner stores/retailers
CREATE TABLE stores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    name VARCHAR(255) NOT NULL,
    description TEXT,
    logo_url TEXT,
    website_url TEXT,
    
    -- Location
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100),
    postal_code VARCHAR(20),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    
    -- Categories
    categories TEXT[], -- clothing, shoes, accessories, etc.
    style_tags TEXT[], -- minimalist, vintage, luxury, etc.
    price_range VARCHAR(20), -- budget, mid-range, luxury
    
    -- API integration
    api_endpoint TEXT,
    api_key_required BOOLEAN DEFAULT false,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Store product suggestions
CREATE TABLE store_suggestions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
    
    -- Product info
    product_name VARCHAR(255) NOT NULL,
    product_url TEXT,
    image_url TEXT,
    price DECIMAL(10,2),
    discounted_price DECIMAL(10,2),
    discount_percentage INTEGER,
    
    -- Matching context
    suggested_for TEXT, -- 'wardrobe_gap', 'style_match', 'seasonal_refresh'
    matching_items UUID[], -- Clothing items this complements
    style_tags TEXT[],
    
    -- Tracking
    clicks_count INTEGER DEFAULT 0,
    purchases_count INTEGER DEFAULT 0,
    
    -- Freshness
    expires_at TIMESTAMP WITH TIME ZONE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- ANALYTICS & TRACKING
-- =============================================

-- Outfit wear logs
CREATE TABLE outfit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Outfit details
    clothing_item_ids UUID[] NOT NULL,
    occasion VARCHAR(100),
    date_worn DATE NOT NULL,
    
    -- Context
    weather_data JSONB,
    location TEXT,
    
    -- User feedback
    comfort_rating INTEGER CHECK (comfort_rating >= 1 AND comfort_rating <= 5),
    style_rating INTEGER CHECK (style_rating >= 1 AND style_rating <= 5),
    overall_rating INTEGER CHECK (overall_rating >= 1 AND overall_rating <= 5),
    notes TEXT,
    
    -- Photos
    photo_url TEXT, -- User's photo of the outfit
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User activity tracking
CREATE TABLE user_activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    activity_type VARCHAR(50) NOT NULL, -- login, upload_item, view_suggestion, etc.
    activity_data JSONB, -- Additional context data
    
    -- Session tracking
    session_id VARCHAR(255),
    device_info JSONB,
    ip_address INET,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- NOTIFICATIONS
-- =============================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Content
    type VARCHAR(50) NOT NULL, -- suggestion_ready, item_unworn, outfit_liked, etc.
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    
    -- Data
    data JSONB, -- Additional notification data
    action_url TEXT, -- Deep link to relevant screen
    
    -- Status
    is_read BOOLEAN DEFAULT false,
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMP WITH TIME ZONE,
    
    -- Channels
    send_push BOOLEAN DEFAULT true,
    send_email BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- USER PREFERENCES & ACTIVITY
-- =============================================

-- User preferences table
CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Notification settings
    notification_preferences JSONB DEFAULT '{}',
    
    -- Privacy settings
    privacy_settings JSONB DEFAULT '{}',
    
    -- UI preferences
    theme VARCHAR(20) DEFAULT 'auto', -- light, dark, auto
    language VARCHAR(10) DEFAULT 'en',
    timezone VARCHAR(50) DEFAULT 'UTC',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id)
);

-- User activities table (already exists in schema, but adding index)
-- This table is already defined above in the analytics section

-- Add missing columns to users table for preferences compatibility
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS location VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS website VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date DATE;

-- Add missing columns for auth
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verification_token VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_token VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_expires TIMESTAMP WITH TIME ZONE;

-- =============================================
-- CACHING & PERFORMANCE
-- =============================================

-- Weather cache
CREATE TABLE weather_cache (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_key VARCHAR(255) NOT NULL, -- City name or coordinates
    weather_data JSONB NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(location_key)
);

-- AI processing cache
CREATE TABLE ai_processing_cache (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    image_hash VARCHAR(255) NOT NULL, -- Hash of the image
    processing_type VARCHAR(50) NOT NULL, -- background_removal, recognition, etc.
    result_data JSONB NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(image_hash, processing_type)
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- Users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_google_id ON users(google_id);
CREATE INDEX idx_users_apple_id ON users(apple_id);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Clothing items
CREATE INDEX idx_clothing_items_user_id ON clothing_items(user_id);
CREATE INDEX idx_clothing_items_category ON clothing_items(category);
CREATE INDEX idx_clothing_items_style_tags ON clothing_items USING GIN(style_tags);
CREATE INDEX idx_clothing_items_colors ON clothing_items(primary_color);
CREATE INDEX idx_clothing_items_last_worn ON clothing_items(last_worn);
CREATE INDEX idx_clothing_items_wear_count ON clothing_items(wear_count);
CREATE INDEX idx_clothing_items_search ON clothing_items USING GIN(search_vector);
CREATE INDEX idx_clothing_items_created_at ON clothing_items(created_at);

-- Daily suggestions
CREATE INDEX idx_daily_suggestions_user_date ON daily_suggestions(user_id, date);
CREATE INDEX idx_daily_suggestions_date ON daily_suggestions(date);

-- Posts
CREATE INDEX idx_posts_user_id ON posts(user_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_posts_public ON posts(is_public, created_at DESC);

-- Post interactions
CREATE INDEX idx_post_likes_post_id ON post_likes(post_id);
CREATE INDEX idx_post_bookmarks_user_id ON post_bookmarks(user_id);
CREATE INDEX idx_post_comments_post_id ON post_comments(post_id);

-- Moodboards
CREATE INDEX idx_moodboards_user_id ON moodboards(user_id);
CREATE INDEX idx_moodboards_public ON moodboards(is_public);
CREATE INDEX idx_moodboards_share_token ON moodboards(share_token);

-- Store suggestions
CREATE INDEX idx_store_suggestions_user_id ON store_suggestions(user_id);
CREATE INDEX idx_store_suggestions_expires ON store_suggestions(expires_at);

-- Outfit logs
CREATE INDEX idx_outfit_logs_user_date ON outfit_logs(user_id, date_worn);
CREATE INDEX idx_outfit_logs_date ON outfit_logs(date_worn);

-- User activities
CREATE INDEX idx_user_activities_type_date ON user_activities(user_id, activity_type, created_at);
CREATE INDEX idx_user_activities_date ON user_activities(created_at);

-- Notifications
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read, created_at);

-- AI Stylist indexes
CREATE INDEX idx_stylist_sessions_user_id ON stylist_sessions(user_id);
CREATE INDEX idx_stylist_sessions_updated_at ON stylist_sessions(updated_at DESC);
CREATE INDEX idx_stylist_feedback_user_id ON stylist_feedback(user_id);
CREATE INDEX idx_stylist_feedback_session_id ON stylist_feedback(session_id);
CREATE INDEX idx_style_quiz_responses_user_id ON style_quiz_responses(user_id);
CREATE INDEX idx_style_quiz_responses_quiz_id ON style_quiz_responses(quiz_id);

-- =============================================
-- TRIGGERS & FUNCTIONS
-- =============================================

-- Update timestamps automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to all tables with updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_clothing_items_updated_at BEFORE UPDATE ON clothing_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_daily_suggestions_updated_at BEFORE UPDATE ON daily_suggestions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_outfit_combinations_updated_at BEFORE UPDATE ON outfit_combinations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_post_comments_updated_at BEFORE UPDATE ON post_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_moodboards_updated_at BEFORE UPDATE ON moodboards FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_stores_updated_at BEFORE UPDATE ON stores FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_store_suggestions_updated_at BEFORE UPDATE ON store_suggestions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Update search vector for clothing items
CREATE OR REPLACE FUNCTION update_clothing_search_vector()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector := to_tsvector('english', 
        COALESCE(NEW.name, '') || ' ' ||
        COALESCE(NEW.category, '') || ' ' ||
        COALESCE(NEW.subcategory, '') || ' ' ||
        COALESCE(NEW.brand, '') || ' ' ||
        COALESCE(NEW.primary_color, '') || ' ' ||
        COALESCE(array_to_string(NEW.style_tags, ' '), '') || ' ' ||
        COALESCE(NEW.material, '')
    );
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_clothing_items_search_vector 
    BEFORE INSERT OR UPDATE ON clothing_items 
    FOR EACH ROW EXECUTE FUNCTION update_clothing_search_vector();

-- Update post engagement counts
CREATE OR REPLACE FUNCTION update_post_likes_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_post_likes_count_trigger
    AFTER INSERT OR DELETE ON post_likes
    FOR EACH ROW EXECUTE FUNCTION update_post_likes_count();

CREATE OR REPLACE FUNCTION update_post_comments_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_post_comments_count_trigger
    AFTER INSERT OR DELETE ON post_comments
    FOR EACH ROW EXECUTE FUNCTION update_post_comments_count();

-- =============================================
-- AI STYLIST FEATURES
-- =============================================

-- AI Stylist chat sessions
CREATE TABLE stylist_sessions (
    id VARCHAR(255) PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    messages JSONB DEFAULT '[]'::jsonb, -- Array of message objects
    context JSONB DEFAULT '{}'::jsonb, -- User context (style, preferences, etc.)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Stylist feedback and ratings
CREATE TABLE stylist_feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id VARCHAR(255) REFERENCES stylist_sessions(id) ON DELETE CASCADE,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    feedback TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Style quiz responses
CREATE TABLE style_quiz_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quiz_id VARCHAR(255) NOT NULL,
    question_id INTEGER NOT NULL,
    answer TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- INITIAL DATA
-- =============================================

-- Insert default stores (can be updated via admin)
INSERT INTO stores (name, description, categories, style_tags, price_range, is_featured) VALUES
    ('Zara', 'Fast fashion retailer with trendy styles', ARRAY['clothing', 'shoes', 'accessories'], ARRAY['trendy', 'modern', 'affordable'], 'mid-range', true),
    ('H&M', 'Affordable fashion for everyone', ARRAY['clothing', 'accessories'], ARRAY['casual', 'trendy', 'affordable'], 'budget', true),
    ('Uniqlo', 'High-quality basics and essentials', ARRAY['clothing'], ARRAY['minimalist', 'casual', 'quality'], 'mid-range', true),
    ('Nike', 'Athletic wear and sneakers', ARRAY['activewear', 'shoes'], ARRAY['athletic', 'streetwear'], 'mid-range', true),
    ('Adidas', 'Sports and lifestyle brand', ARRAY['activewear', 'shoes'], ARRAY['athletic', 'streetwear'], 'mid-range', true);

-- =============================================
-- VIEWS FOR COMMON QUERIES
-- =============================================

-- User wardrobe statistics
CREATE VIEW user_wardrobe_stats AS
SELECT 
    user_id,
    COUNT(*) as total_items,
    COUNT(DISTINCT category) as categories_count,
    COUNT(*) FILTER (WHERE last_worn IS NULL OR last_worn < CURRENT_DATE - INTERVAL '30 days') as unworn_items,
    COUNT(*) FILTER (WHERE wear_count = 0) as never_worn_items,
    AVG(wear_count) as avg_wear_count,
    COUNT(*) FILTER (WHERE is_favorite = true) as favorite_items
FROM clothing_items 
WHERE is_archived = false
GROUP BY user_id;

-- Popular clothing combinations
CREATE VIEW popular_combinations AS
SELECT 
    clothing_item_ids,
    COUNT(*) as usage_count,
    AVG(user_rating) as avg_rating,
    array_agg(DISTINCT occasion_tags) as occasions
FROM outfit_combinations 
WHERE user_rating >= 4
GROUP BY clothing_item_ids
HAVING COUNT(*) >= 3
ORDER BY usage_count DESC, avg_rating DESC;

COMMENT ON DATABASE wearable_db IS 'Wearable Smart Wardrobe App - Complete database schema with users, wardrobe, suggestions, social features, and analytics'; 