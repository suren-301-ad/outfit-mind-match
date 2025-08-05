import { useState, useEffect } from 'react';
import { RefreshCw, Heart, Share2, Cloud, Sun, Wind, Filter, MapPin, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocationWeather } from '@/hooks/useLocationWeather';
import { api, ClothingItem } from '@/lib/api';

const Suggestions = () => {
  const { toast } = useToast();
  const [favourites, setFavourites] = useState<number[]>([]);
  const [showFilter, setShowFilter] = useState('all'); // 'all', 'favourites'
  const [wardrobeItems, setWardrobeItems] = useState<ClothingItem[]>([]);
  const [wardrobeLoading, setWardrobeLoading] = useState(true);
  const [wardrobeError, setWardrobeError] = useState<string | null>(null);
  const [outfitGenerating, setOutfitGenerating] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  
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

  // Fetch wardrobe items
  useEffect(() => {
    const fetchWardrobeItems = async () => {
      try {
        setWardrobeLoading(true);
        const response = await api.getClothingItems();
        if (response.success) {
          setWardrobeItems(response.items || []);
        } else {
          throw new Error(response.error || 'Failed to load wardrobe items');
        }
      } catch (error) {
        console.error('Error fetching wardrobe:', error);
        setWardrobeError(error instanceof Error ? error.message : 'Failed to load wardrobe');
      } finally {
        setWardrobeLoading(false);
      }
    };

    fetchWardrobeItems();
  }, []);

  const [currentOutfit, setCurrentOutfit] = useState({
    occasion: 'Work Meeting',
    style: 'Old Money',
    items: [],
    stylingTips: [
      'Roll up sleeves slightly for a relaxed look',
      'Add a leather watch for sophistication',
      'Keep the trench coat unbuttoned'
    ]
  });

  // Regenerate suggestions using backend API
  const regenerateSuggestions = async () => {
    if (wardrobeItems.length === 0) {
      toast({
        title: "No Wardrobe Items",
        description: "Please add some clothing items to your wardrobe first",
        variant: "destructive",
      });
      return;
    }
    
    setSuggestionsLoading(true);
    
    try {
      const response = await api.regenerateDailySuggestions();
      
      if (response.success && response.data && response.data.length > 0) {
        const suggestion = response.data[0]; // Get the first suggestion
        
        // Update current outfit with the new suggestion
        setCurrentOutfit({
          occasion: suggestion.occasion || 'Daily Look',
          style: suggestion.style_reasoning || 'Casual',
          items: suggestion.primary_outfit?.items || [],
          stylingTips: suggestion.styling_tips || [
            'Perfect for today\'s weather',
            'Comfortable and stylish',
            'Great for your daily activities'
          ]
        });
        
        toast({
          title: "Suggestions Refreshed!",
          description: "Generated new outfit suggestions based on weather and your wardrobe",
        });
      } else {
        // Fallback to local generation if API fails
        generateOutfitFromWardrobe();
      }
    } catch (error) {
      console.error('Error regenerating suggestions:', error);
      
      // Fallback to local generation
      generateOutfitFromWardrobe();
      
      toast({
        title: "Using Local Generation",
        description: "Could not connect to AI service, using local outfit generation",
        variant: "destructive",
      });
    } finally {
      setSuggestionsLoading(false);
    }
  };

  // Generate outfit from wardrobe items (local fallback)
  const generateOutfitFromWardrobe = () => {
    if (wardrobeItems.length === 0) return;
    
    setOutfitGenerating(true);

    const tops = wardrobeItems.filter(item => 
      item.category === 'tops'
    );
    const dresses = wardrobeItems.filter(item => 
      item.category === 'dresses'
    );
    const bottoms = wardrobeItems.filter(item => 
      item.category === 'bottoms'
    );
    const shoes = wardrobeItems.filter(item => 
      item.category === 'shoes'
    );

    const selectedItems = [];
    
    // Strategy: Either select a dress OR select top + bottom
    const hasDress = dresses.length > 0;
    const hasTopAndBottom = tops.length > 0 && bottoms.length > 0;
    
    if (hasDress && (!hasTopAndBottom || Math.random() < 0.5)) {
      // Select a dress
      const randomDress = dresses[Math.floor(Math.random() * dresses.length)];
      selectedItems.push({
        id: randomDress.id,
        name: randomDress.name,
        category: 'Dress',
        image_url: randomDress.background_removed_url || randomDress.image_url
      });
    } else if (hasTopAndBottom) {
      // Select one top
      const randomTop = tops[Math.floor(Math.random() * tops.length)];
      selectedItems.push({
        id: randomTop.id,
        name: randomTop.name,
        category: 'Top',
        image_url: randomTop.background_removed_url || randomTop.image_url
      });
      
      // Select one bottom
      const randomBottom = bottoms[Math.floor(Math.random() * bottoms.length)];
      selectedItems.push({
        id: randomBottom.id,
        name: randomBottom.name,
        category: 'Bottom',
        image_url: randomBottom.background_removed_url || randomBottom.image_url
      });
    } else if (tops.length > 0) {
      // Only tops available
      const randomTop = tops[Math.floor(Math.random() * tops.length)];
      selectedItems.push({
        id: randomTop.id,
        name: randomTop.name,
        category: 'Top',
        image_url: randomTop.background_removed_url || randomTop.image_url
      });
    } else if (bottoms.length > 0) {
      // Only bottoms available
      const randomBottom = bottoms[Math.floor(Math.random() * bottoms.length)];
      selectedItems.push({
        id: randomBottom.id,
        name: randomBottom.name,
        category: 'Bottom',
        image_url: randomBottom.background_removed_url || randomBottom.image_url
      });
    }

    // Always try to add shoes if available
    if (shoes.length > 0) {
      const randomShoe = shoes[Math.floor(Math.random() * shoes.length)];
      selectedItems.push({
        id: randomShoe.id,
        name: randomShoe.name,
        category: 'Shoes',
        image_url: randomShoe.background_removed_url || randomShoe.image_url
      });
    }

    if (selectedItems.length > 0) {
      setCurrentOutfit(prev => ({
        ...prev,
        items: selectedItems
      }));
      
      toast({
        title: "Outfit Refreshed!",
        description: "Generated a new outfit suggestion based on your wardrobe",
      });
    }
    
    setOutfitGenerating(false);
  };

  // Generate outfit when wardrobe items are loaded
  useEffect(() => {
    if (wardrobeItems.length > 0 && currentOutfit.items.length === 0) {
      regenerateSuggestions();
    }
  }, [wardrobeItems]);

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
                  onClick={() => {
                    refreshWeather();
                    regenerateSuggestions();
                  }}
                  disabled={loading || suggestionsLoading}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${loading || suggestionsLoading ? 'animate-spin' : ''}`} />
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
                 <Button 
                   variant="outline" 
                   size="sm" 
                   className="neomorphic-button flex-1 sm:flex-none"
                   onClick={regenerateSuggestions}
                   disabled={wardrobeItems.length === 0 || suggestionsLoading}
                 >
                   <RefreshCw className={`w-4 h-4 ${suggestionsLoading ? 'animate-spin' : ''}`} />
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
                                   {suggestionsLoading ? (
                   <div className="text-center py-8">
                     <RefreshCw className="w-8 h-8 text-primary animate-spin mx-auto mb-4" />
                     <p className="text-muted-foreground text-sm">Generating new suggestions...</p>
                   </div>
                 ) : currentOutfit.items.length > 0 ? (
                    <div className="grid grid-cols-3 gap-4 justify-items-center">
                      {currentOutfit.items.map((item, index) => (
                        <div key={index} className="w-full max-w-32 aspect-square bg-muted rounded-lg p-4 flex flex-col justify-between overflow-hidden shadow-md hover:shadow-lg transition-shadow duration-200">
                          <div className="text-center flex flex-col h-full">
                            {item.image_url ? (
                              <div className="w-full h-24 sm:h-28 rounded-lg mb-3 overflow-hidden flex-shrink-0">
                                <img 
                                  src={item.image_url} 
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-full h-24 sm:h-28 bg-muted-foreground/10 rounded-lg mb-3 flex-shrink-0"></div>
                            )}
                            <div className="flex-1 flex flex-col justify-end">
                              <p className="text-sm font-medium text-foreground truncate mb-1">{item.name}</p>
                              <p className="text-xs text-muted-foreground">{item.category}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                 ) : (
                   <div className="text-center py-8">
                     <p className="text-muted-foreground text-sm">No outfit items available</p>
                     <p className="text-muted-foreground text-xs">Add clothing items to your wardrobe to see suggestions</p>
                   </div>
                 )}
               </div>

              {/* Styling Tips */}
              <div>
                <h3 className="font-semibold text-foreground mb-4">Styling Tips</h3>
                {suggestionsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-xs font-bold text-primary">{index}</span>
                        </div>
                        <div className="h-4 bg-muted rounded animate-pulse flex-1"></div>
                      </div>
                    ))}
                  </div>
                ) : (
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
                )}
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