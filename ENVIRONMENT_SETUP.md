# Environment Configuration Guide

## 🔧 Required Environment Variables

Your backend needs a `.env` file in the root directory (`C:\React native\meatbox-backend\.env`).

## 📋 Create .env File

Create a file named `.env` in your backend directory with the following content:

```env
# Server Configuration
NODE_ENV=development
PORT=3000

# Database Configuration (PostgreSQL)
DB_HOST=localhost
DB_PORT=5432
DB_NAME=meatbox_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
JWT_EXPIRES_IN=7d

# Email Configuration (for password reset)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM=MeatBox <noreply@meatbox.com>

# Business Configuration
BUSINESS_NAME=MeatBox
BUSINESS_UPI_ID=meatbox@paytm
BUSINESS_PHONE=+91-9876543210
BUSINESS_ADDRESS=123 Meat Street, Food City, FC 123456

# Payment Configuration
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key

# File Upload Configuration
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./src/uploads

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Socket.IO Configuration
SOCKET_PING_TIMEOUT=60000
SOCKET_PING_INTERVAL=25000

# Development Settings
DEBUG=true
LOG_LEVEL=info
```

## 🔑 Important Variables to Update

### 1. Database Configuration
```env
DB_PASSWORD=your_actual_postgres_password
```
- Replace with your actual PostgreSQL password

### 2. JWT Secret
```env
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
```
- Generate a strong random string for JWT token signing
- You can use: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

### 3. Email Configuration (Optional)
```env
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
```
- For password reset functionality
- Use Gmail App Password (not your regular password)

### 4. Business Information
```env
BUSINESS_NAME=Your MeatBox Store
BUSINESS_UPI_ID=yourstore@paytm
BUSINESS_PHONE=+91-9876543210
```
- Update with your actual business details

## 🚀 Quick Setup

1. **Create the .env file:**
   ```bash
   cd "C:\React native\meatbox-backend"
   copy con .env
   # Paste the content above
   # Press Ctrl+Z and Enter to save
   ```

2. **Update the database password:**
   - Find your PostgreSQL password
   - Update `DB_PASSWORD` in the .env file

3. **Generate JWT secret:**
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```
   - Copy the output and update `JWT_SECRET`

4. **Restart your backend:**
   ```bash
   npm start
   ```

## ✅ Verification

After creating the .env file, your backend should show:
- ✅ Database connection successful
- ✅ Server started on port 3000
- ✅ All environment variables loaded

## 🔍 Current Status

Based on your current setup, it seems like:
- ✅ PostgreSQL is running (backend connects successfully)
- ✅ Database exists and is accessible
- ⚠️ Missing .env file (but using defaults)

Your backend is working with default values, but creating the .env file will give you better control and security.
