const Database = require('better-sqlite3');

class ChatDatabase {
  constructor() {
    this.db = new Database('chats.db');
    this.initDatabase();
  }

  initDatabase() {
    // Create tables if they don't exist
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT,
        role TEXT CHECK(role IN ('user', 'assistant')),
        content TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
      );
      
      CREATE INDEX IF NOT EXISTS idx_session_id ON messages(session_id);
      CREATE INDEX IF NOT EXISTS idx_timestamp ON messages(timestamp);
    `);
  }

  // Session management
  createSession(sessionId) {
    const stmt = this.db.prepare('INSERT OR IGNORE INTO sessions (id) VALUES (?)');
    return stmt.run(sessionId);
  }

  updateSessionActivity(sessionId) {
    const stmt = this.db.prepare('UPDATE sessions SET last_activity = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(sessionId);
  }

  getSession(sessionId) {
    const stmt = this.db.prepare('SELECT * FROM sessions WHERE id = ?');
    return stmt.get(sessionId);
  }

  deleteOldSessions(days = 30) {
    const stmt = this.db.prepare(`
      DELETE FROM sessions 
      WHERE last_activity < datetime('now', ?)
    `);
    return stmt.run(`-${days} days`).changes;
  }

  // Message management
  addMessage(sessionId, role, content) {
    const stmt = this.db.prepare(`
      INSERT INTO messages (session_id, role, content) 
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(sessionId, role, content);
    return result.lastInsertRowid;
  }

  getMessages(sessionId, limit = 20) {
    const stmt = this.db.prepare(`
      SELECT role, content, timestamp 
      FROM messages 
      WHERE session_id = ? 
      ORDER BY timestamp ASC 
      LIMIT ?
    `);
    return stmt.all(sessionId, limit);
  }

  getRecentSessions(limit = 100) {
    const stmt = this.db.prepare(`
      SELECT 
        s.id as session_id,
        s.created_at,
        s.last_activity,
        COUNT(m.id) as message_count
      FROM sessions s
      LEFT JOIN messages m ON s.id = m.session_id
      GROUP BY s.id
      ORDER BY s.last_activity DESC
      LIMIT ?
    `);
    return stmt.all(limit);
  }

  deleteSessionMessages(sessionId) {
    const stmt = this.db.prepare('DELETE FROM messages WHERE session_id = ?');
    return stmt.run(sessionId).changes;
  }

  deleteSession(sessionId) {
    const stmt = this.db.prepare('DELETE FROM sessions WHERE id = ?');
    return stmt.run(sessionId).changes;
  }

  // Statistics
  getStats() {
    const stats = this.db.prepare(`
      SELECT 
        COUNT(DISTINCT session_id) as total_sessions,
        COUNT(*) as total_messages,
        COUNT(CASE WHEN role = 'user' THEN 1 END) as user_messages,
        COUNT(CASE WHEN role = 'assistant' THEN 1 END) as assistant_messages,
        MIN(timestamp) as first_message,
        MAX(timestamp) as last_message
      FROM messages
    `).get();

    return stats;
  }

  // Cleanup old messages
  cleanupOldMessages(days = 30) {
    const stmt = this.db.prepare(`
      DELETE FROM messages 
      WHERE timestamp < datetime('now', ?)
    `);
    return stmt.run(`-${days} days`).changes;
  }

  // Export chat as JSON
  exportSession(sessionId) {
    const session = this.getSession(sessionId);
    if (!session) return null;

    const messages = this.getMessages(sessionId, 1000);
    return {
      session: session,
      messages: messages,
      export_date: new Date().toISOString(),
      total_messages: messages.length
    };
  }

  close() {
    this.db.close();
  }
}

// Export the class
module.exports = ChatDatabase;