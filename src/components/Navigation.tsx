import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  Shirt, 
  Palette, 
  BarChart3, 
  Settings, 
  PlusCircle, 
  Menu,
  X,
  Store,
  Users,
  Wand2
} from 'lucide-react';

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { icon: Palette, label: 'Suggestions', href: '/suggestions' },
    { icon: Shirt, label: 'My Wardrobe', href: '/wardrobe' },
    { icon: Store, label: 'Stores', href: '/stores' },
    { icon: Users, label: 'Feed', href: '/feed' },
    { icon: Wand2, label: 'AI Stylist', href: '/ai-stylist' },
    { icon: BarChart3, label: 'Analytics', href: '/analytics' },
    { icon: Settings, label: 'Settings', href: '/settings' },
  ];

  return (
    <>
      {/* Mobile Menu Button */}
      <Button
        variant="ghost"
        size="sm"
        className="md:hidden fixed top-4 left-4 z-50 neomorphic-button"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </Button>

      {/* Sidebar */}
      <nav className={`
        fixed left-0 top-0 h-full w-64 bg-surface border-r border-border z-40
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-6">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 neomorphic-card flex items-center justify-center">
              <Shirt className="w-5 h-5 text-primary" />
            </div>
            <span className="text-xl font-semibold text-foreground">Wearable</span>
          </div>

          {/* Quick Add Button */}
          <Button asChild className="w-full mb-6 neomorphic-button bg-primary text-primary-foreground hover:bg-primary-soft">
            <Link to="/wardrobe/add" onClick={() => setIsOpen(false)}>
              <PlusCircle className="w-4 h-4 mr-2" />
              Add New Item
            </Link>
          </Button>

          {/* Navigation Items */}
          <div className="space-y-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-colors duration-200 ${
                    isActive 
                      ? 'bg-primary/10 text-primary' 
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Navigation;