const pool = require("../database/db");

class Task {
  static async find(query = {}) {
    try {
      const result = await pool.query(
        "SELECT * FROM tasks ORDER BY created_at DESC"
      );
      return result.rows.map((row) => {
        const task = this._mapDbToTask(row);
        Object.setPrototypeOf(task, Task.prototype);
        return task;
      });
    } catch (err) {
      console.error("Task.find error:", err);
      throw err;
    }
  }

  static async findById(id) {
    try {
      const result = await pool.query(
        "SELECT * FROM tasks WHERE id = $1",
        [id]
      );
      if (result.rows.length === 0) return null;

      const task = this._mapDbToTask(result.rows[0]);
      Object.setPrototypeOf(task, Task.prototype);
      return task;
    } catch (err) {
      console.error("Task.findById error:", err);
      throw err;
    }
  }

  
  static _mapDbToTask(row) {
    return {
      id: row.id,
      _id: row.id,
      title: row.title,
      details: row.details,
      status: row.status,
      priority: row.priority,

      assigneeEmail: row.assignee_email,
      assignee_email: row.assignee_email,

      ownerEmail: row.owner_email,
      owner_email: row.owner_email,

      dueDate: row.due_date,
      due_date: row.due_date,

      progressPercentage: row.progress_percentage ?? 0,
      progress_percentage: row.progress_percentage ?? 0,

      developerUpdate: row.developer_update,
      developer_update: row.developer_update,

      proof: row.proof,

      imageUrl: row.image_url,
      image_url: row.image_url,

      externalLink: row.external_link,
      external_link: row.external_link,

      developerStatus: row.developer_status ?? "pending",
      developer_status: row.developer_status ?? "pending",

      developerSubmittedAt: row.developer_submitted_at,
      developer_submitted_at: row.developer_submitted_at,

      teamleadStatus: row.teamlead_status ?? "pending",
      teamlead_status: row.teamlead_status ?? "pending",

      teamleadVerifiedAt: row.teamlead_verified_at,
      teamlead_verified_at: row.teamlead_verified_at,

      finalStatus: row.final_status ?? "pending",
      final_status: row.final_status ?? "pending",

      completionDate: row.completion_date,
      completion_date: row.completion_date,

      delayDays: row.delay_days ?? 0,
      delay_days: row.delay_days ?? 0,

      reworkFeedback: row.rework_feedback,
      rework_feedback: row.rework_feedback,

      submissionCount: row.submission_count ?? 0,
      submission_count: row.submission_count ?? 0,

      lastSubmissionAt: row.last_submission_at,
      last_submission_at: row.last_submission_at,

      createdAt: row.created_at,
      created_at: row.created_at,

      updatedAt: row.updated_at,
      updated_at: row.updated_at,
    };
  }

  static async findByIdAndDelete(id) {
    try {
      const result = await pool.query(
        "DELETE FROM tasks WHERE id = $1 RETURNING *",
        [id]
      );
      if (result.rows.length === 0) return null;

      const task = this._mapDbToTask(result.rows[0]);
      Object.setPrototypeOf(task, Task.prototype);
      return task;
    } catch (err) {
      console.error("Task.findByIdAndDelete error:", err);
      throw err;
    }
  }

  async save() {
    try {
      if (this.id) {
        // Update existing task
        const result = await pool.query(
          `UPDATE tasks SET
            title = $1,
            details = $2,
            status = $3,
            priority = $4,
            assignee_email = $5,
            due_date = $6,
            progress_percentage = $7,
            developer_update = $8,
            proof = $9,
            image_url = $10,
            external_link = $11,
            developer_status = $12,
            developer_submitted_at = $13,
            teamlead_status = $14,
            teamlead_verified_at = $15,
            final_status = $16,
            completion_date = $17,
            delay_days = $18,
            rework_feedback = $19,
            submission_count = $20,
            last_submission_at = $21,
            updated_at = NOW()
          WHERE id = $22
          RETURNING *`,
          [
            this.title,
            this.details,
            this.status,
            this.priority,
            this.assignee_email ?? this.assigneeEmail,
            this.due_date ?? this.dueDate,
            this.progress_percentage ?? this.progressPercentage ?? 0,
            this.developer_update ?? this.developerUpdate,
            this.proof,
            this.image_url ?? this.imageUrl,
            this.external_link ?? this.externalLink,
            this.developer_status ?? this.developerStatus,
            this.developer_submitted_at ?? this.developerSubmittedAt,
            this.teamlead_status ?? this.teamleadStatus,
            this.teamlead_verified_at ?? this.teamleadVerifiedAt,
            this.final_status ?? this.finalStatus,
            this.completion_date ?? this.completionDate,
            this.delay_days ?? this.delayDays ?? 0,
            this.rework_feedback ?? this.reworkFeedback ?? null,
            this.submission_count ?? this.submissionCount ?? 0,
            this.last_submission_at ?? this.lastSubmissionAt,
            this.id,
          ]
        );

        const updated = Task._mapDbToTask(result.rows[0]);
        Object.setPrototypeOf(updated, Task.prototype);
        return updated;
      } else {
        // Create new task
        const result = await pool.query(
          `INSERT INTO tasks (
            title,
            details,
            status,
            priority,
            assignee_email,
            due_date,
            owner_email,
            progress_percentage,
            developer_status,
            teamlead_status,
            final_status,
            submission_count,
            created_at,
            updated_at
          )
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW(),NOW())
          RETURNING *`,
          [
            this.title,
            this.details,
            this.status ?? "todo",
            this.priority ?? "medium",
            this.assignee_email ?? this.assigneeEmail,
            this.due_date ?? this.dueDate,
            this.owner_email ?? this.ownerEmail,
            0,
            "pending",
            "pending",
            "pending",
            0,
          ]
        );

        const created = Task._mapDbToTask(result.rows[0]);
        Object.setPrototypeOf(created, Task.prototype);
        return created;
      }
    } catch (err) {
      console.error("Task.save error:", err);
      throw err;
    }
  }
}

module.exports = Task;
