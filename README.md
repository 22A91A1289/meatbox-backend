# 🍖 Meatbox Backend API

A comprehensive Node.js backend for the Meatbox fresh meat delivery app.

## 🚀 Features

- **Authentication & Authorization** with JWT
- **OTP Email System** with Nodemailer
- **Real-time Notifications** with Socket.IO
- **PostgreSQL Database** with proper relationships
- **File Upload** support for images
- **Payment Integration** (UPI, Card, Google Pay)
- **Location Services** with reverse geocoding
- **Order Management** with real-time tracking

## 🛠️ Tech Stack

- **Node.js** + Express.js
- **PostgreSQL** database
- **Socket.IO** for real-time features
- **Nodemailer** for email services
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Multer** for file uploads

## 📋 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration with OTP
- `POST /api/auth/login` - User login
- `POST /api/auth/send-reset-otp` - Send password reset OTP
- `POST /api/auth/verify-otp-reset` - Verify OTP and reset password
- `POST /api/auth/verify-email-otp` - Verify email with OTP

### Products
- `GET /api/products` - Get all products
- `GET /api/products/categories` - Get product categories
- `GET /api/products/best-sellers` - Get best selling products

### Cart
- `GET /api/cart` - Get user cart
- `POST /api/cart/add` - Add item to cart
- `PATCH /api/cart/items/:id` - Update cart item
- `DELETE /api/cart/items/:id` - Remove cart item

### Orders
- `GET /api/orders` - Get user orders
- `POST /api/orders` - Create new order
- `GET /api/orders/:id` - Get order details
- `GET /api/orders/:id/track` - Track order

## 🚀 Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/meatbox-backend.git
   cd meatbox-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your values
   ```

4. **Set up database**
   ```bash
   node create-otp-table.js
   ```

5. **Start the server**
   ```bash
   npm start
   ```

## 🌐 Deployment

### Railway (Recommended)
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
railway up
```

### Environment Variables
```env
DB_HOST=your-db-host
DB_PORT=5432
DB_NAME=meatbox
DB_USER=postgres
DB_PASSWORD=your-password
JWT_SECRET=your-jwt-secret
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
PORT=5000
NODE_ENV=production
```

## 📱 Frontend

The frontend is available at: [meatbox-frontend](https://github.com/yourusername/meatbox-frontend)

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support, email support@meatbox.com or create an issue in this repository.
