import { useNavigate } from 'react-router-dom';
import { 
  Camera, 
  Sparkles, 
  Palette, 
  BarChart3, 
  Share2, 
  Cloud,
  Shirt,
  Heart
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const FeaturesSection = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const handleGetStarted = () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to get started",
        description: "Please sign in to start building your smart wardrobe and get personalized recommendations.",
      });
      navigate('/signin', { state: { from: { pathname: '/wardrobe' } } });
      return;
    }
    navigate('/wardrobe');
  };

  const features = [
    {
      icon: Camera,
      title: 'Smart Upload & Tagging',
      description: 'Upload photos of your clothes and let AI automatically tag them by type, color, and style.',
      color: 'bg-primary'
    },
    {
      icon: Cloud,
      title: 'Weather-Based Suggestions',
      description: 'Get daily outfit recommendations based on weather conditions and your personal style.',
      color: 'bg-accent-olive'
    },
    {
      icon: Palette,
      title: 'Style Aesthetics',
      description: 'Choose from curated aesthetics like Minimalist, Old Money, Streetwear, and Vintage.',
      color: 'bg-secondary-foreground'
    },
    {
      icon: Sparkles,
      title: 'Styling Tips & Care',
      description: 'Receive expert styling advice and clothing care tips for every outfit suggestion.',
      color: 'bg-accent-olive'
    },
    {
      icon: BarChart3,
      title: 'Wear Frequency Tracker',
      description: 'Track how often you wear items and get reminders to rotate or refresh your wardrobe.',
      color: 'bg-primary'
    },
    {
      icon: Share2,
      title: 'Outfit Sharing',
      description: 'Create moodboards and share your favorite looks with friends via public links.',
      color: 'bg-secondary-foreground'
    }
  ];

  return (
    <section className="py-20 bg-surface">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted text-sm font-medium text-muted-foreground mb-4">
            <Shirt className="w-4 h-4" />
            Smart Wardrobe Features
          </div>
          <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6">
            Everything you need to
            <span className="block text-primary">style smarter</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            From AI-powered tagging to daily outfit suggestions, Wearable transforms 
            how you interact with your wardrobe.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="neomorphic-card p-8 bg-surface-raised hover:shadow-lg transition-all duration-300 group"
            >
              {/* Icon */}
              <div className={`w-12 h-12 ${feature.color} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                <feature.icon className="w-6 h-6 text-white" />
              </div>

              {/* Content */}
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <div className="neomorphic-card p-8 bg-gradient-to-r from-primary to-primary-soft text-primary-foreground rounded-2xl max-w-2xl mx-auto">
            <Heart className="w-12 h-12 mx-auto mb-4 opacity-80" />
            <h3 className="text-2xl font-bold mb-4">
              Ready to transform your wardrobe?
            </h3>
            <p className="text-primary-foreground/80 mb-6">
              Join thousands of users who've already simplified their daily styling routine.
            </p>
            <button 
              onClick={handleGetStarted}
              className="bg-white text-primary px-8 py-3 rounded-xl font-semibold hover:shadow-lg transition-all duration-200"
            >
              Get Started Free
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;