import { useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  Thermometer, 
  Shirt, 
  TrendingUp,
  Star,
  Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const DashboardPreview = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const handleTryDashboard = () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to access your personalized dashboard and wardrobe features.",
      });
      navigate('/signin', { state: { from: { pathname: '/wardrobe' } } });
      return;
    }
    navigate('/wardrobe');
  };

  return (
    <section className="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left Column - Dashboard UI */}
          <div className="relative">
            {/* Main Dashboard Card */}
            <div className="neomorphic-card p-8 bg-surface-raised">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-foreground">Today's Suggestions</h3>
                  <p className="text-muted-foreground">Thursday, March 21</p>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Thermometer className="w-4 h-4" />
                  18°C • Cloudy
                </div>
              </div>

              {/* Featured Outfit */}
              <div className="neomorphic-pressed p-6 mb-6 rounded-xl">
                <div className="flex items-center gap-3 mb-4">
                  <Star className="w-5 h-5 text-warning fill-current" />
                  <span className="font-semibold text-foreground">Perfect Match</span>
                  <span className="px-2 py-1 bg-accent text-accent-foreground rounded-full text-xs">95% Match</span>
                </div>
                
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="aspect-square bg-gradient-to-br from-accent to-accent-olive rounded-lg"></div>
                  <div className="aspect-square bg-gradient-to-br from-secondary to-secondary-soft rounded-lg"></div>
                  <div className="aspect-square bg-gradient-to-br from-muted to-muted-dark rounded-lg"></div>
                </div>
                
                <div className="text-sm text-muted-foreground">
                  <strong>Styling tip:</strong> Roll up the sleeves for a casual-chic look
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">24</div>
                  <div className="text-xs text-muted-foreground">Items worn this week</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-accent-olive">8</div>
                  <div className="text-xs text-muted-foreground">New combinations</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-secondary-foreground">12</div>
                  <div className="text-xs text-muted-foreground">Items need washing</div>
                </div>
              </div>
            </div>

            {/* Floating Action Card */}
            <div className="absolute -bottom-4 -right-4 neomorphic-card p-4 bg-primary text-primary-foreground">
              <Button size="sm" className="bg-white text-primary hover:bg-white/90">
                <Plus className="w-4 h-4 mr-2" />
                Add Item
              </Button>
            </div>
          </div>

          {/* Right Column - Content */}
          <div className="space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted text-sm font-medium text-muted-foreground mb-4">
                <Calendar className="w-4 h-4" />
                Smart Dashboard
              </div>
              
              <h2 className="text-4xl lg:text-5xl font-bold text-foreground mb-6">
                Your wardrobe,
                <span className="block text-primary">simplified</span>
              </h2>
              
              <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
                Get a complete overview of your style journey. Track what you wear, 
                discover new combinations, and never run out of outfit ideas.
              </p>
            </div>

            {/* Features List */}
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center mt-1">
                  <Shirt className="w-4 h-4 text-primary-foreground" />
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">AI-Powered Matching</h4>
                  <p className="text-muted-foreground">Smart algorithms consider weather, occasion, and your style preferences.</p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-accent-olive rounded-lg flex items-center justify-center mt-1">
                  <TrendingUp className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Usage Analytics</h4>
                  <p className="text-muted-foreground">Understand your wearing patterns and maximize your wardrobe potential.</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-secondary-foreground rounded-lg flex items-center justify-center mt-1">
                  <Star className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Personalized Tips</h4>
                  <p className="text-muted-foreground">Get styling advice and care instructions tailored to your items.</p>
                </div>
              </div>
            </div>

            {/* CTA */}
            <div className="pt-4">
              <Button 
                onClick={handleTryDashboard}
                size="lg" 
                className="neomorphic-button bg-primary text-primary-foreground hover:bg-primary-soft"
              >
                Try the Dashboard
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DashboardPreview;