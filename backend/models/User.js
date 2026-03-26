const pool = require("../database/db");

class User {
  static async findOne(query) {
    try {
      const { email, role, id } = query;

      let queryText = `
        SELECT * FROM users
        WHERE 1=1
      `;

      let params = [];
      let paramIndex = 1;

      if (email) {
        queryText += ` AND email = $${paramIndex++}`;
        params.push(email);
      }

      if (role) {
        queryText += ` AND role = $${paramIndex++}`;
        params.push(role);
      }

      if (id) {
        queryText += ` AND id = $${paramIndex++}`;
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

      const result = await pool.query(
        `INSERT INTO users (name, email, password, role, created_at) 
         VALUES ($1, $2, $3, $4, NOW()) 
         RETURNING *`,
        [name, email, password, role || 'developer']
      );

      const user = result.rows[0];
      Object.setPrototypeOf(user, User.prototype);

      return user;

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