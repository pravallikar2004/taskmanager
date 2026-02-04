const pool = require('./db');

async function addMissingColumns() {
  const client = await pool.connect();
  try {
    console.log('Adding missing columns to tasks table...');
    
    await client.query('ALTER TABLE tasks ADD COLUMN IF NOT EXISTS image_url TEXT');
    console.log('Added image_url column');
    
    await client.query('ALTER TABLE tasks ADD COLUMN IF NOT EXISTS external_link TEXT');
    console.log('Added external_link column');
    
    await client.query('ALTER TABLE tasks ADD COLUMN IF NOT EXISTS submission_count INTEGER DEFAULT 0');
    console.log('Added submission_count column');
    
    await client.query('ALTER TABLE tasks ADD COLUMN IF NOT EXISTS rework_feedback TEXT');
    console.log('Added rework_feedback column');
    
    await client.query('ALTER TABLE tasks ADD COLUMN IF NOT EXISTS last_submission_at TIMESTAMP');
    console.log('Added last_submission_at column');
    
    await client.query('UPDATE tasks SET submission_count = 0 WHERE submission_count IS NULL');
    console.log('Updated existing rows with default values');
    
    const result = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'tasks' 
      ORDER BY ordinal_position
    `);
    
    console.log('\n Current tasks table columns:');
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}`);
    });
    
    console.log('\n All missing columns added successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  } finally {
    client.release();
  }
}

addMissingColumns();