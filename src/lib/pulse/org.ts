export function resolvePulseOrgId(input: {
  profileCompanyId?: string | null;
  employeeCompanyId?: string | null;
  membershipOrgId?: string | null;
}): string | null {
  for (const value of [input.profileCompanyId, input.employeeCompanyId, input.membershipOrgId]) {
    const id = String(value ?? "").trim();
    if (id) return id;
  }
  return null;
}
