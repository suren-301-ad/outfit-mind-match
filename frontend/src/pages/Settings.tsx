import { useState } from 'react';
import { User, Bell, Palette, Shield, HelpCircle, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

const Settings = () => {
  const [selectedStyle, setSelectedStyle] = useState('Old Money');
  
  const stylePreferences = [
    'Minimalist', 'Old Money', 'Streetwear', 'Vintage', 'Casual', 'Formal'
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="md:ml-64 p-4 md:p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Settings</h1>
            <p className="text-muted-foreground text-sm md:text-base">Manage your account and preferences</p>
          </div>

          {/* Profile Settings */}
          <Card className="neomorphic-card p-4 md:p-6 mb-4 md:mb-6">
            <div className="flex items-center gap-3 mb-4 md:mb-6">
              <User className="w-5 h-5 text-primary" />
              <h2 className="text-lg md:text-xl font-semibold text-foreground">Profile</h2>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName" className="text-sm font-medium text-foreground">First Name</Label>
                  <Input id="firstName" defaultValue="Jane" className="neomorphic-input mt-1" />
                </div>
                <div>
                  <Label htmlFor="lastName" className="text-sm font-medium text-foreground">Last Name</Label>
                  <Input id="lastName" defaultValue="Doe" className="neomorphic-input mt-1" />
                </div>
              </div>
              
              <div>
                <Label htmlFor="email" className="text-sm font-medium text-foreground">Email</Label>
                <Input id="email" type="email" defaultValue="jane@example.com" className="neomorphic-input mt-1" />
              </div>

              <Button className="neomorphic-button bg-primary text-primary-foreground">
                Save Changes
              </Button>
            </div>
          </Card>

          {/* Style Preferences */}
          <Card className="neomorphic-card p-4 md:p-6 mb-4 md:mb-6">
            <div className="flex items-center gap-3 mb-4 md:mb-6">
              <Palette className="w-5 h-5 text-primary" />
              <h2 className="text-lg md:text-xl font-semibold text-foreground">Style Preferences</h2>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-foreground mb-3 block">Primary Style Aesthetic</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-3">
                  {stylePreferences.map((style) => (
                    <Button
                      key={style}
                      variant={style === selectedStyle ? 'default' : 'outline'}
                      className="neomorphic-button justify-center text-xs md:text-sm p-2 md:p-3"
                      onClick={() => setSelectedStyle(style)}
                    >
                      {style}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium text-foreground">Weather-based suggestions</Label>
                  <p className="text-xs text-muted-foreground">Get outfit recommendations based on weather</p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium text-foreground">Color coordination</Label>
                  <p className="text-xs text-muted-foreground">Prioritize color-matched outfits</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </Card>

          {/* Notifications */}
          <Card className="neomorphic-card p-4 md:p-6 mb-4 md:mb-6">
            <div className="flex items-center gap-3 mb-4 md:mb-6">
              <Bell className="w-5 h-5 text-primary" />
              <h2 className="text-lg md:text-xl font-semibold text-foreground">Notifications</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium text-foreground">Daily outfit suggestions</Label>
                  <p className="text-xs text-muted-foreground">Get morning outfit recommendations</p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium text-foreground">Wear frequency reminders</Label>
                  <p className="text-xs text-muted-foreground">Notifications for unworn items</p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium text-foreground">Laundry reminders</Label>
                  <p className="text-xs text-muted-foreground">When items need washing</p>
                </div>
                <Switch />
              </div>
            </div>
          </Card>

          {/* Privacy & Security */}
          <Card className="neomorphic-card p-4 md:p-6 mb-4 md:mb-6">
            <div className="flex items-center gap-3 mb-4 md:mb-6">
              <Shield className="w-5 h-5 text-primary" />
              <h2 className="text-lg md:text-xl font-semibold text-foreground">Privacy & Security</h2>
            </div>

            <div className="space-y-4">
              <Button variant="outline" className="neomorphic-button w-full justify-start text-sm">
                Change Password
              </Button>
              
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium text-foreground">Make wardrobe public</Label>
                  <p className="text-xs text-muted-foreground">Allow others to view your outfits</p>
                </div>
                <Switch />
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Label className="text-sm font-medium text-foreground">Analytics tracking</Label>
                  <p className="text-xs text-muted-foreground">Help improve the app</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </Card>

          {/* Support & Help */}
          <Card className="neomorphic-card p-4 md:p-6 mb-4 md:mb-6">
            <div className="flex items-center gap-3 mb-4 md:mb-6">
              <HelpCircle className="w-5 h-5 text-primary" />
              <h2 className="text-lg md:text-xl font-semibold text-foreground">Support & Help</h2>
            </div>

            <div className="space-y-3">
              <Button variant="outline" className="neomorphic-button w-full justify-start text-sm">
                Help Center
              </Button>
              <Button variant="outline" className="neomorphic-button w-full justify-start text-sm">
                Contact Support
              </Button>
              <Button variant="outline" className="neomorphic-button w-full justify-start text-sm">
                Privacy Policy
              </Button>
              <Button variant="outline" className="neomorphic-button w-full justify-start text-sm">
                Terms of Service
              </Button>
            </div>
          </Card>

          {/* Account Actions */}
          <Card className="neomorphic-card p-4 md:p-6">
            <Separator className="mb-4 md:mb-6" />
            <div className="space-y-3">
              <Button variant="outline" className="neomorphic-button w-full justify-start text-destructive hover:text-destructive text-sm">
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
              <Button variant="outline" className="neomorphic-button w-full justify-start text-destructive hover:text-destructive text-sm">
                Delete Account
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Settings;