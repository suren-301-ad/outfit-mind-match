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
  private baseUrl = 'https://api.openweathermap.org/data/2.5';
  private cacheExpiry = 30 * 60 * 1000; // 30 minutes

  constructor() {
    this.apiKey = process.env.OPENWEATHER_API_KEY || '';
    if (!this.apiKey) {
      console.warn('OpenWeatherMap API key not configured. Weather features will use fallback data.');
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
      // First get coordinates for the city
      const geoResponse = await axios.get(
        `${this.baseUrl.replace('/data/2.5', '/geo/1.0')}/direct`,
        {
          params: {
            q: city,
            limit: 1,
            appid: this.apiKey
          }
        }
      );

      if (geoResponse.data.length === 0) {
        throw new Error('City not found');
      }

      const { lat, lon } = geoResponse.data[0];
      return await this.getCurrentWeather(lat, lon);
    } catch (error) {
      console.error('Weather by city failed:', error);
      return this.getFallbackWeatherByCity(city);
    }
  }

  // Get weather forecast (5-day/3-hour)
  async getWeatherForecast(lat: number, lon: number): Promise<WeatherData[]> {
    try {
      if (!this.apiKey) {
        return this.getFallbackForecast();
      }

      const response = await axios.get(`${this.baseUrl}/forecast`, {
        params: {
          lat,
          lon,
          appid: this.apiKey,
          units: 'metric'
        }
      });

      return response.data.list.map((item: any) => this.mapWeatherData(item));
    } catch (error) {
      console.error('Weather forecast failed:', error);
      return this.getFallbackForecast();
    }
  }

  // Fetch weather data from OpenWeatherMap
  private async fetchWeatherData(lat: number, lon: number): Promise<WeatherResponse> {
    if (!this.apiKey) {
      return this.getFallbackWeather(lat, lon);
    }

    const [currentResponse, locationResponse] = await Promise.all([
      axios.get(`${this.baseUrl}/weather`, {
        params: {
          lat,
          lon,
          appid: this.apiKey,
          units: 'metric'
        }
      }),
      axios.get(`${this.baseUrl.replace('/data/2.5', '/geo/1.0')}/reverse`, {
        params: {
          lat,
          lon,
          limit: 1,
          appid: this.apiKey
        }
      })
    ]);

    const current = this.mapWeatherData(currentResponse.data);
    const location = this.mapLocationData(locationResponse.data[0], lat, lon);

    return {
      current,
      location,
      source: 'openweathermap',
      cached: false,
      expires_at: new Date(Date.now() + this.cacheExpiry)
    };
  }

  // Map API response to our weather data format
  private mapWeatherData(data: any): WeatherData {
    return {
      temperature: Math.round(data.main.temp),
      condition: data.weather[0].main,
      humidity: data.main.humidity,
      windSpeed: Math.round(data.wind?.speed * 3.6 || 0), // Convert m/s to km/h
      feelsLike: Math.round(data.main.feels_like),
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      precipitation: data.rain?.['1h'] || data.snow?.['1h'] || 0,
      visibility: Math.round((data.visibility || 10000) / 1000), // Convert to km
      uvIndex: data.uvi || 0
    };
  }

  // Map location data
  private mapLocationData(data: any, lat: number, lon: number): LocationData {
    return {
      city: data?.name || 'Unknown',
      country: data?.country || 'Unknown',
      lat,
      lon,
      timezone: data?.timezone || 'UTC'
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
    for (let i = 0; i < 5; i++) {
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

      const response = await axios.get(`${this.baseUrl}/onecall`, {
        params: {
          lat,
          lon,
          appid: this.apiKey,
          exclude: 'minutely,hourly,daily'
        }
      });

      return response.data.alerts || [];
    } catch (error) {
      console.error('Weather alerts failed:', error);
      return [];
    }
  }
} 