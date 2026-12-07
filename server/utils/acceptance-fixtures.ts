import type { ConfigurationAccessDecision, ConfigurationDirectory, ConfigurationGovernance, ConfigurationTenants } from '@nuxt-layers/configuration/contracts'

const id = (n: number) => `01900000-0000-7000-8000-${n.toString(16).padStart(12, '0')}`
export const groupA = id(1), groupB = id(2), tenantA = id(3), tenantB = id(4)
// Separate synthetic installation governance context, never a tenant A/B membership.
export const installationGroup = id(10), installationTenant = id(11)
export const actors = { admin: id(9), alice: id(5), bob: id(6), reader: id(7), outsider: id(8) }
export const isInstallationAdministrator = (identityId: string) => identityId === actors.admin
const groups = new Map([[groupA, tenantA], [groupB, tenantB], [installationGroup, installationTenant]])
const memberGroup = (actor: string) => isInstallationAdministrator(actor) ? installationGroup : actor === actors.outsider ? groupB : [actors.alice, actors.bob, actors.reader].includes(actor) ? groupA : undefined
// Resolve the same authoritative synthetic membership facts used by the directory.
export const tenantForIdentity = (identityId: string | null): string | null => {
  const group = identityId === null ? undefined : memberGroup(identityId)
  return group ? groups.get(group) ?? null : null
}
const manages = (actor: string, group: string) => group === groupA && [actors.alice, actors.bob].includes(actor) || group === groupB && actor === actors.outsider
const allowsPermission = (identityId: string, permission: string, groupId: string) => {
  if (permission === 'configuration.platform-settings:manage') return groupId === installationGroup && isInstallationAdministrator(identityId)
  return (permission === 'configuration.group-settings:manage' || permission === 'configuration.settings:view') && manages(identityId, groupId)
}
const facts = (groupId: string) => {
  const tenantId = groups.get(groupId)
  return tenantId ? { groupId, tenantId, kind: 'standard' as const, state: 'active' as const, lineage: [groupId] } : null
}
export const directory: ConfigurationDirectory = {
  describeGroup: async groupId => facts(groupId),
  describeActor: async identityId => {
    const groupId = memberGroup(identityId)
    return groupId ? { identityId, kind: 'person', personalGroupId: null, memberships: [{ groupId, tenantId: groups.get(groupId)! }] } : null
  },
}
export const tenants: ConfigurationTenants = {
  describeTenant: async tenantId => [tenantA, tenantB, installationTenant].includes(tenantId) ? { tenantId, state: 'active' } : null,
}
export const governance: ConfigurationGovernance = {
  describeGroup: async ({ groupId }) => {
    const group = facts(groupId)
    return group ? { ...group, parentId: null, rootId: groupId, approvalsRequired: { low: 0, medium: 0, high: 1, critical: 1 }, referenceRequired: false, safetyPeriods: { publishedDelayHighHours: 72, publishedDelayCriticalHours: 168, approvalExpiryDays: 7 }, recoveryHoldEndsAt: null, controlledIdentityIds: [] } : null
  },
  isOwner: async ({ identityId, groupId }) => groupId === installationGroup && isInstallationAdministrator(identityId),
  countOwners: async ({ groupId, excluding }) => groupId === installationGroup && !excluding.includes(actors.admin) ? 1 : 0,
}
export const access: ConfigurationAccessDecision = {
  allows: async ({ identityId, permission, groupId }) => allowsPermission(identityId, permission, groupId),
  countQualifying: async ({ permission, groupId, excluding }) => Object.values(actors).filter(actor => allowsPermission(actor, permission, groupId) && !excluding.includes(actor)).length,
  riskOf: async permission => permission === 'configuration.platform-settings:manage' ? 'critical' : permission === 'configuration.tenant-settings:manage' ? 'high' : permission === 'configuration.group-settings:manage' ? 'medium' : 'low',
}
