
const express = require("express");
const { protectRoute, requireRole } = require("../middleware/auth");
const pool = require("../database/db");

const router = express.Router();router.post("/", protectRoute, requireRole("developer"), async (req, res) => {
  try {
    const { action } = req.body;

    if (!["punch-in", "punch-out"].includes(action)) {
      return res.status(400).json({ message: "Use 'punch-in' or 'punch-out'" });
    }

    const userResult = await pool.query(
      `SELECT u.*, dd.punch_status, dd.punch_in_time, dd.punch_out_time, dd.hours_worked_today 
       FROM users u
       LEFT JOIN developer_details dd ON u.id = dd.user_id
       WHERE u.email = $1`,
      [req.user.email]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = userResult.rows[0];
    const now = new Date();

    /* ========= PUNCH IN ========= */
    if (action === "punch-in") {

      const lastPunchDate = user.punch_in_time
        ? new Date(user.punch_in_time).toDateString()
        : null;

      const today = now.toDateString();

      if (lastPunchDate !== today) {
        await pool.query(
          `UPDATE developer_details SET
            punch_status = false,
            punch_in_time = NULL,
            punch_out_time = NULL,
            hours_worked_today = 0
           WHERE user_id = $1`,
          [user.id]
        );
      }

      if (lastPunchDate === today && user.punch_status === true) {
        return res.json({
          message: "Already punched in today!",
          punchStatus: "present",
          hoursWorkedToday: user.hours_worked_today || 0,
          punchInTime: user.punch_in_time,
          punchOutTime: user.punch_out_time
        });
      }

      await pool.query(
        `UPDATE developer_details SET
          punch_status = true,
          punch_in_time = $1
         WHERE user_id = $2`,
        [now, user.id]
      );
    }

    /* ========= PUNCH OUT ========= */
    else if (action === "punch-out") {

      // ✅ FETCH FRESH DATA (IMPORTANT FIX)
      const freshResult = await pool.query(
        `SELECT * FROM developer_details WHERE user_id = $1`,
        [user.id]
      );

      const fresh = freshResult.rows[0];

      if (!fresh.punch_in_time || fresh.punch_status !== true) {
        return res.status(400).json({ message: "Punch in first!" });
      }

      const hours = (now - new Date(fresh.punch_in_time)) / (1000 * 60 * 60);

      await pool.query(
        `UPDATE developer_details SET 
          punch_status = false,
          punch_out_time = $1,
          hours_worked_today = $2
        WHERE user_id = $3`,
        [now, Math.round(hours * 10) / 10, user.id]
      );
    }

    /* ========= FETCH UPDATED ========= */
    const updatedResult = await pool.query(
      `SELECT * FROM developer_details WHERE user_id = $1`,
      [user.id]
    );

    const updatedUser = updatedResult.rows[0];

    res.json({
      message: action === "punch-in" ? "Punched IN" : "Punched OUT",
      punchStatus: updatedUser.punch_status ? "present" : "absent",
      hoursWorkedToday: updatedUser.hours_worked_today || 0,
      punchInTime: updatedUser.punch_in_time,
      punchOutTime: updatedUser.punch_out_time
    });

  } catch (err) {
    console.error("Punch error:", err);
    res.status(500).json({ message: "Punch failed" });
  }
});
module.exports = router;