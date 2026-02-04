

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'developer' CHECK (role IN ('admin', 'developer', 'teamlead')),
    attendance VARCHAR(50) DEFAULT 'absent' CHECK (attendance IN ('present', 'absent')),
    last_attendance_update TIMESTAMP,
    punch_status VARCHAR(50) DEFAULT 'absent' CHECK (punch_status IN ('absent', 'present', 'completed')),
    punch_in_time TIMESTAMP,
    punch_out_time TIMESTAMP,
    hours_worked_today NUMERIC(5,1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    details TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'todo' CHECK (status IN ('todo', 'in-progress', 'awaiting-review', 'rework-required', 'done')),
    priority VARCHAR(50) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    assignee_email VARCHAR(255),
    owner_email VARCHAR(255),
    due_date DATE,
    progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    developer_update TEXT,
    proof TEXT,
    image_url TEXT,
    external_link TEXT,
    developer_submitted_at TIMESTAMP,
    teamlead_verified_at TIMESTAMP,
    developer_status VARCHAR(50) DEFAULT 'pending' CHECK (developer_status IN ('pending', 'submitted')),
    teamlead_status VARCHAR(50) DEFAULT 'pending' CHECK (teamlead_status IN ('pending', 'approved', 'rework')),
    final_status VARCHAR(50) DEFAULT 'pending' CHECK (final_status IN ('pending', 'done')),
    completion_date DATE,
    delay_days INTEGER DEFAULT 0,
    submission_count INTEGER DEFAULT 0,
    rework_feedback TEXT,
    last_submission_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assignee_email) REFERENCES users(email) ON DELETE SET NULL
);


CREATE TABLE IF NOT EXISTS attachments (
    id SERIAL PRIMARY KEY,
    task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
    original_name VARCHAR(255),
    mime_type VARCHAR(100),
    path VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_email);
CREATE INDEX IF NOT EXISTS idx_tasks_owner ON tasks(owner_email);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at);
CREATE INDEX IF NOT EXISTS idx_attachments_task_id ON attachments(task_id);


CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';


CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


