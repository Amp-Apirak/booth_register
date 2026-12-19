const bcrypt = require('bcryptjs');
const db = require('../config/db');

// Two permanent system accounts: never deleted, and full system reset restores their default passwords
const PROTECTED_USERNAMES = new Set(['admin', 'User']);

const defaultPasswordFor = (username) => {
  if (username === 'admin') return process.env.DEFAULT_ADMIN_PASSWORD || '';
  if (username === 'User') return process.env.DEFAULT_STAFF_PASSWORD || '';
  return '';
};

class UserRepository {
  /** Ensures the 2 protected accounts ('admin' and 'User') exist when their default passwords are set in .env */
  async initTable() {
    for (const [username, role, fullname] of [
      ['admin', 'Admin', 'System Admin'],
      ['User', 'Staff', 'Event Staff'],
    ]) {
      const pwd = defaultPasswordFor(username);
      if (!pwd || pwd.length < 8) continue;
      const hash = await bcrypt.hash(pwd, 10);
      await db.query(
        `INSERT INTO users (username, password_hash, fullname, role, active_status)
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT (username) DO NOTHING`,
        [username, hash, fullname, role]
      );
    }
  }

  async list() {
    const { rows } = await db.query(
      `SELECT user_id, username, fullname, role, email, active_status, created_at
       FROM users
       ORDER BY CASE WHEN username = 'admin' THEN 0 WHEN username = 'User' THEN 1 ELSE 2 END, user_id ASC`
    );
    return rows.map((u) => ({ ...u, is_protected: PROTECTED_USERNAMES.has(u.username) }));
  }

  async findById(userId) {
    const { rows } = await db.query('SELECT * FROM users WHERE user_id = $1', [userId]);
    return rows[0] || null;
  }

  async create({ username, password, fullname, role, email }) {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query(
      `INSERT INTO users (username, password_hash, fullname, role, email, active_status)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING user_id, username, fullname, role, email, active_status, created_at`,
      [username, hash, fullname, role, email || null]
    );
    return { ...rows[0], is_protected: PROTECTED_USERNAMES.has(rows[0].username) };
  }

  async updatePassword(userId, newPassword) {
    const hash = await bcrypt.hash(newPassword, 10);
    const { rows } = await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE user_id = $2 RETURNING user_id, username',
      [hash, userId]
    );
    return rows[0] || null;
  }

  async updateStatus(userId, activeStatus) {
    const user = await this.findById(userId);
    if (!user) return { error: 'NOT_FOUND' };
    if (PROTECTED_USERNAMES.has(user.username) && !activeStatus) {
      return { error: 'PROTECTED_ACCOUNT' };
    }
    const { rows } = await db.query(
      'UPDATE users SET active_status = $1, updated_at = NOW() WHERE user_id = $2 RETURNING user_id, username, fullname, role, email, active_status',
      [Boolean(activeStatus), userId]
    );
    return { data: { ...rows[0], is_protected: PROTECTED_USERNAMES.has(rows[0].username) } };
  }

  async remove(userId) {
    const user = await this.findById(userId);
    if (!user) return { error: 'NOT_FOUND' };
    if (PROTECTED_USERNAMES.has(user.username)) {
      return { error: 'PROTECTED_ACCOUNT' };
    }
    await db.query('DELETE FROM users WHERE user_id = $1', [userId]);
    return { deleted: true };
  }

  /** Restores default passwords for the 2 protected accounts during a full system reset */
  async resetProtectedPasswords(client) {
    const runner = client || db;
    const reset = [];
    for (const [username, role, fullname] of [
      ['admin', 'Admin', 'System Admin'],
      ['User', 'Staff', 'Event Staff'],
    ]) {
      const pwd = defaultPasswordFor(username);
      if (!pwd || pwd.length < 8) continue;
      const hash = await bcrypt.hash(pwd, 10);
      await runner.query(
        `INSERT INTO users (username, password_hash, fullname, role, active_status)
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT (username) DO UPDATE
           SET password_hash = EXCLUDED.password_hash, active_status = TRUE, updated_at = NOW()`,
        [username, hash, fullname, role]
      );
      reset.push(username);
    }
    return reset;
  }
}

module.exports = new UserRepository();
module.exports.PROTECTED_USERNAMES = PROTECTED_USERNAMES;
