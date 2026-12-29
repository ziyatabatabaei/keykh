import type {
  KeyKhalieDatabase,
  Tenant,
  TenantMembership,
  User,
} from '@/src/types/contracts';
import type { ManagerTab } from '@/src/pages/ManagerPanelView';

export type BranchDiagnosticSeverity = 'critical' | 'warning';

export type BranchDiagnosticCode =
  | 'inactive'
  | 'no_active_services'
  | 'no_active_resources'
  | 'all_days_closed'
  | 'pending_link'
  | 'rejected_link';

export interface BranchDiagnosticIssue {
  code: BranchDiagnosticCode;
  severity: BranchDiagnosticSeverity;
  title: string;
  description: string;
  targetTab: ManagerTab;
  actionLabel: string;
}

export interface BranchHealthSummary {
  tenantId: string;
  issues: BranchDiagnosticIssue[];
  criticalCount: number;
  warningCount: number;
  isHealthy: boolean;
}

export interface BranchMemberSummaryItem {
  userId: string;
  name: string;
  phone: string;
  roleLabel: string;
  isPrimaryOwner: boolean;
  membership?: TenantMembership;
}

export function computeBranchHealthDiagnostics(
  db: Pick<KeyKhalieDatabase, 'services' | 'resources' | 'tenants'>,
  tenant: Tenant,
): BranchHealthSummary {
  const issues: BranchDiagnosticIssue[] = [];

  if (!tenant.isActive) {
    issues.push({
      code: 'inactive',
      severity: 'critical',
      title: 'صفحه کسب‌وکار غیرفعال است',
      description: 'مشتریان فعلاً امکان مشاهده یا ثبت نوبت در این شعبه را ندارند.',
      targetTab: 'profile',
      actionLabel: 'بررسی مشخصات',
    });
  }

  const activeServicesCount = db.services.filter(
    (s) => s.tenantId === tenant.id && s.isActive,
  ).length;
  if (activeServicesCount === 0) {
    issues.push({
      code: 'no_active_services',
      severity: 'critical',
      title: 'هیچ خدمت فعالی ثبت نشده است',
      description: 'بدون حداقل یک خدمت فعال، تقویم نوبت‌دهی برای مشتریان باز نمی‌شود.',
      targetTab: 'services',
      actionLabel: 'افزودن خدمت',
    });
  }

  const activeResourcesCount = (db.resources ?? []).filter(
    (r) => r.tenantId === tenant.id && r.isActive,
  ).length;
  if (activeResourcesCount === 0) {
    issues.push({
      code: 'no_active_resources',
      severity: 'warning',
      title: 'منبع، متخصص یا فضای فعالی تعریف نشده',
      description: 'برای کنترل دقیق ظرفیت و تداخل ساعت‌ها حداقل یک متخصص یا فضا فعال کنید.',
      targetTab: 'spaces',
      actionLabel: 'مدیریت فضاها',
    });
  }

  const openDaysCount = tenant.workingDays.filter((d) => d.isOpen).length;
  if (openDaysCount === 0) {
    issues.push({
      code: 'all_days_closed',
      severity: 'critical',
      title: 'تمام روزهای کاری بسته هستند',
      description: 'در برنامه هفتگی هیچ روزی برای پذیرش نوبت فعال نیست.',
      targetTab: 'hours',
      actionLabel: 'تنظیم ساعات کاری',
    });
  }

  if (tenant.parentTenantId && tenant.branchLinkStatus === 'pending') {
    const parent = db.tenants.find((t) => t.id === tenant.parentTenantId);
    issues.push({
      code: 'pending_link',
      severity: 'warning',
      title: 'اتصال شعبه در انتظار تایید است',
      description: parent
        ? `درخواست اتصال به برند «${parent.name}» هنوز توسط مالک برند یا ادمین تایید نشده.`
        : 'درخواست اتصال این شعبه هنوز بررسی نشده است.',
      targetTab: 'branches',
      actionLabel: 'مدیریت شعب',
    });
  }

  if (tenant.parentTenantId && tenant.branchLinkStatus === 'rejected') {
    issues.push({
      code: 'rejected_link',
      severity: 'warning',
      title: 'درخواست اتصال شعبه رد شده است',
      description: 'این صفحه می‌تواند مستقل ادامه دهد یا دوباره با کد دعوت جدید درخواست دهد.',
      targetTab: 'branches',
      actionLabel: 'بررسی وضعیت شعبه',
    });
  }

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  return {
    tenantId: tenant.id,
    issues,
    criticalCount,
    warningCount,
    isHealthy: issues.length === 0,
  };
}

export function getTenantTeamSummary(
  db: Pick<KeyKhalieDatabase, 'users' | 'memberships'>,
  tenant: Tenant,
): BranchMemberSummaryItem[] {
  const byUserId = new Map<string, BranchMemberSummaryItem>();
  const userMap = new Map<string, User>(db.users.map((u) => [u.id, u]));

  if (tenant.ownerUserId) {
    const owner = userMap.get(tenant.ownerUserId);
    if (owner) {
      byUserId.set(owner.id, {
        userId: owner.id,
        name: owner.name,
        phone: owner.phone,
        roleLabel: 'مالک اصلی',
        isPrimaryOwner: true,
      });
    }
  }

  for (const m of db.memberships ?? []) {
    if (m.tenantId !== tenant.id) continue;
    const u = userMap.get(m.userId);
    if (!u) continue;
    const isPrimaryOwner = tenant.ownerUserId === u.id;
    const label =
      m.customRoleName?.trim() ||
      (m.role === 'owner' ? 'مالک برند' : m.role === 'manager' ? 'مدیر شعبه' : 'پرسنل');
    byUserId.set(u.id, {
      userId: u.id,
      name: u.name,
      phone: u.phone,
      roleLabel: isPrimaryOwner ? 'مالک اصلی' : label,
      isPrimaryOwner,
      membership: m,
    });
  }

  return Array.from(byUserId.values()).sort((a, b) =>
    a.isPrimaryOwner === b.isPrimaryOwner ? 0 : a.isPrimaryOwner ? -1 : 1,
  );
}
