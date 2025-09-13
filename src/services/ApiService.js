import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'http://localhost:3000/api'; // Change to your server IP for real device

class ApiService {
  // Get auth headers
  static async getAuthHeaders() {
    try {
      const token = await AsyncStorage.getItem('authToken');
      return token ? { Authorization: `Bearer ${token}` } : {};
    } catch (error) {
      console.error('Error getting auth token:', error);
      return {};
    }
  }

  // Handle responses
  static async handleResponse(response) {
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'An error occurred');
    }
    
    return data;
  }

  // Auth APIs
  static async register(userData) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });
      
      const data = await this.handleResponse(response);
      
      if (data.success && data.data.token) {
        await AsyncStorage.setItem('authToken', data.data.token);
        await AsyncStorage.setItem('userId', data.data.user.id.toString());
      }
      
      return data;
    } catch (error) {
      throw error;
    }
  }

  static async login(emailOrPhone, password) {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ emailOrPhone, password }),
      });
      
      const data = await this.handleResponse(response);
      
      if (data.success && data.data.token) {
        await AsyncStorage.setItem('authToken', data.data.token);
        await AsyncStorage.setItem('userId', data.data.user.id.toString());
      }
      
      return data;
    } catch (error) {
      throw error;
    }
  }

  // Product APIs
  static async getCategories() {
    try {
      const response = await fetch(`${API_BASE_URL}/products/categories`);
      return await this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  static async getBestSellers(limit = 10) {
    try {
      const response = await fetch(`${API_BASE_URL}/products/best-sellers?limit=${limit}`);
      return await this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  // Cart APIs
  static async addToCart(productId, quantity) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({ product_id: productId, quantity }),
      });
      return await this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  // Location APIs
  static async updateUserLocation(userId, locationData) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/location/user/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(locationData),
      });
      return await this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  static async getUserLocationHistory(userId, limit = 50, offset = 0) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/location/user/${userId}/history?limit=${limit}&offset=${offset}`, {
        headers,
      });
      return await this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  static async getNearbyUsers(latitude, longitude, radius = 5) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/location/users/nearby?latitude=${latitude}&longitude=${longitude}&radius=${radius}`, {
        headers,
      });
      return await this.handleResponse(response);
    } catch (error) {
      throw error;
    }
  }

  // Initialize API service
  static async init() {
    try {
      // Check if user is logged in
      const token = await AsyncStorage.getItem('authToken');
      const userId = await AsyncStorage.getItem('userId');
      
      if (token && userId) {
        console.log('API Service initialized with user:', userId);
        return { isAuthenticated: true, userId: parseInt(userId) };
      }
      
      return { isAuthenticated: false, userId: null };
    } catch (error) {
      console.error('API Service initialization error:', error);
      return { isAuthenticated: false, userId: null };
    }
  }
}

export default ApiService;
