#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 Meatbox Backend Deployment Script');
console.log('=====================================\n');

// Check if package.json exists
if (!fs.existsSync('package.json')) {
  console.error('❌ Error: package.json not found. Run this script from the backend directory.');
  process.exit(1);
}

// Check if .env exists
if (!fs.existsSync('.env')) {
  console.log('⚠️  Warning: .env file not found. Creating template...');
  
  const envTemplate = `# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=meatbox
DB_USER=your_db_user
DB_PASSWORD=your_db_password

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here

# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
`;

  fs.writeFileSync('.env', envTemplate);
  console.log('✅ Created .env template. Please update with your values.');
}

// Check if Railway CLI is installed
const { execSync } = require('child_process');

try {
  execSync('railway --version', { stdio: 'ignore' });
  console.log('✅ Railway CLI is installed');
} catch (error) {
  console.log('❌ Railway CLI not found. Installing...');
  try {
    execSync('npm install -g @railway/cli', { stdio: 'inherit' });
    console.log('✅ Railway CLI installed successfully');
  } catch (installError) {
    console.error('❌ Failed to install Railway CLI. Please install manually:');
    console.error('   npm install -g @railway/cli');
    process.exit(1);
  }
}

// Check if user is logged in to Railway
try {
  execSync('railway whoami', { stdio: 'ignore' });
  console.log('✅ Logged in to Railway');
} catch (error) {
  console.log('❌ Not logged in to Railway. Please login:');
  console.log('   railway login');
  process.exit(1);
}

// Create railway.json if it doesn't exist
if (!fs.existsSync('railway.json')) {
  const railwayConfig = {
    "$schema": "https://railway.app/railway.schema.json",
    "build": {
      "builder": "NIXPACKS"
    },
    "deploy": {
      "startCommand": "npm start",
      "healthcheckPath": "/api/auth/test",
      "healthcheckTimeout": 100,
      "restartPolicyType": "ON_FAILURE",
      "restartPolicyMaxRetries": 10
    }
  };

  fs.writeFileSync('railway.json', JSON.stringify(railwayConfig, null, 2));
  console.log('✅ Created railway.json configuration');
}

// Create .railwayignore
const railwayIgnore = `node_modules
.env
*.log
.git
.gitignore
README.md
HOSTING_GUIDE.md
deploy-to-railway.js
create-otp-table.js
`;

fs.writeFileSync('.railwayignore', railwayIgnore);
console.log('✅ Created .railwayignore file');

console.log('\n🚀 Ready to deploy!');
console.log('==================');
console.log('1. Make sure your .env file has the correct values');
console.log('2. Run: railway up');
console.log('3. Set environment variables in Railway dashboard');
console.log('4. Get your deployment URL');
console.log('\n📋 Environment Variables to set in Railway:');
console.log('   - DB_HOST (Railway will provide this)');
console.log('   - DB_PORT=5432');
console.log('   - DB_NAME=railway');
console.log('   - DB_USER=postgres');
console.log('   - DB_PASSWORD (Railway will provide this)');
console.log('   - JWT_SECRET=your-secret-key');
console.log('   - EMAIL_USER=your-email@gmail.com');
console.log('   - EMAIL_PASS=your-app-password');
console.log('   - NODE_ENV=production');
console.log('   - PORT=5000');
console.log('\n🎯 After deployment, update your frontend config with the Railway URL!');
