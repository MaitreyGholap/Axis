// Who may do what. Mirrors the requireRole(...) checks on the server, which are the real guard;
// the client only uses this to hide buttons a user could not use anyway.
export const PERMISSIONS = {
  'patient:create': ['Receptionist', 'Admin'],
  'patient:edit': ['Doctor', 'Admin'],
  'bed:admit': ['Receptionist', 'Admin'],
  'bed:transfer': ['Doctor', 'Admin'],
  'bed:discharge': ['Doctor', 'Admin'],
  'appointment:book': ['Receptionist', 'Admin'],
  'alert:dismiss': ['Admin'],
};

export const roleCan = (role, action) => (PERMISSIONS[action] ?? []).includes(role);
