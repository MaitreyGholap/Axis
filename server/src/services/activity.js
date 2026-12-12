// Every important action writes one line to activity_log; the dashboard feed reads it.
export function logActivity(client, type, message, source = 'user') {
  return client.query('INSERT INTO activity_log (type, message, source) VALUES ($1, $2, $3)', [type, message, source]);
}
