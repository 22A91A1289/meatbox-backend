const { pool } = require('./src/config/database');

async function createOTPTable() {
  const client = await pool.connect();
  try {
    console.log('🔄 Creating OTP verifications table...');

    // Create OTP verifications table
    await client.query(`
      CREATE TABLE IF NOT EXISTS meatbox.otp_verifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES meatbox.users(id) ON DELETE CASCADE,
        email VARCHAR(255) NOT NULL,
        otp VARCHAR(10) NOT NULL,
        type VARCHAR(50) NOT NULL CHECK (type IN ('email_verification', 'password_reset')),
        used BOOLEAN DEFAULT FALSE,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create index for better performance
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_otp_verifications_email_otp 
      ON meatbox.otp_verifications(email, otp)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_otp_verifications_user_id 
      ON meatbox.otp_verifications(user_id)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_otp_verifications_expires_at 
      ON meatbox.otp_verifications(expires_at)
    `);

    console.log('✅ OTP verifications table created successfully!');
    console.log('📋 Table structure:');
    console.log('   - id: Primary key');
    console.log('   - user_id: Foreign key to users table');
    console.log('   - email: User email address');
    console.log('   - otp: 6-digit OTP code');
    console.log('   - type: email_verification or password_reset');
    console.log('   - used: Boolean flag for OTP usage');
    console.log('   - expires_at: OTP expiration timestamp');
    console.log('   - created_at: Record creation timestamp');
    console.log('   - updated_at: Record update timestamp');

  } catch (error) {
    console.error('❌ Error creating OTP table:', error);
  } finally {
    client.release();
    process.exit(0);
  }
}

createOTPTable();
