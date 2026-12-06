import assert from 'node:assert/strict';
import test from 'node:test';
import { hashPassword, verifyPassword } from '../src/password.js';
import { requireOrganizationRole, requireSuperAdmin } from '../src/auth.js';

test('password verification accepts only the matching password', async () => {
  const encoded = await hashPassword('contoh-password-kuat-123');
  assert.equal(await verifyPassword('contoh-password-kuat-123', encoded), true);
  assert.equal(await verifyPassword('password-salah', encoded), false);
  assert.equal(await verifyPassword('contoh-password-kuat-123', 'invalid'), false);
});

function checkAccess(organizationId, roles) {
  let status;
  let advanced = false;
  const response = {
    status(code) { status = code; return this; },
    json() { return this; },
  };
  requireOrganizationRole('admin_ormawa', 'pic_ormawa')(
    { params: { organizationId: String(organizationId) }, auth: { roles } },
    response,
    () => { advanced = true; },
  );
  return { status, advanced };
}

test('organization role grants only its own organization', () => {
  const roles = [{ role: 'admin_ormawa', organizationId: 2 }];
  assert.deepEqual(checkAccess(2, roles), { status: undefined, advanced: true });
  assert.deepEqual(checkAccess(3, roles), { status: 403, advanced: false });
  assert.deepEqual(checkAccess(2, [{ role: 'mahasiswa', organizationId: null }]), { status: 403, advanced: false });
  assert.deepEqual(checkAccess(2, [{ role: 'super_admin', organizationId: null }]), { status: undefined, advanced: true });
  assert.deepEqual(checkAccess('bad', roles), { status: 400, advanced: false });
});

test('super admin middleware rejects other roles', () => {
  const response = {
    code: null,
    status(code) { this.code = code; return this; },
    json() { return this; },
  };
  let advanced = false;
  requireSuperAdmin({ auth: { roles: [{ role: 'admin_ormawa', organizationId: 1 }] } }, response, () => { advanced = true; });
  assert.equal(response.code, 403);
  assert.equal(advanced, false);
  requireSuperAdmin({ auth: { roles: [{ role: 'super_admin', organizationId: null }] } }, response, () => { advanced = true; });
  assert.equal(advanced, true);
});
