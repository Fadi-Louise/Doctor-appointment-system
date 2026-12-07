// utils/audit.js
const AuditLog = require('../models/auditLog');

// Writes an audit row. Failures are logged but never block the request.
async function audit(req, action, { actor, target, outcome = 'success' } = {}) {
  try {
    await AuditLog.create({
      actor_role: actor?.role ?? null,
      actor_id: actor?.id ?? null,
      action,
      target_type: target?.type ?? null,
      target_id: target?.id ?? null,
      outcome,
      ip: req?.ip ?? null,
    });
  } catch (error) {
    console.error('Audit log write failed:', error.name);
  }
}

module.exports = { audit };
