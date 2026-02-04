const pool = require("../database/db");

class User {
  static async findOne(query) {
    try {
      const { email, role, id } = query;
      let queryText = `
        SELECT u.*, dd.punch_status, dd.punch_in_time, dd.punch_out_time, dd.hours_worked_today 
        FROM users u
        LEFT JOIN developer_details dd ON u.id = dd.user_id
        WHERE 1=1
      `;
      let params = [];
      let paramIndex = 1;

      if (email) {
        queryText += ` AND u.email = $${paramIndex++}`;
        params.push(email);
      }

      if (role) {
        queryText += ` AND u.role = $${paramIndex++}`;
        params.push(role);
      }

      if (id) {
        queryText += ` AND u.id = $${paramIndex++}`;
        params.push(id);
      }

      const result = await pool.query(queryText, params);
      if (result.rows.length === 0) return null;

      const user = result.rows[0];
      Object.setPrototypeOf(user, User.prototype);
      return user;
    } catch (err) {
      console.error("User.findOne error:", err);
      throw err;
    }
  }

  static async create(userData) {
    try {
      const { name, email, password, role } = userData;
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const userRes = await client.query(
          `INSERT INTO users (name, email, password, role, created_at) 
           VALUES ($1, $2, $3, $4, NOW()) 
           RETURNING *`,
          [name, email, password, role || 'developer']
        );

        const user = userRes.rows[0];

        if (user.role === 'developer') {
          await client.query(
            `INSERT INTO developer_details (user_id) VALUES ($1)`,
            [user.id]
          );
        }

        await client.query('COMMIT');
        Object.setPrototypeOf(user, User.prototype);
        return user;
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error("User.create error:", err);
      throw err;
    }
  }

  static async findByEmail(email) {
    return await User.findOne({ email });
  }
}

module.exports = User;