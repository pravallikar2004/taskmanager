const express = require("express");
const { protectRoute, requireRole } = require("../middleware/auth");
const pool = require("../database/db");

const router = express.Router();

router.get("/overview", protectRoute, requireRole("admin"), async (req, res) => {
  try {
    const client = await pool.connect();

    const devsResult = await client.query(
      `SELECT u.id, u.name, u.email, u.role, u.created_at FROM users u
       LEFT JOIN developer_details dd ON u.id = dd.user_id
       WHERE u.role = 'developer'
       ORDER BY u.name`
    );

    const statsPromises = devsResult.rows.map(async (user) => {
      const totalResult = await client.query(
        'SELECT COUNT(*) as count FROM tasks WHERE assignee_email = $1 OR assignee_email IS NULL',
        [user.email]
      );

      const onTimeResult = await client.query(
        `SELECT COUNT(*) as count FROM tasks 
         WHERE (assignee_email = $1 OR assignee_email IS NULL)
         AND final_status = 'done' 
         AND (delay_days = 0 OR delay_days IS NULL)`,
        [user.email]
      );

      const delayedResult = await client.query(
        `SELECT COUNT(*) as count FROM tasks 
         WHERE (assignee_email = $1 OR assignee_email IS NULL)
         AND final_status = 'done' 
         AND delay_days > 0`,
        [user.email]
      );

      const pendingResult = await client.query(
        `SELECT COUNT(*) as count FROM tasks 
         WHERE (assignee_email = $1 OR assignee_email IS NULL)
         AND final_status != 'done'`,
        [user.email]
      );

      const avgDelayResult = await client.query(
        `SELECT AVG(delay_days) as avg_delay FROM tasks 
         WHERE (assignee_email = $1 OR assignee_email IS NULL) AND final_status = 'done' AND delay_days > 0`,
        [user.email]
      );

      return {
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        totalTasks: parseInt(totalResult.rows[0].count),
        completedOnTime: parseInt(onTimeResult.rows[0].count),
        completedDelayed: parseInt(delayedResult.rows[0].count),
        pending: parseInt(pendingResult.rows[0].count),
        averageDelay: parseFloat(avgDelayResult.rows[0].avg_delay || 0).toFixed(1)
      };
    });

    const userStats = await Promise.all(statsPromises);
    
    const globalStatsResult = await client.query(
      `SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN final_status = 'done' THEN 1 END) as completed,
        COUNT(CASE WHEN final_status = 'done' AND delay_days <= 0 THEN 1 END) as on_time,
        COUNT(CASE WHEN final_status = 'done' AND delay_days > 0 THEN 1 END) as delayed
      FROM tasks`
    );
    const globalStats = globalStatsResult.rows[0];
    
    client.release();

    res.json({ 
      users: userStats,
      global: {
        total: parseInt(globalStats.total),
        completed: parseInt(globalStats.completed),
        onTime: parseInt(globalStats.on_time),
        delayed: parseInt(globalStats.delayed)
      }
    });
  } catch (err) {
    console.error('Analytics overview error:', err);
    res.status(500).json({ message: 'Failed to fetch analytics' });
  }
});

router.get("/user/:email", protectRoute, requireRole("admin"), async (req, res) => {
  try {
    const { email } = req.params;
    const client = await pool.connect();

    const userResult = await client.query(
      'SELECT id, name, email, role, created_at FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      client.release();
      return res.status(404).json({ message: 'User not found' });
    }

    const user = userResult.rows[0];

    const tasksResult = await client.query(
      `SELECT id, title, details, priority, due_date, completion_date, 
              delay_days, status, final_status, developer_status, teamlead_status,
              progress_percentage, submission_count, created_at, updated_at
       FROM tasks 
       WHERE assignee_email = $1 
       ORDER BY created_at DESC`,
      [email]
    );

    const tasks = tasksResult.rows.map(row => ({
      id: row.id,
      title: row.title,
      details: row.details,
      priority: row.priority,
      dueDate: row.due_date,
      completionDate: row.completion_date,
      delayDays: row.delay_days || 0,
      status: row.status,
      finalStatus: row.final_status,
      developerStatus: row.developer_status,
      teamleadStatus: row.teamlead_status,
      progressPercentage: row.progress_percentage || 0,
      submissionCount: row.submission_count || 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));

    client.release();

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.created_at
      },
      tasks
    });
  } catch (err) {
    console.error('User analytics error:', err);
    res.status(500).json({ message: 'Failed to fetch user analytics' });
  }
});

router.get("/teamlead-performance", protectRoute, requireRole("admin"), async (req, res) => {
  try {
    const client = await pool.connect();

    const teamleadsResult = await client.query(
      `SELECT id, name, email FROM users WHERE role = 'teamlead' ORDER BY name`
    );

    const statsPromises = teamleadsResult.rows.map(async (tl) => {
      const createdResult = await client.query(
        'SELECT COUNT(*) as count FROM tasks WHERE owner_email = $1',
        [tl.email]
      );

      const verifiedResult = await client.query(
        'SELECT COUNT(*) as count FROM tasks WHERE owner_email = $1 AND teamlead_verified_at IS NOT NULL',
        [tl.email]
      );

      const avgVerifyTimeResult = await client.query(
        `SELECT AVG(EXTRACT(EPOCH FROM (teamlead_verified_at - developer_submitted_at))/3600) as avg_hours
         FROM tasks 
         WHERE teamlead_verified_at IS NOT NULL 
         AND developer_submitted_at IS NOT NULL`
      );

      return {
        name: tl.name,
        email: tl.email,
        tasksCreated: parseInt(createdResult.rows[0].count),
        tasksVerified: parseInt(verifiedResult.rows[0].count),
        avgVerificationTimeHours: parseFloat(avgVerifyTimeResult.rows[0].avg_hours || 0).toFixed(1)
      };
    });

    const teamleadStats = await Promise.all(statsPromises);
    client.release();

    res.json({ teamleads: teamleadStats });
  } catch (err) {
    console.error('Teamlead performance error:', err);
    res.status(500).json({ message: 'Failed to fetch teamlead performance' });
  }
});

module.exports = router;