import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Sun, Cloud, CloudRain, Snowflake, Thermometer, Palette } from 'lucide-react';
import { Link } from 'react-router-dom';

// Import clothing images
import sunnyTshirt from '@/assets/weather-clothes/sunny-tshirt.jpg';
import sunnyShorts from '@/assets/weather-clothes/sunny-shorts.jpg';
import sunnySandals from '@/assets/weather-clothes/sunny-sandals.jpg';
import sunnySunglasses from '@/assets/weather-clothes/sunny-sunglasses.jpg';
import cloudyShirt from '@/assets/weather-clothes/cloudy-shirt.jpg';
import cloudyJeans from '@/assets/weather-clothes/cloudy-jeans.jpg';
import cloudySneakers from '@/assets/weather-clothes/cloudy-sneakers.jpg';
import cloudyJacket from '@/assets/weather-clothes/cloudy-jacket.jpg';
import rainyHoodie from '@/assets/weather-clothes/rainy-hoodie.jpg';
import rainyPants from '@/assets/weather-clothes/rainy-pants.jpg';
import rainyBoots from '@/assets/weather-clothes/rainy-boots.jpg';
import rainyUmbrella from '@/assets/weather-clothes/rainy-umbrella.jpg';
import snowyCoat from '@/assets/weather-clothes/snowy-coat.jpg';
import snowyPants from '@/assets/weather-clothes/snowy-pants.jpg';
import snowyBoots from '@/assets/weather-clothes/snowy-boots.jpg';
import snowyAccessories from '@/assets/weather-clothes/snowy-accessories.jpg';

interface WeatherCondition {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  tempRange: [number, number];
}

interface OutfitItem {
  type: 'top' | 'bottom' | 'shoes' | 'accessory';
  name: string;
  image: string;
}

interface WeatherOutfit {
  condition: string;
  items: OutfitItem[];
  description: string;
}

const weatherConditions: WeatherCondition[] = [
  { id: 'sunny', name: 'Sunny', icon: Sun, tempRange: [24, 38] },
  { id: 'cloudy', name: 'Cloudy', icon: Cloud, tempRange: [16, 27] },
  { id: 'rainy', name: 'Rainy', icon: CloudRain, tempRange: [7, 21] },
  { id: 'snowy', name: 'Snowy', icon: Snowflake, tempRange: [-12, 4] },
];

const weatherOutfits: WeatherOutfit[] = [
  {
    condition: 'sunny',
    items: [
      { type: 'top', name: 'Light T-Shirt', image: sunnyTshirt },
      { type: 'bottom', name: 'Shorts', image: sunnyShorts },
      { type: 'shoes', name: 'Sandals', image: sunnySandals },
      { type: 'accessory', name: 'Sunglasses', image: sunnySunglasses },
    ],
    description: 'Perfect for hot sunny days'
  },
  {
    condition: 'cloudy',
    items: [
      { type: 'top', name: 'Casual Shirt', image: cloudyShirt },
      { type: 'bottom', name: 'Jeans', image: cloudyJeans },
      { type: 'shoes', name: 'Sneakers', image: cloudySneakers },
      { type: 'accessory', name: 'Light Jacket', image: cloudyJacket },
    ],
    description: 'Comfortable for mild weather'
  },
  {
    condition: 'rainy',
    items: [
      { type: 'top', name: 'Hoodie', image: rainyHoodie },
      { type: 'bottom', name: 'Waterproof Pants', image: rainyPants },
      { type: 'shoes', name: 'Rain Boots', image: rainyBoots },
      { type: 'accessory', name: 'Umbrella', image: rainyUmbrella },
    ],
    description: 'Stay dry and comfortable'
  },
  {
    condition: 'snowy',
    items: [
      { type: 'top', name: 'Winter Coat', image: snowyCoat },
      { type: 'bottom', name: 'Warm Pants', image: snowyPants },
      { type: 'shoes', name: 'Winter Boots', image: snowyBoots },
      { type: 'accessory', name: 'Scarf & Gloves', image: snowyAccessories },
    ],
    description: 'Bundle up for the cold'
  },
];

const WeatherOutfitVisualizer = () => {
  const [currentWeather, setCurrentWeather] = useState('sunny');
  const [temperature, setTemperature] = useState([22]);
  const [isAutoCycling, setIsAutoCycling] = useState(true);
  const [currentOutfitIndex, setCurrentOutfitIndex] = useState(0);

  // Auto-cycle through weather conditions every 4 seconds
  useEffect(() => {
    if (!isAutoCycling) return;

    const interval = setInterval(() => {
      setCurrentOutfitIndex((prev) => (prev + 1) % weatherOutfits.length);
      setCurrentWeather(weatherOutfits[(currentOutfitIndex + 1) % weatherOutfits.length].condition);
      
      // Update temperature based on weather condition
      const newWeather = weatherOutfits[(currentOutfitIndex + 1) % weatherOutfits.length].condition;
      const weatherCondition = weatherConditions.find(w => w.id === newWeather);
      if (weatherCondition) {
        const avgTemp = (weatherCondition.tempRange[0] + weatherCondition.tempRange[1]) / 2;
        setTemperature([avgTemp]);
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [isAutoCycling, currentOutfitIndex]);

  // Update weather based on temperature
  useEffect(() => {
    const temp = temperature[0];
    let newWeather = 'sunny';
    
    if (temp >= 24) newWeather = 'sunny';
    else if (temp >= 16) newWeather = 'cloudy';
    else if (temp >= 7) newWeather = 'rainy';
    else newWeather = 'snowy';
    
    if (newWeather !== currentWeather) {
      setCurrentWeather(newWeather);
      setIsAutoCycling(false); // Stop auto-cycling when user interacts
    }
  }, [temperature, currentWeather]);

  const currentOutfit = weatherOutfits.find(outfit => outfit.condition === currentWeather) || weatherOutfits[0];
  const CurrentWeatherIcon = weatherConditions.find(w => w.id === currentWeather)?.icon || Sun;

  const handleWeatherChange = (weatherId: string) => {
    setCurrentWeather(weatherId);
    setIsAutoCycling(false);
    
    // Update temperature to match weather
    const weatherCondition = weatherConditions.find(w => w.id === weatherId);
    if (weatherCondition) {
      const avgTemp = (weatherCondition.tempRange[0] + weatherCondition.tempRange[1]) / 2;
      setTemperature([avgTemp]);
    }
  };

  return (
    <div className="neomorphic-card p-6 bg-surface-raised float" style={{ animationDelay: '0s' }}>
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 bg-gradient-to-r from-primary to-primary-soft rounded-lg flex items-center justify-center">
          <CurrentWeatherIcon className="w-4 h-4 text-primary-foreground" />
        </div>
        <div>
          <div className="font-semibold text-foreground">Weather Style</div>
          <div className="text-sm text-muted-foreground flex items-center gap-1">
            <Thermometer className="w-3 h-3" />
            {temperature[0]}°C • {weatherConditions.find(w => w.id === currentWeather)?.name}
          </div>
        </div>
      </div>

      {/* Temperature Slider */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>-20°C</span>
          <span>40°C</span>
        </div>
        <Slider
          value={temperature}
          onValueChange={setTemperature}
          max={40}
          min={-20}
          step={1}
          className="mb-2"
        />
      </div>

      {/* Weather Condition Buttons */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {weatherConditions.map((weather) => {
          const Icon = weather.icon;
          return (
            <button
              key={weather.id}
              onClick={() => handleWeatherChange(weather.id)}
              className={`p-2 rounded-lg transition-all duration-200 ${
                currentWeather === weather.id
                  ? 'bg-primary text-primary-foreground shadow-inner'
                  : 'bg-muted hover:bg-muted-dark text-muted-foreground'
              }`}
            >
              <Icon className="w-4 h-4 mx-auto" />
            </button>
          );
        })}
      </div>

      {/* Outfit Display */}
      <div className="mb-4">
        <div className="grid grid-cols-2 gap-2 mb-3">
          {currentOutfit.items.map((item, index) => (
            <div
              key={`${item.type}-${index}`}
              className="aspect-square bg-white rounded-lg flex items-center justify-center overflow-hidden transition-all duration-500 transform hover:scale-105 cursor-pointer shadow-sm border border-border"
              style={{
                animationDelay: `${index * 0.1}s`,
                animation: 'fade-in 0.5s ease-out'
              }}
              title={item.name}
            >
              <img 
                src={item.image} 
                alt={item.name}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
        <div className="text-xs text-muted-foreground text-center">
          {currentOutfit.description}
        </div>
      </div>

      {/* Auto-cycle Toggle */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setIsAutoCycling(!isAutoCycling)}
          className={`text-xs px-3 py-1 rounded-full transition-all ${
            isAutoCycling
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-muted-dark'
          }`}
        >
          {isAutoCycling ? 'Auto-cycling' : 'Manual mode'}
        </button>
        <div className="text-xs text-muted-foreground">
          {isAutoCycling && 'Changes every 4s'}
        </div>
      </div>

      {/* Try This Look Button */}
      <Button asChild size="sm" className="w-full bg-accent hover:bg-accent-soft text-accent-foreground">
        <Link to="/suggestions">
          <Palette className="w-4 h-4 mr-2" />
          Try This Look
        </Link>
      </Button>
    </div>
  );
};

export default WeatherOutfitVisualizer;