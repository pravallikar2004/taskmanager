const express = require("express");
const { protectRoute, requireRole } = require("../middleware/auth");
const Task = require("../models/Task");
const User = require("../models/User");
const pool = require("../database/db");

const router = express.Router();

const setTaskComplete = (task) => {
  const now = new Date();
  
  task.status = "done";
  
  task.progressPercentage = 100;
  task.progress_percentage = 100;
  
  task.developerStatus = "submitted";
  task.developer_status = "submitted";
  
  task.teamleadStatus = "approved";
  task.teamlead_status = "approved";
  
  task.finalStatus = "done";
  task.final_status = "done";
  
  task.completionDate = now;
  task.completion_date = now;
  
  task.reworkFeedback = null;
  task.rework_feedback = null;
  
  if (task.dueDate || task.due_date) {
    const dueDate = new Date(task.dueDate || task.due_date);
    dueDate.setHours(0, 0, 0, 0);
    const completionDate = new Date(now);
    completionDate.setHours(0, 0, 0, 0);
    
    const diffMs = completionDate.getTime() - dueDate.getTime();
    task.delayDays = diffMs > 0 ? Math.floor(diffMs / (1000 * 60 * 60 * 24)) : 0;
    task.delay_days = task.delayDays;
  } else {
    task.delayDays = 0;
    task.delay_days = 0;
  }
};

const clearCompletionFields = (task) => {
  task.finalStatus = "pending";
  task.final_status = "pending";
  task.progressPercentage = task.progressPercentage || 0;
  task.progress_percentage = task.progress_percentage || 0;
  task.developerStatus = "pending";
  task.developer_status = "pending";
  task.teamleadStatus = "pending";
  task.teamlead_status = "pending";
  task.completionDate = null;
  task.completion_date = null;
  task.delayDays = null;
  task.delay_days = null;
};

router.get("/", protectRoute, requireRole("teamlead", "developer"), async (req, res) => {
  try {
    console.log(" Fetching tasks for user:", req.user.email, "Role:", req.user.role);
    
    let tasks = await Task.find({});
    console.log("Total tasks from DB:", tasks.length);
    
    if (req.user.role === 'developer') {
      tasks = tasks.filter(task => {
        const assigneeEmail = task.assignee_email || task.assigneeEmail;
        return !assigneeEmail || assigneeEmail === req.user.email;
      });
      console.log("Filtered tasks for developer:", tasks.length);
    } else {
      console.log("Team lead sees all tasks:", tasks.length);
    }
    
    res.json(tasks);
  } catch (err) {
    console.error("Error fetching tasks:", err);
    res.status(500).json({ error: "Failed to load tasks" });
  }
});

router.get("/:id", protectRoute, requireRole("teamlead", "developer"), async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  } catch (err) {
    console.error("Error fetching task:", err);
    res.status(500).json({ message: "Error fetching task" });
  }
});

router.post("/", protectRoute, requireRole("teamlead"), async (req, res) => {
  try {
    const { title, details, status, priority, assigneeEmail, dueDate } = req.body;

    if (!title || !details) {
      return res.status(400).json({ message: "Title and details are required" });
    }

    let finalAssigneeEmail = null;
    if (assigneeEmail && assigneeEmail.trim() !== "") {
      const assignee = await User.findOne({ email: assigneeEmail.trim(), role: "developer" });
      if (!assignee) {
        return res.status(400).json({ message: "Invalid developer email" });
      }
      finalAssigneeEmail = assigneeEmail.trim();
    }

    let finalDueDate = null;
    if (dueDate && dueDate.trim() !== "") {
      try {
        const deadlineDate = new Date(dueDate + 'T00:00:00');
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        deadlineDate.setHours(0, 0, 0, 0);
        
        console.log("Validating Create Task Date:");
        console.log("  Input Due Date:", dueDate);
        console.log("  Normalized Deadline:", deadlineDate.toISOString());
        console.log("  Normalized Today:", today.toISOString());
        console.log("  Is Past?", deadlineDate < today);
        
        if (isNaN(deadlineDate.getTime())) {
         return res.status(400).json({ message: "Invalid date format" });
        }

        if (deadlineDate < today) {
          console.log(" REJECTED: Deadline is in the past!");
          return res.status(400).json({ message: "Cannot create task with a deadline in the past" });
        }
        finalDueDate = deadlineDate;
      } catch (dateErr) {
        return res.status(400).json({ message: "Invalid date format" });
      }
    }

    console.log("Create task body:", req.body);
    const taskData = {
      title: title.trim(),
      details: details.trim(),
      status: status || "todo",
      priority: priority || "medium",
      assigneeEmail: finalAssigneeEmail,
      dueDate: finalDueDate,
      ownerEmail: req.user.email,
    };

    const task = Object.assign(Object.create(Task.prototype), taskData);
    const savedTask = await task.save();

    if (req.app.get('io')) {
      req.app.get('io').emit("taskCreated", savedTask);
    }

    console.log("Task saved:", {
      id: savedTask._id,
      title: savedTask.title,
      dueDate: savedTask.dueDate,
    });
    res.json({ message: "Task created!", task: savedTask });
  } catch (err) {
    console.error("Error creating task:", err);
    res.status(500).json({ message: err.message || "Failed to create task" });
  }
});

// Update task metadata
router.put("/:id", protectRoute, requireRole("teamlead", "admin"), async (req, res) => {
  try {
    const { title, details, status, priority, dueDate, assigneeEmail } = req.body;
    const taskData = await Task.findById(req.params.id);

    if (!taskData) return res.status(404).json({ message: "Task not found" });

    const task = Object.assign(Object.create(Task.prototype), taskData);
    task.title = title ?? task.title;
    task.details = details ?? task.details;
    task.status = status ?? task.status;
    task.priority = priority ?? task.priority;

    if (assigneeEmail !== undefined) {
      if (assigneeEmail) {
        const assigneeResult = await pool.query(`
        SELECT u.email
        FROM users u
        JOIN developer_details dd ON u.id = dd.user_id
        WHERE u.email = $1
        AND u.role = 'developer'
        AND dd.punch_status = 'present'
      `, [assigneeEmail]);

       if (assigneeResult.rows.length === 0) {
       return res.status(400).json({ message: "Developer is not currently logged in" });
      }
        task.assigneeEmail = assigneeEmail;
      }
    }
    
    if (dueDate !== undefined) {
      if (dueDate) {
        const deadlineDate = new Date(dueDate + 'T00:00:00');
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        deadlineDate.setHours(0, 0, 0, 0);

        console.log("Update date validation - Today:", today, "Deadline:", deadlineDate);

        if (deadlineDate < today) {
         return res.status(400).json({ message: "Cannot set deadline to a past date" });
        }
        task.dueDate = deadlineDate;
      } else {
        task.dueDate = null;
      }
    }

    const updatedTask = await task.save();
    if (req.app.get('io')) {
      req.app.get('io').emit("taskUpdated", updatedTask);
    }
    res.json({ message: "Task updated!", task: updatedTask });
  } catch (err) {
    console.error("Update task error:", err);
    res.status(500).json({ message: "Update failed" });
  }
});

router.delete("/:id", protectRoute, requireRole("teamlead"), async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    if (req.app.get('io')) {
      req.app.get('io').emit("taskDeleted", { taskID: task._id });
    }

    res.json({ message: "Task deleted!" });
  } catch (err) {
    console.error("Delete task error:", err);
    res.status(500).json({ message: "Delete failed" });
  }
});

router.put("/:id/assign", protectRoute, requireRole("teamlead"), async (req, res) => {
  try {
    const { assigneeEmail } = req.body;
    const taskData = await Task.findById(req.params.id);

    if (!taskData) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (assigneeEmail) {
    const assigneeResult = await pool.query(`
     SELECT 1
     FROM users u
     JOIN developer_details dd ON u.id = dd.user_id
     WHERE u.email = $1
     AND u.role = 'developer'
     AND dd.punch_status = 'present'
   `, [assigneeEmail]);

    if (assigneeResult.rows.length === 0) {
    return res.status(400).json({ message: "Developer is not currently logged in" });
  }
    }

    const task = Object.assign(Object.create(Task.prototype), taskData);
    task.assigneeEmail = assigneeEmail || null;
    const updatedTask = await task.save();

    if (req.app.get('io')) {
      req.app.get('io').emit("taskUpdated", updatedTask);
    }
    res.json({ message: "Task assigned successfully", task: updatedTask });
  } catch (err) {
    console.error("Error assigning task:", err);
    res.status(500).json({ message: "Failed to assign task" });
  }
});

router.put("/:id/status", protectRoute, requireRole("teamlead"), async (req, res) => {
  try {
    const { status } = req.body;
    const taskData = await Task.findById(req.params.id);
    if (!taskData) return res.status(404).json({ message: "Task not found" });

    const validStatuses = ['todo', 'in-progress', 'awaiting-review', 'rework-required', 'done'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const task = Object.assign(Object.create(Task.prototype), taskData);
    task.status = status;
    
    if (status === 'done') {
      setTaskComplete(task);
    } else {
      clearCompletionFields(task);
    }

    const updatedTask = await task.save();
    if (req.app.get('io')) {
      req.app.get('io').emit("taskUpdated", updatedTask);
    }
    res.json({ message: "Task status updated", task: updatedTask });
  } catch (err) {
    console.error("Error updating task status:", err);
    res.status(500).json({ message: `Failed to update task status: ${err.message}` });
  }
});

router.put("/:id/developer-update", protectRoute, requireRole("developer"), async (req, res) => {
  try {
    const { progressPercentage, developerUpdate, proof, imageUrl, externalLink, submit } = req.body;

    const taskData = await Task.findById(req.params.id);
    if (!taskData) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (taskData.assignee_email && taskData.assignee_email !== req.user.email) {
      return res.status(403).json({ message: "You can only update tasks assigned to you" });
    }

    const MAX_SUBMISSIONS = 3;
    if (submit && (taskData.submission_count || 0) >= MAX_SUBMISSIONS) {
      return res.status(400).json({
        message: `Maximum submission limit (${MAX_SUBMISSIONS}) reached. Please contact Team Lead.`
      });
    }

    const task = Object.assign(Object.create(Task.prototype), taskData);

    if (progressPercentage !== undefined) {
      const p = Number(progressPercentage);
      if (Number.isNaN(p) || p < 0 || p > 100) {
        return res.status(400).json({ message: "progressPercentage must be between 0 and 100" });
      }
      task.progressPercentage = p;
    }

    if (developerUpdate !== undefined) {
      task.developerUpdate = developerUpdate;
    }

    if (proof !== undefined) {
      task.proof = proof;
    }

    if (imageUrl !== undefined) {
      task.imageUrl = imageUrl;
    }

    if (externalLink !== undefined) {
      task.externalLink = externalLink;
    }

    if (submit) {
      task.developerStatus = "submitted";
      task.developerSubmittedAt = new Date();
      task.lastSubmissionAt = new Date();
      task.submissionCount = (taskData.submission_count || 0) + 1;
      task.status = "awaiting-review";
    } else {
      if (task.status === "todo" || task.status === "rework-required") {
        task.status = "in-progress";
      }
    }

    const updatedTask = await task.save();
    if (req.app.get('io')) {
      req.app.get('io').emit("taskUpdated", updatedTask);
    }

    res.json({
      message: "Task progress updated and submitted for verification",
      task: updatedTask,
      remainingSubmissions: MAX_SUBMISSIONS - updatedTask.submissionCount
    });
  } catch (err) {
    console.error("Developer update error:", err);
    res.status(500).json({ message: "Failed to update task progress" });
  }
});

router.put("/:id/verify", protectRoute, requireRole("teamlead", "admin"), async (req, res) => {
  try {
    const { action, newDueDate } = req.body;

    const taskData = await Task.findById(req.params.id);
    if (!taskData) {
      return res.status(404).json({ message: "Task not found" });
    }

    const task = Object.assign(Object.create(Task.prototype), taskData);

    if (!action || !["approve", "rework"].includes(action)) {
      return res.status(400).json({ message: "Invalid action. Must be 'approve' or 'rework'" });
    }

    if (action === "approve") {
      // ✅ ONE SOURCE OF TRUTH: Use shared completion logic (no conflicts!)
      setTaskComplete(task);
      task.teamleadVerifiedAt = new Date();
      
    } else if (action === "rework") {
      console.log("Processing Rework Request:");
      console.log("  Feedback:", req.body.reworkFeedback);
      console.log("  New Deadline:", req.body.newDueDate);
      
      task.teamleadStatus = "rework";
      task.developerStatus = "pending";
      task.status = "rework-required";
      clearCompletionFields(task); // Clear completion on rework
      
      const { reworkFeedback } = req.body;

      if (reworkFeedback !== undefined) {
        task.reworkFeedback = reworkFeedback;
        task.rework_feedback = reworkFeedback;
      }

      if (newDueDate) {
        const deadlineDate = new Date(newDueDate + "T00:00:00");
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        deadlineDate.setHours(0, 0, 0, 0);

        if (Number.isNaN(deadlineDate.getTime())) {
          return res.status(400).json({ message: "Invalid date format" });
        }
        task.dueDate = deadlineDate;
        task.due_date = deadlineDate;
      }
    }

    const updatedTask = await task.save();
    if (req.app.get('io')) {
      req.app.get('io').emit("taskUpdated", updatedTask);
    }

    res.json({ message: "Task verification updated", task: updatedTask });
  } catch (err) {
    console.error("Task verification error:", err);
    res.status(500).json({ message: "Failed to verify task" });
  }
});


router.put("/:id/assign-to-all-present", protectRoute, requireRole("teamlead", "admin"), async (req, res) => {
  try {
    const taskId = req.params.id;
    
    // Get the task
    const taskData = await Task.findById(taskId);
    if (!taskData) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Get all present developers using the same join as in User model
    const presentDevelopersResult = await pool.query(`
      SELECT u.email FROM users u
      LEFT JOIN developer_details dd ON u.id = dd.user_id
      WHERE dd.punch_status IN ('present', 'completed') AND u.role = 'developer'
    `);
    
    const presentDeveloperEmails = presentDevelopersResult.rows.map(row => row.email);
    
    // Update the task to be unassigned (null assignee) so all present developers can see it
    const task = Object.assign(Object.create(Task.prototype), taskData);
    task.assigneeEmail = null; // Unassign the task so all present developers can see it
    const updatedTask = await task.save();

    // Emit socket event to notify all users
    if (req.app.get('io')) {
      req.app.get('io').emit("taskUpdated", updatedTask);
    }

    res.json({ 
      message: `Task made available to all ${presentDeveloperEmails.length} present developers`, 
      task: updatedTask,
      availableTo: presentDeveloperEmails 
    });
  } catch (err) {
    console.error("Error making task available to all present developers:", err);
    res.status(500).json({ message: "Failed to make task available to all present developers" });
  }
});

module.exports = router;
