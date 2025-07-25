import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Link } from 'react-router-dom';
import { Cloud, Sun, CloudRain, Snowflake, Thermometer, Palette } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const WeatherOutfitVisualizer = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  
  const [temperature, setTemperature] = useState([22]);
  const [currentWeather, setCurrentWeather] = useState('cloudy');
  const [isAutoCycling, setIsAutoCycling] = useState(true);

  const weatherConditions = [
    {
      id: 'sunny',
      name: 'Sunny',
      icon: Sun,
      tempRange: [20, 35],
      outfits: [
        { name: 'T-Shirt', image: '/src/assets/weather-clothes/sunny-tshirt.jpg' },
        { name: 'Shorts', image: '/src/assets/weather-clothes/sunny-shorts.jpg' },
        { name: 'Sandals', image: '/src/assets/weather-clothes/sunny-sandals.jpg' },
        { name: 'Sunglasses', image: '/src/assets/weather-clothes/sunny-sunglasses.jpg' }
      ]
    },
    {
      id: 'cloudy',
      name: 'Cloudy',
      icon: Cloud,
      tempRange: [15, 25],
      outfits: [
        { name: 'Casual Shirt', image: '/src/assets/weather-clothes/cloudy-shirt.jpg' },
        { name: 'Jeans', image: '/src/assets/weather-clothes/cloudy-jeans.jpg' },
        { name: 'Sneakers', image: '/src/assets/weather-clothes/cloudy-sneakers.jpg' },
        { name: 'Light Jacket', image: '/src/assets/weather-clothes/cloudy-jacket.jpg' }
      ]
    },
    {
      id: 'rainy',
      name: 'Rainy',
      icon: CloudRain,
      tempRange: [10, 20],
      outfits: [
        { name: 'Hoodie', image: '/src/assets/weather-clothes/rainy-hoodie.jpg' },
        { name: 'Pants', image: '/src/assets/weather-clothes/rainy-pants.jpg' },
        { name: 'Boots', image: '/src/assets/weather-clothes/rainy-boots.jpg' },
        { name: 'Umbrella', image: '/src/assets/weather-clothes/rainy-umbrella.jpg' }
      ]
    },
    {
      id: 'snowy',
      name: 'Snowy',
      icon: Snowflake,
      tempRange: [-10, 5],
      outfits: [
        { name: 'Coat', image: '/src/assets/weather-clothes/snowy-coat.jpg' },
        { name: 'Pants', image: '/src/assets/weather-clothes/snowy-pants.jpg' },
        { name: 'Boots', image: '/src/assets/weather-clothes/snowy-boots.jpg' },
        { name: 'Accessories', image: '/src/assets/weather-clothes/snowy-accessories.jpg' }
      ]
    }
  ];

  const currentCondition = weatherConditions.find(w => w.id === currentWeather) || weatherConditions[1];
  const CurrentWeatherIcon = currentCondition.icon;

  // Auto-cycle through weather conditions
  useEffect(() => {
    if (!isAutoCycling) return;

    const interval = setInterval(() => {
      setCurrentWeather(prev => {
        const currentIndex = weatherConditions.findIndex(w => w.id === prev);
        const nextIndex = (currentIndex + 1) % weatherConditions.length;
        const nextWeather = weatherConditions[nextIndex];
        
        // Update temperature to match the new weather
        const avgTemp = (nextWeather.tempRange[0] + nextWeather.tempRange[1]) / 2;
        setTemperature([avgTemp]);
        
        return nextWeather.id;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [isAutoCycling]);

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

  const handleTryThisLook = () => {
    if (!isAuthenticated) {
      toast({
        title: "Sign in to continue",
        description: "Please sign in to get personalized styling suggestions.",
      });
      navigate('/signin', { state: { from: { pathname: '/suggestions' } } });
      return;
    }
    navigate('/suggestions');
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
          const isActive = currentWeather === weather.id;
          return (
            <button
              key={weather.id}
              onClick={() => handleWeatherChange(weather.id)}
              className={`p-2 rounded-lg transition-all duration-200 ${
                isActive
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
          {currentCondition.outfits.map((item, index) => (
            <div
              key={index}
              className="aspect-square bg-white rounded-lg flex items-center justify-center overflow-hidden transition-all duration-500 transform hover:scale-105 cursor-pointer shadow-sm border border-border"
              title={item.name}
              style={{ animation: `fade-in 0.5s ease-out ${index * 0.1}s both` }}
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
          Comfortable for mild weather
        </div>
      </div>

      {/* Manual Mode Toggle and CTA */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setIsAutoCycling(!isAutoCycling)}
          className={`text-xs px-3 py-1 rounded-full transition-all ${
            isAutoCycling 
              ? 'bg-primary text-primary-foreground' 
              : 'bg-muted text-muted-foreground hover:bg-muted-dark'
          }`}
        >
          {isAutoCycling ? 'Auto mode' : 'Manual mode'}
        </button>
        <div className="text-xs text-muted-foreground">
          {/* Empty space for balance */}
        </div>
      </div>

      {/* Try This Look Button */}
      <Button 
        onClick={handleTryThisLook}
        size="sm" 
        className="w-full bg-accent hover:bg-accent-soft text-accent-foreground"
      >
        <Palette className="w-4 h-4 mr-2" />
        Try This Look
      </Button>
    </div>
  );
};

export default WeatherOutfitVisualizer;