import { Linking, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

class UPIService {
  constructor() {
    this.baseURL = 'http://192.168.1.100:3000/api/payments/upi';
  }

  // Generate UPI QR code
  async generateQRCode(orderId) {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      const response = await fetch(`${this.baseURL}/qr-code`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ orderId })
      });
      
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error('Generate QR code error:', error);
      throw error;
    }
  }

  // Open UPI app with payment link
  async openUPIApp(upiLink) {
    try {
      const canOpen = await Linking.canOpenURL(upiLink);
      
      if (canOpen) {
        await Linking.openURL(upiLink);
        return true;
      } else {
        // Fallback to popular UPI apps
        const upiApps = [
          'phonepe://pay',
          'paytmmp://pay',
          'gpay://pay'
        ];
        
        for (const appUrl of upiApps) {
          const canOpenApp = await Linking.canOpenURL(appUrl);
          if (canOpenApp) {
            await Linking.openURL(upiLink.replace('upi://', appUrl.split('://')[0] + '://'));
            return true;
          }
        }
        
        Alert.alert(
          'No UPI App Found', 
          'Please install a UPI payment app like PhonePe, Paytm, or Google Pay'
        );
        return false;
      }
    } catch (error) {
      console.error('Open UPI app error:', error);
      Alert.alert('Error', 'Failed to open UPI payment app');
      return false;
    }
  }

  // Create Stripe UPI payment
  async createStripePayment(orderId) {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      const response = await fetch(`${this.baseURL}/stripe/create`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ orderId })
      });
      
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      console.error('Create Stripe payment error:', error);
      throw error;
    }
  }

  // Verify payment status
  async verifyPayment(paymentId) {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      const response = await fetch(`${this.baseURL}/verify/${paymentId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Verify payment error:', error);
      throw error;
    }
  }

  // Get payment history
  async getPaymentHistory() {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      const response = await fetch(`${this.baseURL}/history`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      return data.success ? data.data : [];
    } catch (error) {
      console.error('Get payment history error:', error);
      return [];
    }
  }
}

export default new UPIService();
