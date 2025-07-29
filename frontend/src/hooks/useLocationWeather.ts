import { useGeolocation } from './useGeolocation';
import { useWeather, WeatherResponse } from './useWeather';

export interface UseLocationWeatherReturn {
  // Location data
  position: {
    latitude: number;
    longitude: number;
  } | null;
  locationError: string | null;
  locationLoading: boolean;
  
  // Weather data
  weather: WeatherResponse | null;
  weatherError: string | null;
  weatherLoading: boolean;
  
  // Combined loading state
  loading: boolean;
  
  // Actions
  refreshLocation: () => void;
  refreshWeather: () => void;
  fetchWeatherByCity: (city: string) => Promise<void>;
  
  // Status
  isLocationSupported: boolean;
  hasLocationPermission: boolean;
}

export const useLocationWeather = (): UseLocationWeatherReturn => {
  const { 
    position, 
    error: locationError, 
    loading: locationLoading, 
    getCurrentPosition,
    isSupported: isLocationSupported 
  } = useGeolocation();

  const { 
    weather, 
    loading: weatherLoading, 
    error: weatherError, 
    refetch: refreshWeather,
    fetchWeatherByCity 
  } = useWeather(position);

  const hasLocationPermission = position !== null && locationError === null;
  const loading = locationLoading || weatherLoading;

  return {
    // Location data
    position: position ? {
      latitude: position.latitude,
      longitude: position.longitude,
    } : null,
    locationError: locationError?.message || null,
    locationLoading,
    
    // Weather data
    weather,
    weatherError,
    weatherLoading,
    
    // Combined loading
    loading,
    
    // Actions
    refreshLocation: getCurrentPosition,
    refreshWeather,
    fetchWeatherByCity,
    
    // Status
    isLocationSupported,
    hasLocationPermission,
  };
}; 