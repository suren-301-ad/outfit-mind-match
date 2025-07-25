import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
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
  Wand2,
  LogOut,
  User as UserIcon
} from 'lucide-react';

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { user, isAuthenticated, logout, isLoading } = useAuth();

  // Don't show navigation on auth pages
  const isAuthPage = location.pathname === '/signin' || location.pathname === '/signup';
  if (isAuthPage) {
    return null;
  }

  const navItems = [
    { icon: Palette, label: 'Suggestions', href: '/suggestions' },
    { icon: Shirt, label: 'My Wardrobe', href: '/wardrobe' },
    { icon: Store, label: 'Stores', href: '/stores' },
    { icon: Users, label: 'Feed', href: '/feed' },
    { icon: Wand2, label: 'AI Stylist', href: '/ai-stylist' },
    { icon: BarChart3, label: 'Analytics', href: '/analytics' },
    { icon: Settings, label: 'Settings', href: '/settings' },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      setIsOpen(false);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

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
        <div className="p-6 flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 neomorphic-card flex items-center justify-center">
              <Shirt className="w-5 h-5 text-primary" />
            </div>
            <span className="text-xl font-semibold text-foreground">Wearable</span>
          </div>

          {/* Authentication Section */}
          {isLoading ? (
            <div className="mb-6">
              <div className="w-full h-10 bg-muted animate-pulse rounded-lg" />
            </div>
          ) : isAuthenticated && user ? (
            <>
              {/* Quick Add Button for authenticated users */}
              <Button asChild className="w-full mb-6 neomorphic-button bg-primary text-primary-foreground hover:bg-primary-soft">
                <Link to="/wardrobe/add" onClick={() => setIsOpen(false)}>
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Add New Item
                </Link>
              </Button>
            </>
          ) : (
            <>
              {/* Authentication Buttons for non-authenticated users */}
              <div className="space-y-3 mb-6">
                <Button asChild className="w-full neomorphic-button bg-primary text-primary-foreground hover:bg-primary-soft">
                  <Link to="/signin" onClick={() => setIsOpen(false)}>
                    Sign In
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full neomorphic-button">
                  <Link to="/signup" onClick={() => setIsOpen(false)}>
                    Sign Up
                  </Link>
                </Button>
              </div>
            </>
          )}

          {/* Navigation Items - Always visible */}
          <div className="space-y-2 flex-1">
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

          {/* User Profile Section for authenticated users */}
          {isAuthenticated && user && (
            <div className="mt-auto pt-4 border-t border-border">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="w-full p-3 h-auto justify-start gap-3 hover:bg-muted">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src={user.avatar_url} alt={user.display_name} />
                      <AvatarFallback className="text-xs">
                        {getInitials(user.display_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 text-left">
                      <div className="text-sm font-medium text-foreground truncate">
                        {user.display_name}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {user.email}
                      </div>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/settings" onClick={() => setIsOpen(false)}>
                      <UserIcon className="w-4 h-4 mr-2" />
                      Profile Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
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