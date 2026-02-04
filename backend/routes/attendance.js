const express = require("express");
const { protectRoute, requireRole } = require("../middleware/auth");
const pool = require("../database/db");


const router = express.Router();

router.get("/my-attendance", protectRoute, requireRole("developer"), async (req, res) => {
  let client;
  try {
    client = await pool.connect();
    const result = await client.query(
      `SELECT dd.punch_status, dd.hours_worked_today, dd.punch_in_time, dd.punch_out_time, u.created_at as last_attendance_update 
       FROM users u
       LEFT JOIN developer_details dd ON u.id = dd.user_id
       WHERE u.email = $1`,
      [req.user.email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = result.rows[0];
    const today = new Date().toDateString();

    let punchStatus = 'absent';
    let punchInTime = null;
    let punchOutTime = null;
    let hoursWorkedToday = 0;

    if (user.punch_in_time) {
      const punchInDate = new Date(user.punch_in_time).toDateString();
      if (punchInDate === today) {
        punchInTime = user.punch_in_time;
        if (user.punch_out_time) {
          const punchOutDate = new Date(user.punch_out_time).toDateString();
          if (punchOutDate === today) {
            punchOutTime = user.punch_out_time;
            punchStatus = 'completed';
            hoursWorkedToday = user.hours_worked_today || 0;
          } else {
            punchStatus = 'present';
          }
        } else {
          punchStatus = 'present';
        }
      } else {
        await client.query(
          `UPDATE developer_details SET
            punch_status = 'absent',
            punch_in_time = NULL,
            punch_out_time = NULL,
            hours_worked_today = 0
           WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
          [req.user.email]
        );
      }
    }

    res.json({
      punchStatus,
      hoursWorkedToday,
      punchInTime,
      punchOutTime,
      lastAttendanceUpdate: user.last_attendance_update
    });
  } catch (err) {
    console.error("Error fetching attendance:", err);
    res.status(500).json({ message: "Failed to fetch attendance" });
  } finally {
    if (client) client.release();
  }
});

router.post("/", protectRoute, requireRole("developer"), async (req, res) => {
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

    if (action === "punch-in") {
      const lastPunchDate = user.punch_in_time
        ? new Date(user.punch_in_time).toDateString()
        : null;

      const today = now.toDateString();

      if (lastPunchDate !== today) {
        await pool.query(
          `UPDATE developer_details SET
            punch_status = 'absent',
            punch_in_time = NULL,
            punch_out_time = NULL,
            hours_worked_today = 0
           WHERE user_id = $1`,
          [user.id]
        );
      }

      if (lastPunchDate === today && user.punch_status === 'present') {
        if (req.app.get('io')) {
          req.app.get('io').emit("attendanceUpdated", {
            email: req.user.email,
            punchStatus: user.punch_status,
            hoursWorkedToday: user.hours_worked_today || 0
          });
        }

        const updatedResult = await pool.query(
          `SELECT dd.punch_status, dd.hours_worked_today, dd.punch_in_time, dd.punch_out_time 
           FROM developer_details dd WHERE dd.user_id = $1`,
          [user.id]
        );
        const updatedUser = updatedResult.rows[0];

        return res.json({
          message: "Already punched in today!",
          punchStatus: updatedUser.punch_status,
          hoursWorkedToday: updatedUser.hours_worked_today || 0,
          punchInTime: updatedUser.punch_in_time,
          punchOutTime: updatedUser.punch_out_time
        });
      }

      await pool.query(
        `UPDATE developer_details SET
          punch_status = 'present',
          punch_in_time = $1,
          updated_at = $1
         WHERE user_id = $2`,
        [now, user.id]
      );

      

    } else if (action === "punch-out") {
      if (!user.punch_in_time || user.punch_status !== "present") {
        console.log(" Punch out blocked:", user.punch_status);
        return res.status(400).json({ message: "Punch in first!" });
      }

      const hours = (now - new Date(user.punch_in_time)) / (1000 * 60 * 60);

      await pool.query(
        `UPDATE developer_details SET 
          punch_status = 'completed',
          punch_out_time = $1,
          hours_worked_today = $2,
          updated_at = $1
        WHERE user_id = $3`,
        [now, Math.round(hours * 10) / 10, user.id]
      );


    }

    const updatedResult = await pool.query(
      `SELECT dd.punch_status, dd.hours_worked_today, dd.punch_in_time, dd.punch_out_time 
       FROM developer_details dd WHERE dd.user_id = $1`,
      [user.id]
    );

    const updatedUser = updatedResult.rows[0];

    if (req.app.get('io')) {
      req.app.get('io').emit("attendanceUpdated", {
        email: req.user.email,
        punchStatus: updatedUser.punch_status,
        hoursWorkedToday: updatedUser.hours_worked_today || 0
      });
    }

    res.json({
      message: `${action === 'punch-in' ? ' Punched IN' : ' Punched OUT'}`,
      punchStatus: updatedUser.punch_status,
      hoursWorkedToday: updatedUser.hours_worked_today || 0,
      punchInTime: updatedUser.punch_in_time,
      punchOutTime: updatedUser.punch_out_time
    });

  } catch (err) {
    console.error("Punch error:", err);
    res.status(500).json({ message: "Punch failed" });
  }
});

// Get all developers (for teamleads and admins) - both routes for compatibility
router.get("/developers", protectRoute, requireRole("teamlead", "admin"), async (req, res) => {
  let client;
  try {
    client = await pool.connect();
    const result = await client.query(
      `SELECT u.id, u.name, u.email, u.role, u.created_at as last_attendance_update, dd.punch_status, dd.punch_in_time, dd.punch_out_time, 
              dd.hours_worked_today, u.created_at
       FROM users u
       LEFT JOIN developer_details dd ON u.id = dd.user_id
       WHERE u.role = 'developer' AND dd.punch_status='present' ORDER BY u.name`
    );

    const today = new Date().toDateString();
    const mapped = result.rows.map(dev => {
      let punchStatus = 'absent';
      let punchInTime = null;
      let punchOutTime = null;
      let hoursWorkedToday = 0;

      if (dev.punch_in_time) {
        const punchInDate = new Date(dev.punch_in_time).toDateString();
        if (punchInDate === today) {
          punchInTime = dev.punch_in_time;
          if (dev.punch_out_time) {
            const punchOutDate = new Date(dev.punch_out_time).toDateString();
            if (punchOutDate === today) {
              punchOutTime = dev.punch_out_time;
              punchStatus = 'completed';
              hoursWorkedToday = dev.hours_worked_today || 0;
            } else {
              punchStatus = 'present';
            }
          } else {
            punchStatus = 'present';
            const now = new Date();
            const hours = (now - new Date(dev.punch_in_time)) / (1000 * 60 * 60);
            hoursWorkedToday = Math.round(hours * 10) / 10;
          }
        }
      }

      return {
        _id: dev.id.toString(),
        name: dev.name,
        email: dev.email,
        attendance: punchStatus || 'absent',
        punchStatus,
        hoursWorkedToday,
        punchInTime,
        punchOutTime,
        lastAttendanceUpdate: dev.last_attendance_update,
        loginTime: dev.created_at
      };
    });

    res.json(mapped);
  } catch (err) {
    console.error("Error fetching developers:", err);
    res.status(500).json({ message: "Failed to fetch developers" });
  } finally {
    if (client) client.release();
  }
});

module.exports = router;