import { query, connectDatabase } from '../database/connection';
import bcrypt from 'bcryptjs';
import fs from 'fs/promises';
import path from 'path';

async function setupDatabase() {
  try {
    console.log('🚀 Setting up database...');
    
    // Connect to database
    await connectDatabase();
    
    // Read and execute schema
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    console.log('📋 Executing database schema...');
    await query(schema);
    console.log('✅ Database schema created successfully');
    
    // Create test user
    console.log('👤 Creating test user...');
    const hashedPassword = await bcrypt.hash('Test123!', 12);
    
    const testUser = await query(`
      INSERT INTO users (
        email, 
        password_hash, 
        display_name, 
        username, 
        style_aesthetic,
        email_verified,
        is_active
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7
      ) ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        display_name = EXCLUDED.display_name,
        updated_at = NOW()
      RETURNING id, email, display_name
    `, [
      'test@wearable.ai',
      hashedPassword,
      'Test User',
      'testuser',
      'casual',
      true,
      true
    ]);
    
    console.log('✅ Test user created:', testUser.rows[0]);
    
    console.log('🎉 Database setup completed successfully!');
    console.log('📧 Test user email: test@wearable.ai');
    console.log('🔑 Test user password: Test123!');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  }
}

// Run setup if this file is executed directly
if (require.main === module) {
  setupDatabase()
    .then(() => {
      console.log('✅ Setup completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Setup failed:', error);
      process.exit(1);
    });
}

export { setupDatabase }; 