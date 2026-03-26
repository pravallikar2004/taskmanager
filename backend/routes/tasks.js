const express = require("express");
const { protectRoute, requireRole } = require("../middleware/auth");
const Task = require("../models/Task");
const User = require("../models/User");
const pool = require("../database/db");

const router = express.Router();

/* ================= GET TASKS ================= */
router.get("/", protectRoute, requireRole("teamlead", "developer"), async (req, res) => {
  try {
    console.log("Fetching tasks for:", req.user.email);

    let tasks = await Task.find({});

    if (req.user.role === "developer") {
      tasks = tasks.filter(task => {
        const assigneeEmail = task.assignee_email || task.assigneeEmail;
        return !assigneeEmail || assigneeEmail === req.user.email;
      });
    }

    res.json(tasks);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch tasks" });
  }
});


/* ================= CREATE TASK (FIXED) ================= */
router.post("/", protectRoute, requireRole("teamlead", "developer"), async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    const taskData = {
      title: title.trim(),
      details: description || "",
      status: "todo",
      priority: "medium",
      assigneeEmail: req.user.email, // assign to self
      ownerEmail: req.user.email,
      dueDate: null
    };

    const task = Object.assign(Object.create(Task.prototype), taskData);
    const savedTask = await task.save();

    if (req.app.get("io")) {
      req.app.get("io").emit("taskCreated", savedTask);
    }

    res.json({ message: "Task created!", task: savedTask });

  } catch (err) {
    console.error("Create task error:", err);
    res.status(500).json({ message: "Failed to create task" });
  }
});
router.post("/", protectRoute, requireRole("teamlead", "developer"), async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    console.log("🔥 INSERTING TASK:", title);

    const result = await pool.query(
      `INSERT INTO tasks (title, description, user_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [title, description || "", req.user.id]
    );

    console.log("✅ INSERT SUCCESS:", result.rows[0]);

    res.json(result.rows[0]);

  } catch (err) {
    console.error("❌ DB ERROR:", err);
    res.status(500).json({ message: "Failed to create task" });
  }
});

/* ================= DELETE TASK ================= */
router.delete("/:id", protectRoute, requireRole("teamlead", "developer"), async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);

    if (!task) return res.status(404).json({ message: "Task not found" });

    if (req.app.get("io")) {
      req.app.get("io").emit("taskDeleted", { taskID: task._id });
    }

    res.json({ message: "Task deleted!" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Delete failed" });
  }
});

module.exports = router;