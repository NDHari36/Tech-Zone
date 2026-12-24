const db = require("../config/db");

class AuditLog {
  static async create(entry) {
    await db.query(
      `
        INSERT INTO audit_logs
          (request_id, actor_id, actor_name, actor_role_id, action,
           entity_type, entity_id, changed_fields)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        entry.requestId,
        entry.actorId,
        entry.actorName,
        entry.actorRoleId,
        entry.action,
        entry.entityType,
        entry.entityId,
        JSON.stringify(entry.changedFields),
      ],
    );
  }

  static async list({ page, limit, action, entityType }) {
    const conditions = [];
    const params = [];

    if (action) {
      conditions.push("action = ?");
      params.push(action);
    }
    if (entityType) {
      conditions.push("entity_type = ?");
      params.push(entityType);
    }

    const where = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";
    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM audit_logs ${where}`,
      params,
    );
    const [rows] = await db.query(
      `
        SELECT id, request_id, actor_id, actor_name, actor_role_id,
               action, entity_type, entity_id, changed_fields, created_at
        FROM audit_logs
        ${where}
        ORDER BY id DESC
        LIMIT ? OFFSET ?
      `,
      [...params, limit, (page - 1) * limit],
    );

    return {
      entries: rows,
      total: Number(countRows[0]?.total || 0),
      page,
      limit,
    };
  }
}

module.exports = AuditLog;
