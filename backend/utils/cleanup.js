const pool = require("../database/db");

async function deleteOldTasks(io) {
  try {
    const oneMonthAgo = new Date();
    oneMonthAgo.setDate(oneMonthAgo.getDate() - 30);
    oneMonthAgo.setHours(0, 0, 0, 0);

    console.log(`Checking for tasks older than: ${oneMonthAgo.toISOString()}`);

    const client = await pool.connect();
    const result = await client.query(
      'DELETE FROM tasks WHERE created_at < $1',
      [oneMonthAgo]
    );
    client.release();

    if (result.rowCount > 0) {
      console.log(`Deleted ${result.rowCount} task(s) older than 1 month`);
      if (io) {
        io.emit("tasksCleaned", { deletedCount: result.rowCount });
      }
    } else {
      console.log(`No tasks older than 1 month found`);
    }
  } catch (err) {
    console.error("Error deleting old tasks:", err);
  }
}

async function resetDailyAttendance() {
  try {
    const client = await pool.connect();

    await client.query(`
      UPDATE users
      SET
        punch_status = 'absent',
        punch_in_time = NULL,
        punch_out_time = NULL,
        hours_worked_today = 0
    `);

    client.release();
  } catch (err) {
  }
}

module.exports = { deleteOldTasks, resetDailyAttendance };