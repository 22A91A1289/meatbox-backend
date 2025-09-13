# 🚀 GitHub Setup Guide for Meatbox Project

## 📁 Repository Structure

### **Two Separate Repositories (RECOMMENDED)**

#### 1. **meatbox-backend** (This repository)
- Node.js + Express.js API
- PostgreSQL database
- Socket.IO for real-time features
- Email services with Nodemailer

#### 2. **meatbox-frontend** (Separate repository)
- React Native mobile app
- Expo framework
- Real-time UI updates
- Cross-platform support

## 🔧 Setup Instructions

### **Step 1: Create Backend Repository**

1. **Go to GitHub.com**
2. **Click "New Repository"**
3. **Repository name**: `meatbox-backend`
4. **Description**: "Node.js backend API for Meatbox fresh meat delivery app"
5. **Make it Public** (for portfolio showcase)
6. **Click "Create Repository"**

### **Step 2: Push Backend Code**

```bash
# In your backend directory
cd "c:\React native\meatbox-backend"

# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit changes
git commit -m "Initial commit: Meatbox backend API"

# Add remote origin
git remote add origin https://github.com/yourusername/meatbox-backend.git

# Push to GitHub
git push -u origin main
```

### **Step 3: Create Frontend Repository**

1. **Go to GitHub.com**
2. **Click "New Repository"**
3. **Repository name**: `meatbox-frontend`
4. **Description**: "React Native mobile app for Meatbox fresh meat delivery"
5. **Make it Public**
6. **Click "Create Repository"**

### **Step 4: Push Frontend Code**

```bash
# In your frontend directory
cd "c:\React native\Meatbox"

# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit changes
git commit -m "Initial commit: Meatbox React Native app"

# Add remote origin
git remote add origin https://github.com/yourusername/meatbox-frontend.git

# Push to GitHub
git push -u origin main
```

## 📋 Repository Contents

### **Backend Repository (`meatbox-backend`)**
```
meatbox-backend/
├── src/
│   ├── controllers/     # API controllers
│   ├── services/        # Business logic
│   ├── routes/          # API routes
│   ├── middleware/      # Auth & validation
│   └── config/          # Database & config
├── package.json         # Dependencies
├── server.js           # Main server file
├── README.md           # Documentation
├── .env.example        # Environment template
└── create-otp-table.js # Database setup
```

### **Frontend Repository (`meatbox-frontend`)**
```
meatbox-frontend/
├── screens/            # App screens
├── services/           # API services
├── hooks/             # Custom hooks
├── navigation/        # Navigation setup
├── contexts/          # React contexts
├── components/        # Reusable components
├── package.json       # Dependencies
├── app.json          # Expo configuration
└── README.md         # Documentation
```

## 🌐 GitHub Pages Setup (Optional)

### **Create Project Portfolio Page**

1. **Create new repository**: `meatbox-portfolio`
2. **Add index.html** with project showcase
3. **Enable GitHub Pages** in repository settings
4. **Get live URL**: `https://yourusername.github.io/meatbox-portfolio`

## 📱 Demo Links

### **Live Demo Options**

1. **Expo Go App** (Easiest)
   - Scan QR code from `expo start`
   - No build required
   - Perfect for presentations

2. **Web Demo** (Browser)
   - Run `expo start --web`
   - Open in browser
   - Good for screen sharing

3. **Production Build** (App Store)
   - Build APK/IPA files
   - Distribute for testing
   - Professional presentation

## 🔗 Cross-Repository Links

### **Backend README**
```markdown
## Frontend
The React Native frontend is available at: 
[meatbox-frontend](https://github.com/yourusername/meatbox-frontend)
```

### **Frontend README**
```markdown
## Backend
The Node.js backend API is available at: 
[meatbox-backend](https://github.com/yourusername/meatbox-backend)
```

## 🎯 Portfolio Showcase

### **Repository Descriptions**
- **Backend**: "Node.js API with PostgreSQL, Socket.IO, and email services"
- **Frontend**: "React Native app with real-time features and modern UI"

### **Key Features to Highlight**
- Real-time order tracking
- OTP email authentication
- Payment integration
- Location services
- Modern UI/UX design

### **Technical Stack**
- **Backend**: Node.js, Express.js, PostgreSQL, Socket.IO, Nodemailer
- **Frontend**: React Native, Expo, AsyncStorage, Real-time updates

## 🚀 Next Steps

1. **Create both repositories**
2. **Push code to GitHub**
3. **Deploy backend to Railway**
4. **Update frontend with production URL**
5. **Create portfolio page**
6. **Share live demo links**

## 💡 Pro Tips

### **Repository Names**
- Use descriptive names
- Include technology stack
- Make them searchable

### **README Files**
- Include screenshots
- Add live demo links
- Show technical features
- Include setup instructions

### **Commit Messages**
- Use clear, descriptive messages
- Follow conventional commits
- Include feature descriptions

## 📞 Support

If you need help with GitHub setup:
1. Check GitHub documentation
2. Use GitHub CLI for easier setup
3. Ask for help in the repository issues

Happy coding! 🚀
