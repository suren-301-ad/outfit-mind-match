import { Button } from '@/components/ui/button';
import { Sparkles, Camera, Palette } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import heroImage from '../assets/hero-wardrobe.jpg';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import WeatherOutfitVisualizer from './WeatherOutfitVisualizer';

const HeroSection = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const handleStartWardrobe = () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to start building your smart wardrobe.",
      });
      navigate('/signin', { state: { from: { pathname: '/wardrobe' } } });
      return;
    }
    navigate('/wardrobe');
  };

  const handleSeeDailyLooks = () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue", 
        description: "Please sign in to see personalized daily outfit suggestions.",
      });
      navigate('/signin', { state: { from: { pathname: '/suggestions' } } });
      return;
    }
    navigate('/suggestions');
  };

  return (
    <section className="relative min-h-screen flex items-center gradient-hero overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0">
        <img
          src="/src/assets/hero-wardrobe.jpg"
          alt="Stylish wardrobe"
          className="w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-background/90 to-secondary/80" />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Column - Text Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface/80 neomorphic-card text-sm font-medium text-muted-foreground">
                <Sparkles className="w-4 h-4" />
                AI-Powered Fashion Assistant
              </div>
              
              <h1 className="text-5xl lg:text-7xl font-bold text-foreground leading-tight">
                Your
                <span className="block text-primary">Smart</span>
                <span className="block text-accent-olive">Wardrobe</span>
              </h1>
              
              <p className="text-xl text-muted-foreground max-w-xl leading-relaxed">
                Organize, style, and upgrade your clothing with AI-powered suggestions. 
                Never wonder what to wear again.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                onClick={handleStartWardrobe}
                size="lg" 
                className="neomorphic-button bg-primary text-primary-foreground hover:bg-primary-soft text-lg px-8 py-4"
              >
                <Camera className="w-5 h-5 mr-2" />
                Start Your Wardrobe
              </Button>
              
              <Button 
                onClick={handleSeeDailyLooks}
                variant="outline" 
                size="lg" 
                className="neomorphic-button bg-surface text-foreground border-border text-lg px-8 py-4"
              >
                <Palette className="w-5 h-5 mr-2" />
                See Daily Looks
              </Button>
            </div>

            {/* Feature Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">50K+</div>
                <div className="text-sm text-muted-foreground">Outfits Created</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">95%</div>
                <div className="text-sm text-muted-foreground">Style Match Rate</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">30min</div>
                <div className="text-sm text-muted-foreground">Daily Time Saved</div>
              </div>
            </div>
          </div>

          {/* Right Column - Visual Elements */}
          <div className="relative flex flex-col justify-start">
            {/* Floating Cards */}
            <div className="space-y-6">
              {/* Weather Outfit Visualizer - Aligned with AI badge */}
              <div>
                <WeatherOutfitVisualizer />
              </div>

              {/* Style Preference and Analytics Cards in one row */}
              <div className="grid grid-cols-2 gap-4">
                {/* Style Preference Card */}
                <div className="neomorphic-card p-6 bg-surface-raised float" style={{ animationDelay: '1s' }}>
                  <div className="font-semibold text-foreground mb-3">Your Style</div>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-3 py-1 bg-accent text-accent-foreground rounded-full text-sm">Minimalist</span>
                    <span className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm">Casual</span>
                    <span className="px-3 py-1 bg-muted text-muted-foreground rounded-full text-sm">Vintage</span>
                  </div>
                </div>

                {/* Analytics Card */}
                <div className="neomorphic-card p-6 bg-surface-raised float" style={{ animationDelay: '2s' }}>
                  <div className="font-semibold text-foreground mb-3">This Week</div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Items worn</span>
                      <span className="text-sm font-medium">24</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">New combinations</span>
                      <span className="text-sm font-medium">8</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;