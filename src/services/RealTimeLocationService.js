import Geolocation from 'react-native-geolocation-service';
import { PermissionsAndroid, Platform, AppState } from 'react-native';
import { SocketService } from './SocketService';

class RealTimeLocationService {
  constructor() {
    this.watchId = null;
    this.isTracking = false;
    this.locationCallbacks = [];
    this.lastKnownLocation = null;
    this.updateInterval = 5000; // 5 seconds
    this.distanceFilter = 10; // 10 meters
    this.socketService = new SocketService();
    this.appState = AppState.currentState;
    
    // Listen for app state changes
    AppState.addEventListener('change', this.handleAppStateChange.bind(this));
  }

  // Handle app state changes
  handleAppStateChange(nextAppState) {
    if (this.appState.match(/inactive|background/) && nextAppState === 'active') {
      // App has come to the foreground, restart location tracking
      if (this.isTracking) {
        this.restartLocationTracking();
      }
    }
    this.appState = nextAppState;
  }

  // Request location permissions
  async requestLocationPermission() {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to your location to provide real-time updates.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
      return true;
    } catch (err) {
      console.warn('Location permission error:', err);
      return false;
    }
  }

  // Start real-time location tracking
  async startRealTimeTracking(callback, userId = null) {
    const hasPermission = await this.requestLocationPermission();
    
    if (!hasPermission) {
      throw new Error('Location permission denied');
    }

    if (this.isTracking) {
      this.locationCallbacks.push(callback);
      return;
    }

    this.locationCallbacks.push(callback);
    this.isTracking = true;

    // Connect to socket for real-time updates
    if (userId) {
      await this.socketService.connect();
      await this.socketService.registerUser(userId);
    }

    this.watchId = Geolocation.watchPosition(
      position => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
          heading: position.coords.heading,
          timestamp: position.timestamp,
          altitude: position.coords.altitude,
        };

        // Check if location has changed significantly
        if (this.hasLocationChanged(location)) {
          this.lastKnownLocation = location;
          
          // Call all registered callbacks
          this.locationCallbacks.forEach(cb => cb(location));
          
          // Send location update to server
          if (userId) {
            this.sendLocationToServer(location, userId);
          }
        }
      },
      error => {
        console.error('Real-time location tracking error:', error);
        this.locationCallbacks.forEach(cb => cb(null, error));
      },
      {
        enableHighAccuracy: true,
        distanceFilter: this.distanceFilter,
        interval: this.updateInterval,
        fastestInterval: 2000,
        forceRequestLocation: true,
        forceLocationManager: true,
        showLocationDialog: true,
        useSignificantChanges: false,
      }
    );

    console.log('📍 Real-time location tracking started');
  }

  // Check if location has changed significantly
  hasLocationChanged(newLocation) {
    if (!this.lastKnownLocation) return true;
    
    const distance = this.calculateDistance(
      this.lastKnownLocation.latitude,
      this.lastKnownLocation.longitude,
      newLocation.latitude,
      newLocation.longitude
    );
    
    return distance >= this.distanceFilter / 1000; // Convert to km
  }

  // Calculate distance between two coordinates (Haversine formula)
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    return distance;
  }

  deg2rad(deg) {
    return deg * (Math.PI/180);
  }

  // Send location update to server
  async sendLocationToServer(location, userId) {
    try {
      const response = await fetch(`${process.env.API_BASE_URL}/api/location/user/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`,
        },
        body: JSON.stringify({
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
          speed: location.speed,
          heading: location.heading,
          altitude: location.altitude,
          timestamp: new Date(location.timestamp).toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Location update failed: ${response.status}`);
      }

      const result = await response.json();
      console.log('📍 Location sent to server:', result);
      
      return result;
    } catch (error) {
      console.error('Error sending location to server:', error);
    }
  }

  // Get current authentication token
  async getAuthToken() {
    // This should be implemented based on your auth system
    // For now, return null or get from AsyncStorage
    return null;
  }

  // Restart location tracking (useful when app comes to foreground)
  restartLocationTracking() {
    if (this.isTracking) {
      this.stopTracking();
      // Restart with current callbacks
      const callbacks = [...this.locationCallbacks];
      this.locationCallbacks = [];
      callbacks.forEach(callback => {
        this.startRealTimeTracking(callback);
      });
    }
  }

  // Stop location tracking
  stopTracking() {
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    
    this.isTracking = false;
    this.locationCallbacks = [];
    
    // Disconnect socket
    this.socketService.disconnect();
    
    console.log('📍 Real-time location tracking stopped');
  }

  // Get current location once
  async getCurrentLocation() {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        position => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            speed: position.coords.speed,
            heading: position.coords.heading,
            timestamp: position.timestamp,
            altitude: position.coords.altitude,
          };
          resolve(location);
        },
        error => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        }
      );
    });
  }

  // Update tracking settings
  updateSettings(settings) {
    if (settings.distanceFilter) {
      this.distanceFilter = settings.distanceFilter;
    }
    if (settings.updateInterval) {
      this.updateInterval = settings.updateInterval;
    }
  }

  // Get tracking status
  getTrackingStatus() {
    return {
      isTracking: this.isTracking,
      lastKnownLocation: this.lastKnownLocation,
      updateInterval: this.updateInterval,
      distanceFilter: this.distanceFilter,
    };
  }
}

export default RealTimeLocationService;
