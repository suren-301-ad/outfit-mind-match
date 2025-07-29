import { useState } from 'react';
import { RefreshCw, Heart, Share2, Cloud, Sun, Wind, Filter, MapPin, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocationWeather } from '@/hooks/useLocationWeather';

const Suggestions = () => {
  const { toast } = useToast();
  const [favourites, setFavourites] = useState<number[]>([]);
  const [showFilter, setShowFilter] = useState('all'); // 'all', 'favourites'
  
  // Real location and weather data
  const {
    weather,
    weatherError,
    weatherLoading,
    locationError,
    locationLoading,
    loading,
    refreshWeather,
    refreshLocation,
    isLocationSupported,
    hasLocationPermission
  } = useLocationWeather();
  
  // Wardrobe items (matching the items from MyWardrobe page)
  const wardrobeItems = [
    { id: 1, name: 'White Cotton Shirt', category: 'Tops', color: 'White', style: 'Old Money', lastWorn: '2 days ago' },
    { id: 2, name: 'Navy Blue Jeans', category: 'Bottoms', color: 'Navy', style: 'Casual', lastWorn: '1 week ago' },
    { id: 3, name: 'Beige Trench Coat', category: 'Outerwear', color: 'Beige', style: 'Old Money', lastWorn: '3 days ago' },
    { id: 4, name: 'Black Leather Boots', category: 'Shoes', color: 'Black', style: 'Minimalist', lastWorn: '5 days ago' },
  ];

  const [currentOutfit, setCurrentOutfit] = useState({
    occasion: 'Work Meeting',
    style: 'Old Money',
    items: [
      { name: 'White Cotton Shirt', category: 'Top' },
      { name: 'Navy Blue Jeans', category: 'Bottom' },
      { name: 'Black Leather Boots', category: 'Shoes' },
      { name: 'Beige Trench Coat', category: 'Outerwear' }
    ],
    stylingTips: [
      'Roll up sleeves slightly for a relaxed look',
      'Add a leather watch for sophistication',
      'Keep the trench coat unbuttoned'
    ]
  });

  // Get weather icon based on condition
  const getWeatherIcon = (condition?: string) => {
    if (!condition) return Cloud;
    const cond = condition.toLowerCase();
    if (cond.includes('sun') || cond.includes('clear')) return Sun;
    if (cond.includes('wind')) return Wind;
    if (cond.includes('cloud')) return Cloud;
    return Cloud;
  };

  // Format weather data for display
  const weatherData = weather ? {
    location: `${weather.location.city}, ${weather.location.country}`,
    temperature: `${weather.current.temperature}°C`,
    condition: weather.current.condition,
    icon: getWeatherIcon(weather.current.condition),
    feelsLike: `${weather.current.feelsLike}°C`,
    humidity: `${weather.current.humidity}%`,
    windSpeed: `${weather.current.windSpeed} km/h`,
    uvIndex: weather.current.uvIndex,
    source: weather.source,
    cached: weather.cached
  } : null;

  const allOutfits = [
    { 
      id: 1, 
      name: 'Casual Friday', 
      style: 'Casual', 
      match: '95%',
      items: [
        { name: 'White Cotton Shirt', category: 'Top' },
        { name: 'Navy Blue Jeans', category: 'Bottom' },
        { name: 'Black Leather Boots', category: 'Shoes' }
      ]
    },
    { 
      id: 2, 
      name: 'Coffee Date', 
      style: 'Old Money', 
      match: '88%',
      items: [
        { name: 'White Cotton Shirt', category: 'Top' },
        { name: 'Navy Blue Jeans', category: 'Bottom' },
        { name: 'Beige Trench Coat', category: 'Outerwear' }
      ]
    },
    { 
      id: 3, 
      name: 'Weekend Brunch', 
      style: 'Minimalist', 
      match: '92%',
      items: [
        { name: 'White Cotton Shirt', category: 'Top' },
        { name: 'Black Leather Boots', category: 'Shoes' },
        { name: 'Beige Trench Coat', category: 'Outerwear' }
      ]
    },
    { 
      id: 4, 
      name: 'Business Casual', 
      style: 'Old Money', 
      match: '91%',
      items: [
        { name: 'White Cotton Shirt', category: 'Top' },
        { name: 'Navy Blue Jeans', category: 'Bottom' },
        { name: 'Black Leather Boots', category: 'Shoes' },
        { name: 'Beige Trench Coat', category: 'Outerwear' }
      ]
    },
    { 
      id: 5, 
      name: 'Smart Casual', 
      style: 'Casual', 
      match: '89%',
      items: [
        { name: 'White Cotton Shirt', category: 'Top' },
        { name: 'Navy Blue Jeans', category: 'Bottom' }
      ]
    },
    { 
      id: 6, 
      name: 'Layered Look', 
      style: 'Minimalist', 
      match: '86%',
      items: [
        { name: 'White Cotton Shirt', category: 'Top' },
        { name: 'Beige Trench Coat', category: 'Outerwear' },
        { name: 'Black Leather Boots', category: 'Shoes' }
      ]
    }
  ];

  const [alternativeOutfits, setAlternativeOutfits] = useState(allOutfits.slice(0, 3));

  const toggleFavourite = (outfitId: number) => {
    setFavourites(prev => 
      prev.includes(outfitId) 
        ? prev.filter(id => id !== outfitId)
        : [...prev, outfitId]
    );
    
    const outfit = allOutfits.find(o => o.id === outfitId);
    toast({
      title: favourites.includes(outfitId) ? "Removed from favourites" : "Added to favourites",
      description: outfit ? `${outfit.name} ${favourites.includes(outfitId) ? 'removed from' : 'added to'} your favourites` : '',
    });
  };

  const filteredOutfits = showFilter === 'favourites' 
    ? alternativeOutfits.filter(outfit => favourites.includes(outfit.id))
    : alternativeOutfits;

  const handleChangeOutfit = (outfit: typeof alternativeOutfits[0]) => {
    setCurrentOutfit({
      occasion: outfit.name,
      style: outfit.style,
      items: outfit.items,
      stylingTips: [
        'Perfect for a relaxed yet put-together look',
        'Focus on comfortable fabrics and classic cuts',
        'Add accessories to personalize the style'
      ]
    });

    // Remove the selected outfit and replace with a new one
    const remainingOutfits = alternativeOutfits.filter(alt => alt.id !== outfit.id);
    const unusedOutfits = allOutfits.filter(
      all => !alternativeOutfits.some(alt => alt.id === all.id) && all.id !== outfit.id
    );
    
    if (unusedOutfits.length > 0) {
      const newOutfit = unusedOutfits[0];
      setAlternativeOutfits([...remainingOutfits, newOutfit]);
    } else {
      setAlternativeOutfits(remainingOutfits);
    }
    
    toast({
      title: "Outfit Updated!",
      description: `Switched to ${outfit.name} look`,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="md:ml-64 p-4 sm:p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Today's Suggestions</h1>
                <p className="text-sm sm:text-base text-muted-foreground">AI-powered outfit recommendations based on weather and your style</p>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Select value={showFilter} onValueChange={setShowFilter}>
                  <SelectTrigger className="w-full sm:w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Outfits</SelectItem>
                    <SelectItem value="favourites">Favourites ({favourites.length})</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Weather Card */}
          <div className="neomorphic-card p-4 sm:p-6 mb-6 sm:mb-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  {loading ? (
                    <RefreshCw className="w-6 h-6 text-primary animate-spin" />
                  ) : weatherError || locationError ? (
                    <AlertCircle className="w-6 h-6 text-destructive" />
                  ) : weatherData ? (
                    <weatherData.icon className="w-6 h-6 text-primary" />
                  ) : (
                    <MapPin className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <div>
                  {weatherError || locationError ? (
                    <>
                      <h3 className="font-semibold text-destructive text-base sm:text-lg">Weather Unavailable</h3>
                      <p className="text-sm sm:text-base text-muted-foreground">
                        {locationError || weatherError}
                      </p>
                    </>
                  ) : weatherData ? (
                    <>
                      <h3 className="font-semibold text-foreground text-base sm:text-lg">{weatherData.location}</h3>
                      <p className="text-sm sm:text-base text-muted-foreground">
                        {weatherData.condition} • {weatherData.temperature}
                        {weatherData.cached && <Badge variant="secondary" className="ml-2 text-xs">Cached</Badge>}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Feels like {weatherData.feelsLike} • {weatherData.humidity} humidity • {weatherData.windSpeed} wind
                      </p>
                    </>
                  ) : (
                    <>
                      <h3 className="font-semibold text-muted-foreground text-base sm:text-lg">Getting Location...</h3>
                      <p className="text-sm sm:text-base text-muted-foreground">Please allow location access</p>
                    </>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                {!isLocationSupported && (
                  <Button variant="outline" size="sm" className="neomorphic-button" disabled>
                    Location Not Supported
                  </Button>
                )}
                {isLocationSupported && !hasLocationPermission && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="neomorphic-button"
                    onClick={refreshLocation}
                    disabled={locationLoading}
                  >
                    <MapPin className="w-4 h-4 mr-2" />
                    {locationLoading ? 'Getting Location...' : 'Enable Location'}
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="neomorphic-button w-full sm:w-auto"
                  onClick={refreshWeather}
                  disabled={loading}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
            </div>
          </div>

          {/* Main Outfit Suggestion */}
          <div className="neomorphic-card p-4 sm:p-6 mb-6 sm:mb-8">
            <div className="flex flex-col sm:flex-row justify-between items-start mb-4 sm:mb-6 gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-foreground mb-2">Perfect for {currentOutfit.occasion}</h2>
                <Badge variant="secondary" className="mb-4">{currentOutfit.style}</Badge>
              </div>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="neomorphic-button flex-1 sm:flex-none"
                  onClick={() => toggleFavourite(1)} // Current outfit as ID 1
                >
                  <Heart className={`w-4 h-4 ${favourites.includes(1) ? 'fill-red-500 text-red-500' : ''}`} />
                </Button>
                <Button variant="outline" size="sm" className="neomorphic-button flex-1 sm:flex-none">
                  <Share2 className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Outfit Visual */}
              <div>
                <h3 className="font-semibold text-foreground mb-4">Today's Look</h3>
                <div className="grid grid-cols-2 gap-3">
                  {currentOutfit.items.map((item, index) => (
                    <div key={index} className="aspect-square bg-muted rounded-lg p-3 sm:p-4 flex flex-col justify-between">
                      <div className="text-center">
                        <div className="w-full h-16 sm:h-20 bg-muted-foreground/10 rounded mb-2"></div>
                        <p className="text-xs font-medium text-foreground">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.category}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Styling Tips */}
              <div>
                <h3 className="font-semibold text-foreground mb-4">Styling Tips</h3>
                <div className="space-y-3">
                  {currentOutfit.stylingTips.map((tip, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-primary">{index + 1}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground">{tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Alternative Suggestions */}
          <div className="neomorphic-card p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6 gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-foreground">Alternative Suggestions</h2>
              {showFilter === 'favourites' && filteredOutfits.length === 0 && (
                <p className="text-muted-foreground text-sm">No favourite outfits yet</p>
              )}
            </div>
            <div className="grid gap-4">
              {filteredOutfits.map((outfit) => (
                <div key={outfit.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-muted/50 rounded-lg hover:bg-muted transition-colors gap-4">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-12 h-12 bg-surface rounded-lg flex-shrink-0"></div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium text-foreground text-sm sm:text-base">{outfit.name}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground">{outfit.style}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <Badge variant="outline" className="text-xs">{outfit.match} match</Badge>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => toggleFavourite(outfit.id)}
                      className="neomorphic-button flex-shrink-0"
                    >
                      <Heart className={`w-4 h-4 ${favourites.includes(outfit.id) ? 'fill-red-500 text-red-500' : ''}`} />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleChangeOutfit(outfit)}
                      className="neomorphic-button flex-1 sm:flex-none"
                    >
                      Change
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Suggestions;