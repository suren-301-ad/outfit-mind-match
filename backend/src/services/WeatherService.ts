import axios from 'axios';
import { query } from '../database/connection';

export interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  feelsLike: number;
  description: string;
  icon: string;
  precipitation: number;
  visibility: number;
  uvIndex: number;
}

export interface LocationData {
  city: string;
  country: string;
  lat: number;
  lon: number;
  timezone: string;
}

export interface WeatherResponse {
  current: WeatherData;
  location: LocationData;
  forecast?: WeatherData[];
  source: string;
  cached: boolean;
  expires_at: Date;
}

export class WeatherService {
  private apiKey: string;
  private baseUrl = 'https://api.weatherapi.com/v1';
  private cacheExpiry = 30 * 60 * 1000; // 30 minutes

  constructor() {
    this.apiKey = process.env.WEATHERAPI_KEY || '';
    if (!this.apiKey) {
      console.warn('WeatherAPI.com API key not configured. Weather features will use fallback data.');
    }
  }

  // Get current weather by coordinates
  async getCurrentWeather(lat: number, lon: number): Promise<WeatherResponse> {
    const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    
    // Check cache first
    const cachedWeather = await this.getCachedWeather(cacheKey);
    if (cachedWeather) {
      return cachedWeather;
    }

    try {
      const weatherData = await this.fetchWeatherData(lat, lon);
      
      // Cache the result
      await this.cacheWeatherData(cacheKey, weatherData);
      
      return weatherData;
    } catch (error) {
      console.error('Weather API failed:', error);
      return this.getFallbackWeather(lat, lon);
    }
  }

  // Get current weather by city name
  async getCurrentWeatherByCity(city: string): Promise<WeatherResponse> {
    const cacheKey = city.toLowerCase();
    
    // Check cache first
    const cachedWeather = await this.getCachedWeather(cacheKey);
    if (cachedWeather) {
      return cachedWeather;
    }

    try {
      const weatherData = await this.fetchWeatherDataByCity(city);
      
      // Cache the result
      await this.cacheWeatherData(cacheKey, weatherData);
      
      return weatherData;
    } catch (error) {
      console.error('Weather by city failed:', error);
      return this.getFallbackWeatherByCity(city);
    }
  }

  // Get weather forecast (3-day forecast)
  async getWeatherForecast(lat: number, lon: number): Promise<WeatherData[]> {
    try {
      if (!this.apiKey) {
        return this.getFallbackForecast();
      }

      const response = await axios.get(`${this.baseUrl}/forecast.json`, {
        params: {
          key: this.apiKey,
          q: `${lat},${lon}`,
          days: 3,
          aqi: 'yes',
          alerts: 'yes'
        }
      });

      return response.data.forecast.forecastday.map((day: any) => 
        this.mapWeatherData(day.day, day.day)
      );
    } catch (error) {
      console.error('Weather forecast failed:', error);
      return this.getFallbackForecast();
    }
  }

  // Fetch weather data from WeatherAPI.com by coordinates
  private async fetchWeatherData(lat: number, lon: number): Promise<WeatherResponse> {
    if (!this.apiKey) {
      return this.getFallbackWeather(lat, lon);
    }

    const response = await axios.get(`${this.baseUrl}/current.json`, {
      params: {
        key: this.apiKey,
        q: `${lat},${lon}`,
        aqi: 'yes'
      }
    });

    const current = this.mapWeatherData(response.data.current);
    const location = this.mapLocationData(response.data.location);

    return {
      current,
      location,
      source: 'weatherapi.com',
      cached: false,
      expires_at: new Date(Date.now() + this.cacheExpiry)
    };
  }

  // Fetch weather data from WeatherAPI.com by city name
  private async fetchWeatherDataByCity(city: string): Promise<WeatherResponse> {
    if (!this.apiKey) {
      return this.getFallbackWeatherByCity(city);
    }

    const response = await axios.get(`${this.baseUrl}/current.json`, {
      params: {
        key: this.apiKey,
        q: city,
        aqi: 'yes'
      }
    });

    const current = this.mapWeatherData(response.data.current);
    const location = this.mapLocationData(response.data.location);

    return {
      current,
      location,
      source: 'weatherapi.com',
      cached: false,
      expires_at: new Date(Date.now() + this.cacheExpiry)
    };
  }

  // Map WeatherAPI.com response to our weather data format
  private mapWeatherData(data: any, dayData?: any): WeatherData {
    // Use dayData for forecast, current data for current weather
    const temp = dayData ? dayData.avgtemp_c : data.temp_c;
    const feelsLike = dayData ? dayData.avgtemp_c : data.feelslike_c;
    const condition = data.condition?.text || dayData?.condition?.text || 'Unknown';
    const icon = data.condition?.icon || dayData?.condition?.icon || '';

    return {
      temperature: Math.round(temp),
      condition: this.normalizeCondition(condition),
      humidity: data.humidity || dayData?.avghumidity || 0,
      windSpeed: Math.round((data.wind_kph || dayData?.maxwind_kph || 0)), // Already in km/h
      feelsLike: Math.round(feelsLike),
      description: condition.toLowerCase(),
      icon: icon.replace('//cdn.weatherapi.com/weather/64x64/', '').replace('.png', ''),
      precipitation: data.precip_mm || dayData?.totalprecip_mm || 0,
      visibility: Math.round(data.vis_km || dayData?.avgvis_km || 10),
      uvIndex: data.uv || dayData?.uv || 0
    };
  }

  // Normalize weather conditions to standard values
  private normalizeCondition(condition: string): string {
    const normalized = condition.toLowerCase();
    
    if (normalized.includes('sun') || normalized.includes('clear')) return 'Clear';
    if (normalized.includes('cloud') || normalized.includes('overcast')) return 'Clouds';
    if (normalized.includes('rain') || normalized.includes('shower')) return 'Rain';
    if (normalized.includes('snow') || normalized.includes('blizzard')) return 'Snow';
    if (normalized.includes('thunder') || normalized.includes('storm')) return 'Thunderstorm';
    if (normalized.includes('fog') || normalized.includes('mist')) return 'Fog';
    if (normalized.includes('wind')) return 'Wind';
    
    return condition; // Return original if no match
  }

  // Map WeatherAPI.com location data
  private mapLocationData(data: any): LocationData {
    return {
      city: data.name || 'Unknown',
      country: data.country || 'Unknown',
      lat: data.lat || 0,
      lon: data.lon || 0,
      timezone: data.tz_id || 'UTC'
    };
  }

  // Cache weather data in database
  private async cacheWeatherData(cacheKey: string, weatherData: WeatherResponse): Promise<void> {
    try {
      await query(
        `INSERT INTO weather_cache (location_key, weather_data, expires_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (location_key) 
         DO UPDATE SET weather_data = $2, expires_at = $3, created_at = NOW()`,
        [cacheKey, JSON.stringify(weatherData), weatherData.expires_at]
      );
    } catch (error) {
      console.error('Failed to cache weather data:', error);
    }
  }

  // Get cached weather data
  private async getCachedWeather(cacheKey: string): Promise<WeatherResponse | null> {
    try {
      const result = await query(
        'SELECT weather_data FROM weather_cache WHERE location_key = $1 AND expires_at > NOW()',
        [cacheKey]
      );

      if (result.rows.length > 0) {
        const cachedData = JSON.parse(result.rows[0].weather_data);
        return {
          ...cachedData,
          cached: true
        };
      }
    } catch (error) {
      console.error('Failed to get cached weather:', error);
    }
    
    return null;
  }

  // Get fallback weather data when API is unavailable
  private getFallbackWeather(lat: number, lon: number): WeatherResponse {
    return {
      current: {
        temperature: 20,
        condition: 'Clear',
        humidity: 50,
        windSpeed: 10,
        feelsLike: 20,
        description: 'clear sky',
        icon: '01d',
        precipitation: 0,
        visibility: 10,
        uvIndex: 5
      },
      location: {
        city: 'Unknown',
        country: 'Unknown',
        lat,
        lon,
        timezone: 'UTC'
      },
      source: 'fallback',
      cached: false,
      expires_at: new Date(Date.now() + this.cacheExpiry)
    };
  }

  // Get fallback weather by city
  private getFallbackWeatherByCity(city: string): WeatherResponse {
    return {
      current: {
        temperature: 20,
        condition: 'Clear',
        humidity: 50,
        windSpeed: 10,
        feelsLike: 20,
        description: 'clear sky',
        icon: '01d',
        precipitation: 0,
        visibility: 10,
        uvIndex: 5
      },
      location: {
        city,
        country: 'Unknown',
        lat: 0,
        lon: 0,
        timezone: 'UTC'
      },
      source: 'fallback',
      cached: false,
      expires_at: new Date(Date.now() + this.cacheExpiry)
    };
  }

  // Get fallback forecast data
  private getFallbackForecast(): WeatherData[] {
    const forecast = [];
    for (let i = 0; i < 3; i++) {
      forecast.push({
        temperature: 20 + Math.random() * 10,
        condition: 'Clear',
        humidity: 50,
        windSpeed: 10,
        feelsLike: 20,
        description: 'clear sky',
        icon: '01d',
        precipitation: 0,
        visibility: 10,
        uvIndex: 5
      });
    }
    return forecast;
  }

  // Get weather-appropriate clothing recommendations
  getClothingRecommendations(weather: WeatherData): {
    categories: string[];
    avoid: string[];
    tips: string[];
    layers: number;
  } {
    const { temperature, condition, precipitation, windSpeed } = weather;
    
    let categories: string[] = [];
    let avoid: string[] = [];
    let tips: string[] = [];
    let layers = 1;

    // Temperature-based recommendations
    if (temperature < 0) {
      categories.push('outerwear', 'accessories');
      tips.push('Layer heavily for freezing temperatures');
      tips.push('Cover exposed skin');
      layers = 3;
    } else if (temperature < 10) {
      categories.push('outerwear');
      tips.push('Consider warm layers');
      layers = 2;
    } else if (temperature < 20) {
      tips.push('Light jacket or sweater recommended');
      layers = 2;
    } else if (temperature > 30) {
      avoid.push('outerwear');
      tips.push('Choose breathable, light-colored fabrics');
      tips.push('Stay hydrated and seek shade');
    }

    // Condition-based recommendations
    if (condition === 'Rain' || precipitation > 0) {
      categories.push('outerwear');
      tips.push('Choose waterproof or quick-dry materials');
      tips.push('Avoid light-colored bottoms');
      avoid.push('delicate fabrics');
    }

    if (condition === 'Snow') {
      categories.push('outerwear', 'accessories');
      tips.push('Waterproof footwear essential');
      tips.push('Layer for warmth and moisture management');
      layers = Math.max(layers, 3);
    }

    if (windSpeed > 25) {
      tips.push('Secure loose clothing and accessories');
      tips.push('Consider wind-resistant outerwear');
    }

    // UV protection
    if (weather.uvIndex > 6) {
      categories.push('accessories');
      tips.push('Wear sunscreen and protective accessories');
      tips.push('Consider UV-protective fabrics');
    }

    return { categories, avoid, tips, layers };
  }

  // Clean up expired cache entries
  async cleanupExpiredCache(): Promise<void> {
    try {
      await query('DELETE FROM weather_cache WHERE expires_at < NOW()');
    } catch (error) {
      console.error('Failed to cleanup expired weather cache:', error);
    }
  }

  // Get weather alerts for location
  async getWeatherAlerts(lat: number, lon: number): Promise<any[]> {
    try {
      if (!this.apiKey) {
        return [];
      }

      const response = await axios.get(`${this.baseUrl}/current.json`, {
        params: {
          key: this.apiKey,
          q: `${lat},${lon}`,
          alerts: 'yes'
        }
      });

      return response.data.alerts?.alert || [];
    } catch (error) {
      console.error('Weather alerts failed:', error);
      return [];
    }
  }
} 