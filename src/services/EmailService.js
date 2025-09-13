const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    try {
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER || 'your-email@gmail.com',
          pass: process.env.EMAIL_PASS || 'your-app-password'
        }
      });

      console.log('✅ Email service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize email service:', error);
    }
  }

  async sendOTP(email, otp, type = 'password_reset') {
    try {
      if (!this.transporter) {
        throw new Error('Email transporter not initialized');
      }

      const subject = type === 'password_reset' 
        ? 'Password Reset OTP - Meatbox' 
        : 'Account Verification OTP - Meatbox';

      const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: #ff4d4f; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="margin: 0; font-size: 24px;">🍖 Meatbox</h1>
            <p style="margin: 5px 0 0 0; font-size: 16px;">Fresh Meat Delivery</p>
          </div>
          
          <div style="background-color: white; padding: 30px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-bottom: 20px;">${type === 'password_reset' ? 'Password Reset' : 'Account Verification'}</h2>
            
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              ${type === 'password_reset' 
                ? 'You requested to reset your password. Use the OTP below to verify your identity:'
                : 'Welcome to Meatbox! Use the OTP below to verify your account:'
              }
            </p>
            
            <div style="background-color: #f8f9fa; border: 2px dashed #ff4d4f; padding: 20px; text-align: center; margin: 25px 0; border-radius: 8px;">
              <h1 style="color: #ff4d4f; font-size: 32px; margin: 0; letter-spacing: 5px; font-family: 'Courier New', monospace;">${otp}</h1>
            </div>
            
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">
              <strong>Important:</strong> This OTP is valid for 10 minutes only. Do not share this code with anyone.
            </p>
            
            <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p style="color: #856404; margin: 0; font-size: 14px;">
                <strong>Security Tip:</strong> If you didn't request this ${type === 'password_reset' ? 'password reset' : 'verification'}, please ignore this email.
              </p>
            </div>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              This email was sent by Meatbox. For support, contact us at support@meatbox.com
            </p>
          </div>
        </div>
      `;

      const mailOptions = {
        from: process.env.EMAIL_USER || 'your-email@gmail.com',
        to: email,
        subject: subject,
        html: htmlContent
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('✅ OTP email sent successfully:', result.messageId);
      
      return {
        success: true,
        messageId: result.messageId,
        message: 'OTP sent successfully'
      };

    } catch (error) {
      console.error('❌ Failed to send OTP email:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to send OTP email'
      };
    }
  }

  async sendWelcomeEmail(email, fullName) {
    try {
      if (!this.transporter) {
        throw new Error('Email transporter not initialized');
      }

      const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
          <div style="background-color: #ff4d4f; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="margin: 0; font-size: 24px;">🍖 Meatbox</h1>
            <p style="margin: 5px 0 0 0; font-size: 16px;">Fresh Meat Delivery</p>
          </div>
          
          <div style="background-color: white; padding: 30px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h2 style="color: #333; margin-bottom: 20px;">Welcome to Meatbox, ${fullName}! 🎉</h2>
            
            <p style="color: #666; font-size: 16px; line-height: 1.6;">
              Thank you for joining Meatbox! We're excited to deliver the freshest meat directly to your doorstep.
            </p>
            
            <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 25px 0;">
              <h3 style="color: #333; margin-top: 0;">What you can do now:</h3>
              <ul style="color: #666; line-height: 1.8;">
                <li>Browse our fresh meat collection</li>
                <li>Place orders with easy checkout</li>
                <li>Track your orders in real-time</li>
                <li>Enjoy fast and reliable delivery</li>
              </ul>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="#" style="background-color: #ff4d4f; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                Start Shopping Now
              </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              This email was sent by Meatbox. For support, contact us at support@meatbox.com
            </p>
          </div>
        </div>
      `;

      const mailOptions = {
        from: process.env.EMAIL_USER || 'your-email@gmail.com',
        to: email,
        subject: 'Welcome to Meatbox - Fresh Meat Delivery',
        html: htmlContent
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('✅ Welcome email sent successfully:', result.messageId);
      
      return {
        success: true,
        messageId: result.messageId,
        message: 'Welcome email sent successfully'
      };

    } catch (error) {
      console.error('❌ Failed to send welcome email:', error);
      return {
        success: false,
        error: error.message,
        message: 'Failed to send welcome email'
      };
    }
  }

  async testConnection() {
    try {
      if (!this.transporter) {
        throw new Error('Email transporter not initialized');
      }

      await this.transporter.verify();
      console.log('✅ Email service connection verified');
      return { success: true, message: 'Email service is ready' };
    } catch (error) {
      console.error('❌ Email service connection failed:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new EmailService();
