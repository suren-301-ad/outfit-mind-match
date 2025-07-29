import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, Plus, Upload, X, Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const Feed = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  
  const [likedPosts, setLikedPosts] = useState<Set<number>>(new Set());
  const [bookmarkedPosts, setBookmarkedPosts] = useState<Set<number>>(new Set());
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [postData, setPostData] = useState({
    description: '',
    tags: '',
    items: '',
    image: null as string | null
  });

  const posts = [
    {
      id: 1,
      user: {
        name: "Emma Wilson",
        avatar: "https://images.unsplash.com/photo-1494790108755-2616b96a8ab7?w=150&h=150&fit=crop&crop=face",
        verified: true
      },
      outfit: {
        description: "Casual Friday vibes! Love mixing vintage pieces with modern accessories 💫",
        image: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=600&h=800&fit=crop",
        tags: ["Casual", "Vintage", "Friday"],
        items: ["Vintage denim jacket", "White cotton tee", "High-waist jeans", "Leather boots"]
      },
      stats: { likes: 142, comments: 23 },
      timeAgo: "2h"
    },
    {
      id: 2,
      user: {
        name: "Sophie Chen",
        avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
        verified: false
      },
      outfit: {
        description: "Ready for date night ✨ Went for an elegant but not too formal look",
        image: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&h=800&fit=crop",
        tags: ["Date Night", "Elegant", "Formal"],
        items: ["Black midi dress", "Gold jewelry", "Nude heels", "Small crossbody bag"]
      },
      stats: { likes: 89, comments: 15 },
      timeAgo: "4h"
    },
    {
      id: 3,
      user: {
        name: "Alex Rivera",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
        verified: true
      },
      outfit: {
        description: "Street style inspiration from Tokyo 🏙️ Bold patterns and vibrant colors",
        image: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=600&h=800&fit=crop",
        tags: ["Streetwear", "Bold", "Tokyo"],
        items: ["Graphic oversized tee", "Cargo pants", "Chunky sneakers", "Statement cap"]
      },
      stats: { likes: 256, comments: 41 },
      timeAgo: "6h"
    },
    {
      id: 4,
      user: {
        name: "Maya Patel",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face",
        verified: false
      },
      outfit: {
        description: "Business meeting ready! Power dressing with a feminine touch 💼",
        image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&h=800&fit=crop",
        tags: ["Business", "Professional", "Power"],
        items: ["Tailored blazer", "Silk blouse", "Pencil skirt", "Classic pumps"]
      },
      stats: { likes: 178, comments: 32 },
      timeAgo: "8h"
    }
  ];

  const handleLike = (postId: number) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to like posts and interact with the community.",
      });
      navigate('/signin', { state: { from: { pathname: '/feed' } } });
      return;
    }

    const newLikedPosts = new Set(likedPosts);
    if (likedPosts.has(postId)) {
      newLikedPosts.delete(postId);
      toast({
        title: "Post unliked",
        description: "Removed from your liked posts.",
      });
    } else {
      newLikedPosts.add(postId);
      toast({
        title: "Post liked!",
        description: "Added to your liked posts.",
      });
    }
    setLikedPosts(newLikedPosts);
  };

  const handleBookmark = (postId: number) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to bookmark posts.",
      });
      navigate('/signin', { state: { from: { pathname: '/feed' } } });
      return;
    }

    const newBookmarkedPosts = new Set(bookmarkedPosts);
    if (bookmarkedPosts.has(postId)) {
      newBookmarkedPosts.delete(postId);
      toast({
        title: "Bookmark removed",
        description: "Removed from your saved posts.",
      });
    } else {
      newBookmarkedPosts.add(postId);
      toast({
        title: "Post bookmarked!",
        description: "Saved to your bookmarks.",
      });
    }
    setBookmarkedPosts(newBookmarkedPosts);
  };

  const handleComment = (postId: number) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to comment on posts.",
      });
      navigate('/signin', { state: { from: { pathname: '/feed' } } });
      return;
    }
    // Comment functionality would go here
    toast({
      title: "Comment feature",
      description: "Comment functionality coming soon!",
    });
  };

  const handleShare = (postId: number) => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to share posts.",
      });
      navigate('/signin', { state: { from: { pathname: '/feed' } } });
      return;
    }
    // Share functionality would go here
    toast({
      title: "Share feature",
      description: "Share functionality coming soon!",
    });
  };

  const handleCreatePost = () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to create and share your outfits.",
      });
      navigate('/signin', { state: { from: { pathname: '/feed' } } });
      return;
    }
    setIsPostModalOpen(true);
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPostData(prev => ({
          ...prev,
          image: e.target?.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    field: 'description' | 'tags' | 'items'
  ) => {
    setPostData(prev => ({
      ...prev,
      [field]: e.target.value
    }));
  };

  const handleSubmitPost = () => {
    if (!postData.description.trim()) {
      toast({
        title: "Description required",
        description: "Please add a description for your outfit post.",
        variant: "destructive",
      });
      return;
    }

    // Here you would typically send to API
    toast({
      title: "Post created!",
      description: "Your outfit has been shared with the community.",
    });
    
    setIsPostModalOpen(false);
    setPostData({
      description: '',
      tags: '',
      items: '',
      image: null
    });
  };

  const handleClearImage = () => {
    setPostData(prev => ({
      ...prev,
      image: null
    }));
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="md:ml-64 p-4 md:p-6">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Outfit Feed</h1>
              <p className="text-muted-foreground text-sm md:text-base">Discover style inspiration from the community</p>
            </div>
            <Button 
              onClick={handleCreatePost}
              className="neomorphic-button bg-primary text-primary-foreground"
            >
              <Plus className="w-4 h-4 mr-2" />
              Post Outfit
            </Button>
            
            <Dialog open={isPostModalOpen} onOpenChange={setIsPostModalOpen}>
              <DialogContent className="sm:max-w-[500px] bg-background border shadow-lg">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">Share Your Outfit</DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4">
                  {/* Image Upload */}
                  <div className="space-y-2">
                    <Label htmlFor="image-upload" className="text-sm font-medium">
                      Outfit Photo
                    </Label>
                    {!postData.image ? (
                      <div className="border-2 border-dashed border-muted-foreground/50 rounded-lg p-8 text-center hover:border-muted-foreground/80 transition-colors">
                        <Camera className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground mb-2">
                          Click to upload an outfit photo
                        </p>
                        <label htmlFor="image-upload" className="cursor-pointer">
                          <Button variant="outline" size="sm" className="pointer-events-none">
                            <Upload className="w-4 h-4 mr-2" />
                            Choose File
                          </Button>
                        </label>
                        <input
                          id="image-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </div>
                    ) : (
                      <div className="relative">
                        <img
                          src={postData.image}
                          alt="Outfit preview"
                          className="w-full h-48 object-cover rounded-lg"
                        />
                        <Button
                          variant="destructive"
                          size="sm"
                          className="absolute top-2 right-2"
                          onClick={handleClearImage}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-medium">
                      Description
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Tell us about your outfit..."
                      value={postData.description}
                      onChange={(e) => handleInputChange(e, 'description')}
                      className="min-h-[80px]"
                    />
                  </div>

                  {/* Tags */}
                  <div className="space-y-2">
                    <Label htmlFor="tags" className="text-sm font-medium">
                      Tags
                    </Label>
                    <Input
                      id="tags"
                      placeholder="casual, summer, vintage (comma separated)"
                      value={postData.tags}
                      onChange={(e) => handleInputChange(e, 'tags')}
                    />
                  </div>

                  {/* Items */}
                  <div className="space-y-2">
                    <Label htmlFor="items" className="text-sm font-medium">
                      Items Worn
                    </Label>
                    <Input
                      id="items"
                      placeholder="jeans, white tee, sneakers (comma separated)"
                      value={postData.items}
                      onChange={(e) => handleInputChange(e, 'items')}
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => setIsPostModalOpen(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSubmitPost}
                      disabled={!postData.image || !postData.description}
                      className="flex-1 bg-primary text-primary-foreground"
                    >
                      Share Outfit
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Feed */}
          <div className="space-y-6">
            {posts.map((post) => (
              <Card key={post.id} className="neomorphic-card p-0 overflow-hidden">
                {/* Post Header */}
                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <img 
                        src={post.user.avatar} 
                        alt={post.user.name}
                        className="w-full h-full object-cover"
                      />
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{post.user.name}</span>
                        {post.user.verified && (
                          <div className="w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                            <span className="text-white text-xs">✓</span>
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">{post.timeAgo}</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>

                {/* Outfit Image */}
                <div className="relative">
                  <img
                    src={post.outfit.image}
                    alt="Outfit"
                    className="w-full h-96 object-cover"
                  />
                </div>

                {/* Post Actions */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleLike(post.id)}
                        className={`p-2 ${likedPosts.has(post.id) ? 'text-red-500' : 'text-muted-foreground'}`}
                      >
                        <Heart className={`w-5 h-5 ${likedPosts.has(post.id) ? 'fill-current' : ''}`} />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleComment(post.id)}
                        className="p-2 text-muted-foreground"
                      >
                        <MessageCircle className="w-5 h-5" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleShare(post.id)}
                        className="p-2 text-muted-foreground"
                      >
                        <Share2 className="w-5 h-5" />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleBookmark(post.id)}
                      className={`p-2 ${bookmarkedPosts.has(post.id) ? 'text-primary' : 'text-muted-foreground'}`}
                    >
                      <Bookmark className={`w-5 h-5 ${bookmarkedPosts.has(post.id) ? 'fill-current' : ''}`} />
                    </Button>
                  </div>

                  {/* Like count */}
                  <p className="text-sm font-medium text-foreground mb-2">
                    {post.stats.likes + (likedPosts.has(post.id) ? 1 : 0)} likes
                  </p>

                  {/* Caption */}
                  <p className="text-sm text-foreground mb-3">
                    <span className="font-medium">{post.user.name}</span> {post.outfit.description}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {post.outfit.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        #{tag.toLowerCase()}
                      </Badge>
                    ))}
                  </div>

                  {/* Items */}
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Items worn:</p>
                    <div className="flex flex-wrap gap-1">
                      {post.outfit.items.map((item, index) => (
                        <span key={index} className="text-xs text-foreground">
                          {item}{index < post.outfit.items.length - 1 ? ' • ' : ''}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Comments preview */}
                  {post.stats.comments > 0 && (
                    <Button 
                      variant="ghost" 
                      onClick={() => handleComment(post.id)}
                      className="text-muted-foreground p-0 h-auto mt-2 text-sm"
                    >
                      View all {post.stats.comments} comments
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Load More */}
          <div className="text-center py-8">
            <Button variant="outline" className="neomorphic-button">
              Load More Posts
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Feed;