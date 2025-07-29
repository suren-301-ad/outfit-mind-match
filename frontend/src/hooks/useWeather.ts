import { useState, useEffect } from 'react';
import { GeolocationPosition } from './useGeolocation';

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
  expires_at: string;
}

export interface UseWeatherReturn {
  weather: WeatherResponse | null;
  loading: boolean;
  error: string | null;
  fetchWeatherByCoordinates: (lat: number, lon: number) => Promise<void>;
  fetchWeatherByCity: (city: string) => Promise<void>;
  refetch: () => void;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const useWeather = (position?: GeolocationPosition | null): UseWeatherReturn => {
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchParams, setLastFetchParams] = useState<{ lat?: number; lon?: number; city?: string } | null>(null);

  const fetchWeatherByCoordinates = async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    setLastFetchParams({ lat, lon });

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/weather/current?lat=${lat}&lon=${lon}`,
        {
          method: 'GET',
                  headers: {
          'Content-Type': 'application/json',
        },
        }
      );

      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setWeather(data.weather);
      } else {
        throw new Error(data.error || 'Failed to fetch weather data');
      }
    } catch (err) {
      console.error('Weather fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch weather data');
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCity = async (city: string) => {
    setLoading(true);
    setError(null);
    setLastFetchParams({ city });

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/weather/city?city=${encodeURIComponent(city)}`,
        {
          method: 'GET',
                  headers: {
          'Content-Type': 'application/json',
        },
        }
      );

      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setWeather(data.weather);
      } else {
        throw new Error(data.error || 'Failed to fetch weather data');
      }
    } catch (err) {
      console.error('Weather fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch weather data');
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    if (lastFetchParams) {
      if (lastFetchParams.lat && lastFetchParams.lon) {
        fetchWeatherByCoordinates(lastFetchParams.lat, lastFetchParams.lon);
      } else if (lastFetchParams.city) {
        fetchWeatherByCity(lastFetchParams.city);
      }
    }
  };

  // Auto-fetch weather when position is available
  useEffect(() => {
    if (position && position.latitude && position.longitude) {
      fetchWeatherByCoordinates(position.latitude, position.longitude);
    }
  }, [position?.latitude, position?.longitude]);

  return {
    weather,
    loading,
    error,
    fetchWeatherByCoordinates,
    fetchWeatherByCity,
    refetch,
  };
}; 