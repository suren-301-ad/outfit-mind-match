import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.5e4ac617a5e744b1b703f32cae0d1689',
  appName: 'outfit-mind-match',
  webDir: 'dist',
  server: {
    url: 'https://5e4ac617-a5e7-44b1-b703-f32cae0d1689.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
  plugins: {
    Camera: {
      permissions: ['camera', 'photos']
    }
  }
};

export default config;