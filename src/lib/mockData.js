// Mock data for multi-tenant admin. Replace with API calls.

let mockOrgs = [
  { id: 'org-1', name: 'Acme Corp', slug: 'acme', status: 'active', userCount: 48, createdAt: '2024-01-15' },
  { id: 'org-2', name: 'TechStart Inc', slug: 'techstart', status: 'active', userCount: 12, createdAt: '2024-02-01' },
  { id: 'org-3', name: 'Global Services', slug: 'global', status: 'suspended', userCount: 120, createdAt: '2023-11-20' },
];

let mockUsersByOrg = {
  'org-1': [
    { id: 'u1', email: 'john@acme.com', name: 'John Doe', role: 'admin', status: 'active', lastLogin: '2024-02-01' },
    { id: 'u2', email: 'jane@acme.com', name: 'Jane Smith', role: 'manager', status: 'active', lastLogin: '2024-02-02' },
    { id: 'u3', email: 'bob@acme.com', name: 'Bob Wilson', role: 'employee', status: 'inactive', lastLogin: '2024-01-10' },
  ],
  'org-2': [
    { id: 'u4', email: 'alice@techstart.com', name: 'Alice Brown', role: 'admin', status: 'active', lastLogin: '2024-02-02' },
  ],
  'org-3': [],
};

let mockAuditLogs = [
  { id: 'a1', organizationId: 'org-1', userId: 'u1', action: 'user_create', target: 'jane@acme.com', timestamp: '2024-02-02T10:00:00Z', details: 'Created user Jane Smith' },
  { id: 'a2', organizationId: 'org-1', userId: 'u1', action: 'organization_update', target: 'org-1', timestamp: '2024-02-01T14:30:00Z', details: 'Updated organization settings' },
  { id: 'a3', organizationId: 'org-1', userId: 'u2', action: 'config_update', target: 'shift', timestamp: '2024-02-01T09:00:00Z', details: 'Updated shift configuration' },
  { id: 'a4', organizationId: 'org-2', userId: 'u4', action: 'user_create', target: 'new@techstart.com', timestamp: '2024-02-02T11:00:00Z', details: 'Created new user' },
];

export function getOrganizations() {
  return Promise.resolve([...mockOrgs]);
}

export function createOrganization(data) {
  const id = 'org-' + Date.now();
  const slug = (data.slug || data.name?.toLowerCase().replace(/\s+/g, '-')) || id;
  const org = { id, name: data.name || 'New Org', slug, status: 'active', userCount: 0, createdAt: new Date().toISOString().slice(0, 10) };
  mockOrgs.push(org);
  return Promise.resolve(org);
}

export function getOrganizationById(id) {
  const org = mockOrgs.find((o) => o.id === id);
  return Promise.resolve(org ? { ...org } : null);
}

export function getUsersByOrganizationId(orgId) {
  const users = mockUsersByOrg[orgId] || [];
  return Promise.resolve([...users]);
}

export function getAuditLogs(organizationId = null) {
  let list = [...mockAuditLogs];
  if (organizationId) list = list.filter((a) => a.organizationId === organizationId);
  list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return Promise.resolve(list);
}
