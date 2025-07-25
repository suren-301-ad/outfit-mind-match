import HeroSection from '@/components/HeroSection';
import FeaturesSection from '@/components/FeaturesSection';
import DashboardPreview from '@/components/DashboardPreview';

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Main Content */}
      <div className="md:ml-64">
        <HeroSection />
        <FeaturesSection />
        <DashboardPreview />
        
        {/* Footer */}
        <footer className="py-12 bg-muted text-center">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-8 h-8 neomorphic-card flex items-center justify-center">
                <span className="text-primary font-bold">W</span>
              </div>
              <span className="text-lg font-semibold">Wearable</span>
            </div>
            <p className="text-muted-foreground">
              Transform your wardrobe with AI-powered style suggestions
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Index;
