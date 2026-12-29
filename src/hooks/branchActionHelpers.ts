import { generateSecureCode } from '@/src/lib/crypto';
import type { ToastType } from '@/src/components/ui/ToastHost';
import type {
  BranchPermissionKey,
  BranchRoleDefinition,
  BusinessStructure,
  KeyKhalieDatabase,
  ResourceKind,
  Tenant,
  TenantMembership,
  User,
} from '@/src/types/contracts';

export interface UseBranchActionsArgs {
  db: KeyKhalieDatabase;
  updateDb: (updater: (prev: KeyKhalieDatabase) => KeyKhalieDatabase) => void;
  currentUser: User | null;
  pushToast: (text: string, type?: ToastType) => void;
}

export interface CreateChildBranchPayload {
  branchLabel: string;
  name: string;
  slug: string;
  province: string;
  city: string;
  neighborhood: string;
  address?: string;
  phone?: string;
  cloneServices?: boolean;
  cloneResources?: boolean;
  cloneWorkingDays?: boolean;
  managerPhone?: string;
}

export interface UpsertBranchMemberPayload {
  userId?: string;
  phone?: string;
  roleId: string;
  permissions?: BranchPermissionKey[];
}

export interface SyncBranchOptions {
  services?: boolean;
  workingDays?: boolean;
}

export interface AdminBranchGovernancePayload {
  tenantId: string;
  action: 'attach' | 'detach' | 'set_structure' | 'set_owner';
  parentTenantId?: string;
  businessStructure?: BusinessStructure;
  branchLabel?: string;
  newOwnerUserId?: string;
}

export interface BranchActionsApi {
  handleUpdateBusinessStructure: (
    tenantId: string,
    structure: BusinessStructure,
    initialBranchLabel?: string,
  ) => { ok: boolean; error?: string };
  handleSaveBrandRoleDefinitions: (
    tenantId: string,
    roleDefinitions: BranchRoleDefinition[],
  ) => { ok: boolean; error?: string };
  handleCreateChildBranch: (
    tenantId: string,
    payload: CreateChildBranchPayload,
  ) => { ok: boolean; error?: string; createdTenant?: Tenant };
  handleGenerateBranchInviteCode: (
    tenantId: string,
  ) => { ok: boolean; code?: string; error?: string };
  handleRequestBranchLinkByInvite: (
    tenantId: string,
    inviteCode: string,
    branchLabel?: string,
  ) => { ok: boolean; error?: string };
  handleRequestBranchLinkByRootId: (
    tenantId: string,
    parentTenantId: string,
    branchLabel?: string,
  ) => { ok: boolean; error?: string };
  handleReviewBranchLink: (
    childTenantId: string,
    decision: 'approved' | 'rejected',
  ) => { ok: boolean; error?: string };
  handleUnlinkBranch: (childTenantId: string) => { ok: boolean; error?: string };
  handleSyncBranchFromRoot: (
    sourceTenantId: string,
    targetTenantIds: string[],
    options: SyncBranchOptions,
  ) => { ok: boolean; error?: string; syncedCount?: number };
  handleAdminBranchGovernance: (
    payload: AdminBranchGovernancePayload,
  ) => { ok: boolean; error?: string };
  handleUpsertBranchMember: (
    tenantId: string,
    payload: UpsertBranchMemberPayload,
  ) => { ok: boolean; error?: string; membership?: TenantMembership };
  handleRemoveBranchMember: (
    tenantId: string,
    userId: string,
  ) => { ok: boolean; error?: string };
}

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBranchInviteCodeValue(): string {
  return `KKB-${generateSecureCode(INVITE_ALPHABET, 6)}`;
}

export function normalizeBranchInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function findBrandRootByInviteCode(
  db: Pick<KeyKhalieDatabase, 'tenants'>,
  rawCode: string,
): Tenant | undefined {
  const code = normalizeBranchInviteCode(rawCode);
  if (!code || code.length < 4) return undefined;
  return db.tenants.find(
    (t) =>
      !t.parentTenantId &&
      t.isActive &&
      Boolean(t.branchInviteCode) &&
      normalizeBranchInviteCode(t.branchInviteCode ?? '') === code,
  );
}

export function resolveInviteLinkForRegistration(
  db: Pick<KeyKhalieDatabase, 'tenants'>,
  branchInviteCode?: string,
  branchLabel?: string,
): { error?: string; fields?: Partial<Tenant>; rootName?: string } {
  const trimmedCode = branchInviteCode?.trim();
  if (!trimmedCode) return {};
  const matchedRoot = findBrandRootByInviteCode(db, trimmedCode);
  if (!matchedRoot) {
    return { error: 'کد دعوت برند واردشده معتبر نیست یا برند مادر فعال نیست.' };
  }
  const cleanLabel = branchLabel?.trim().slice(0, 60);
  return {
    rootName: matchedRoot.name,
    fields: {
      businessStructure: 'multi_branch',
      parentTenantId: matchedRoot.id,
      branchLinkStatus: 'pending',
      isPrimaryBranch: false,
      ...(cleanLabel ? { branchLabel: cleanLabel } : {}),
    },
  };
}

export function inferBranchResourceKind(preset?: string): ResourceKind {
  if (preset === 'gamenet') return 'system';
  if (preset === 'cafe') return 'table';
  if (preset === 'mechanic') return 'bay';
  return 'staff';
}

export function sanitizeRoleDefinitionsInput(
  rawRoles: BranchRoleDefinition[],
  scope: 'platform' | 'brand',
): BranchRoleDefinition[] {
  const seen = new Set<string>();
  const out: BranchRoleDefinition[] = [];
  for (const r of rawRoles) {
    if (!r || typeof r !== 'object') continue;
    const rawId = String(r.id || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 48);
    const name = String(r.name || '').trim().slice(0, 48);
    if (!rawId || !name || seen.has(rawId)) continue;
    seen.add(rawId);
    const baseRole =
      rawId === 'owner'
        ? 'owner'
        : r.baseRole === 'staff'
          ? 'staff'
          : 'manager';
    const permissions =
      rawId === 'owner'
        ? (['*'] as BranchRoleDefinition['permissions'])
        : Array.from(
            new Set(
              (Array.isArray(r.permissions) ? r.permissions : []).filter(
                (p) => typeof p === 'string' && p !== '*',
              ),
            ),
          );
    out.push({
      id: rawId,
      name,
      description: r.description?.trim() ? r.description.trim().slice(0, 180) : undefined,
      baseRole,
      permissions,
      isSystem: Boolean(r.isSystem || rawId === 'owner' || rawId === 'manager' || rawId === 'staff'),
      scope: r.scope ?? scope,
    });
  }
  return out;
}

export function extractSyncErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message.trim() ? err.message : fallback;
}
