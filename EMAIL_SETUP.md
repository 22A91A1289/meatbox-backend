# Email Service Setup Guide

## 📧 Nodemailer Configuration

The Meatbox backend now includes a complete email service with OTP functionality for:
- ✅ **Account Registration** - Email verification OTP
- ✅ **Password Reset** - Password reset OTP
- ✅ **Welcome Emails** - Welcome message for new users

## 🔧 Environment Variables Required

Add these to your `.env` file:

```env
# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

## 📋 Gmail Setup Instructions

### 1. Enable 2-Factor Authentication
- Go to your Google Account settings
- Enable 2-Factor Authentication

### 2. Generate App Password
- Go to Google Account → Security → 2-Step Verification
- Click "App passwords"
- Select "Mail" and "Other (Custom name)"
- Enter "Meatbox Backend" as the name
- Copy the generated 16-character password
- Use this as your `EMAIL_PASS` in .env

### 3. Update .env File
```env
EMAIL_USER=your-actual-email@gmail.com
EMAIL_PASS=your-16-character-app-password
```

## 🗄️ Database Setup

Run the OTP table creation script:

```bash
node create-otp-table.js
```

This creates the `otp_verifications` table with:
- `id` - Primary key
- `user_id` - Foreign key to users table
- `email` - User email address
- `otp` - 6-digit OTP code
- `type` - 'email_verification' or 'password_reset'
- `used` - Boolean flag for OTP usage
- `expires_at` - OTP expiration (10 minutes)
- `created_at` - Record creation timestamp
- `updated_at` - Record update timestamp

## 🚀 API Endpoints

### Registration with OTP
```
POST /api/auth/register
```
- Sends verification OTP to email
- Sends welcome email
- Returns user data with `requiresVerification: true`

### Verify Email OTP
```
POST /api/auth/verify-email-otp
Body: { "email": "user@example.com", "otp": "123456" }
```

### Password Reset OTP
```
POST /api/auth/send-reset-otp
Body: { "email": "user@example.com" }
```

### Verify Password Reset OTP
```
POST /api/auth/verify-otp-reset
Body: { "email": "user@example.com", "otp": "123456", "newPassword": "newpass123" }
```

### Test Email Service
```
POST /api/auth/test-email
Body: { "email": "test@example.com" }
```

## 📧 Email Templates

The service includes beautiful HTML email templates with:
- 🍖 Meatbox branding
- Professional design
- OTP display in highlighted box
- Security tips
- Responsive layout

## 🔒 Security Features

- ✅ OTP expires in 10 minutes
- ✅ OTP can only be used once
- ✅ Rate limiting on OTP requests
- ✅ Secure password hashing
- ✅ JWT token authentication

## 🧪 Testing

1. **Test Email Connection:**
   ```bash
   curl -X POST http://localhost:5000/api/auth/test-email \
     -H "Content-Type: application/json" \
     -d '{"email":"your-email@gmail.com"}'
   ```

2. **Test Registration:**
   ```bash
   curl -X POST http://localhost:5000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","phone":"1234567890","password":"password123","full_name":"Test User"}'
   ```

## 🐛 Troubleshooting

### Common Issues:

1. **"Invalid login" error:**
   - Check if 2FA is enabled on Gmail
   - Verify app password is correct
   - Ensure EMAIL_USER and EMAIL_PASS are set correctly

2. **"Email transporter not initialized":**
   - Check environment variables
   - Verify Gmail credentials
   - Check internet connection

3. **OTP not received:**
   - Check spam folder
   - Verify email address is correct
   - Check server logs for errors

## 📝 Logs

The service logs all email operations:
- ✅ Successful email sends
- ❌ Failed email sends
- 🔍 OTP generation and verification
- 📊 Email service status

Check console output for detailed logs.
