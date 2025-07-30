import { query, connectDatabase } from '../database/connection';

async function migrateStylistTables() {
  try {
    console.log('🚀 Migrating stylist tables...');
    
    // Connect to database
    await connectDatabase();
    
    // Create stylist_sessions table
    console.log('📋 Creating stylist_sessions table...');
    await query(`
      CREATE TABLE IF NOT EXISTS stylist_sessions (
        id VARCHAR(255) PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        messages JSONB DEFAULT '[]'::jsonb,
        context JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    
    // Create stylist_feedback table
    console.log('📋 Creating stylist_feedback table...');
    await query(`
      CREATE TABLE IF NOT EXISTS stylist_feedback (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        session_id VARCHAR(255) REFERENCES stylist_sessions(id) ON DELETE CASCADE,
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        feedback TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    
    // Create style_quiz_responses table
    console.log('📋 Creating style_quiz_responses table...');
    await query(`
      CREATE TABLE IF NOT EXISTS style_quiz_responses (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        quiz_id VARCHAR(255) NOT NULL,
        question_id INTEGER NOT NULL,
        answer TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);
    
    // Create indexes
    console.log('📋 Creating indexes...');
    await query(`
      CREATE INDEX IF NOT EXISTS idx_stylist_sessions_user_id ON stylist_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_stylist_sessions_updated_at ON stylist_sessions(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_stylist_feedback_user_id ON stylist_feedback(user_id);
      CREATE INDEX IF NOT EXISTS idx_stylist_feedback_session_id ON stylist_feedback(session_id);
      CREATE INDEX IF NOT EXISTS idx_style_quiz_responses_user_id ON style_quiz_responses(user_id);
      CREATE INDEX IF NOT EXISTS idx_style_quiz_responses_quiz_id ON style_quiz_responses(quiz_id);
    `);
    
    console.log('✅ Stylist tables migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  migrateStylistTables()
    .then(() => {
      console.log('✅ Migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    });
}

export { migrateStylistTables }; 