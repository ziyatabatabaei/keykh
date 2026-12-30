import type { ReactNode } from 'react';
import {
  BarChart3,
  Building2,
  CalendarCheck,
  Clock,
  Gamepad2,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LifeBuoy,
  MessageSquare,
  Phone,
  QrCode,
  Settings,
  Tag,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import type { KeyKhalieDatabase, Tenant, User } from '@/src/types/contracts';
import type { CategoryTerms } from '@/src/lib/terminology';
import { canUserAccessManagerTab } from '@/src/lib/access';
import type { ManagerTab } from '@/src/pages/ManagerPanelView';

export interface ManagerNavItem {
  id: ManagerTab;
  label: string;
  icon: ReactNode;
  badge?: number;
  locked?: boolean;
}

export interface ManagerNavGroup {
  id: string;
  title: string;
  items: ManagerNavItem[];
}

export interface BuildManagerNavParams {
  db: KeyKhalieDatabase;
  activeTenant: Tenant;
  currentUser: User;
  terms: CategoryTerms;
  spacesTabLabel: string;
  servicesTabLabel: string;
  branchesNavLabel: string;
  mergedSpacesAndServices: boolean;
  canSeeAnalytics: boolean;
  canUseGallery: boolean;
  canUseQrPoster: boolean;
  canUseNfcStand: boolean;
  managerUnreadAlertsCount: number;
  openTicketsCount: number;
  simpleNavMode: boolean;
  rawActiveTab: ManagerTab;
}

const CORE_MANAGER_TABS = new Set<ManagerTab>([
  'overview',
  'appointments',
  'spaces',
  'services',
  'hours',
  'profile',
  'tickets',
]);

export function buildManagerNavGroups({
  db,
  activeTenant,
  currentUser,
  terms,
  spacesTabLabel,
  servicesTabLabel,
  branchesNavLabel,
  mergedSpacesAndServices,
  canSeeAnalytics,
  canUseGallery,
  canUseQrPoster,
  canUseNfcStand,
  managerUnreadAlertsCount,
  openTicketsCount,
  simpleNavMode,
  rawActiveTab,
}: BuildManagerNavParams): ManagerNavGroup[] {
  const personalBookingsBadge = (() => {
    const count = db.appointments.filter(
      (a) =>
        a.customerId === currentUser.id &&
        (a.status === 'pending' || a.status === 'confirmed'),
    ).length;
    return count > 0 ? count : undefined;
  })();

  const baseNavGroups: ManagerNavGroup[] = [
    {
      id: 'daily',
      title: 'عملیات روزانه',
      items: [
        { id: 'overview', label: 'خلاصه و سهمیه', icon: <BarChart3 className="w-4 h-4" /> },
        {
          id: 'appointments',
          label: terms.nounPlural,
          icon: <CalendarCheck className="w-4 h-4" />,
          badge: managerUnreadAlertsCount > 0 ? managerUnreadAlertsCount : undefined,
        },
        { id: 'customers', label: 'مشتریان (CRM)', icon: <Users className="w-4 h-4" /> },
      ],
    },
    {
      id: 'growth',
      title: 'رشد و فروش',
      items: [
        {
          id: 'analytics',
          label: 'گزارش سود و درآمد',
          icon: <TrendingUp className="w-4 h-4" />,
          locked: !canSeeAnalytics,
        },
        { id: 'marketing', label: 'پیامک و وفاداری', icon: <MessageSquare className="w-4 h-4" /> },
        { id: 'offers', label: 'تخفیف، پکیج و گیفت', icon: <Tag className="w-4 h-4" /> },
      ],
    },
    {
      id: 'setup',
      title: 'چیدمان و خدمات',
      items: [
        {
          id: 'spaces',
          label: spacesTabLabel,
          icon: terms.isGameNet ? (
            <Gamepad2 className="w-4 h-4" />
          ) : (
            <LayoutGrid className="w-4 h-4" />
          ),
        },
        ...(!mergedSpacesAndServices
          ? [
              {
                id: 'services' as ManagerTab,
                label: servicesTabLabel,
                icon: <Layers className="w-4 h-4" />,
              },
            ]
          : []),
        { id: 'hours', label: 'ساعات کاری و تقویم', icon: <Clock className="w-4 h-4" /> },
      ],
    },
    {
      id: 'brand',
      title: 'ویترین و برند',
      items: [
        { id: 'profile', label: 'ظاهر و پروفایل', icon: <Settings className="w-4 h-4" /> },
        {
          id: 'gallery',
          label: 'گالری و نمونه‌کار',
          icon: <ImageIcon className="w-4 h-4" />,
          locked: !canUseGallery,
        },
        { id: 'contact', label: 'راه‌های ارتباطی', icon: <Phone className="w-4 h-4" /> },
        {
          id: 'qr',
          label: 'QR، استند NFC و لینک‌ها',
          icon: <QrCode className="w-4 h-4" />,
          locked: !canUseQrPoster && !canUseNfcStand,
        },
        { id: 'branches', label: branchesNavLabel, icon: <Building2 className="w-4 h-4" /> },
      ],
    },
    {
      id: 'account',
      title: 'حساب کاربری',
      items: [
        {
          id: 'account' as ManagerTab,
          label: 'حساب و نوبت‌های من',
          icon: <UserCheck className="w-4 h-4" />,
          badge: personalBookingsBadge,
        },
      ],
    },
    {
      id: 'support',
      title: 'پشتیبانی',
      items: [
        {
          id: 'tickets',
          label: 'تیکت و پشتیبانی',
          icon: <LifeBuoy className="w-4 h-4" />,
          badge: openTicketsCount > 0 ? openTicketsCount : undefined,
        },
      ],
    },
  ];

  // Apply Super Admin's custom menu grouping, order, labels, and visibility (with safe fallback)
  const navGroups = (() => {
    const cfg = db.siteConfig?.panelMenus?.manager;
    if (!cfg || !Array.isArray(cfg.groups) || !Array.isArray(cfg.items) || cfg.groups.length === 0) {
      return baseNavGroups;
    }
    const baseItemMap = new Map<string, ManagerNavItem>();
    const defaultGroupByItem = new Map<string, string>();
    for (const g of baseNavGroups) {
      for (const item of g.items) {
        baseItemMap.set(item.id, item);
        defaultGroupByItem.set(item.id, g.id);
      }
    }
    const baseGroupMap = new Map(baseNavGroups.map((g) => [g.id, g]));
    const orderedGroups = cfg.groups.slice().sort((a, b) => a.order - b.order);
    const groupBuckets = new Map<
      string,
      { title: string; items: (ManagerNavItem & { _order: number })[] }
    >();
    for (const g of orderedGroups) {
      groupBuckets.set(g.id, {
        title: g.title || baseGroupMap.get(g.id)?.title || g.id,
        items: [],
      });
    }
    const cfgItemMap = new Map(cfg.items.map((i) => [i.id, i]));
    for (const [itemId, baseItem] of baseItemMap.entries()) {
      const ci = cfgItemMap.get(itemId);
      if (ci && ci.visible === false) continue;
      const targetGroupId =
        ci && groupBuckets.has(ci.groupId)
          ? ci.groupId
          : defaultGroupByItem.get(itemId) && groupBuckets.has(defaultGroupByItem.get(itemId)!)
            ? defaultGroupByItem.get(itemId)!
            : orderedGroups[0]?.id;
      if (!targetGroupId) continue;
      const bucket = groupBuckets.get(targetGroupId);
      if (!bucket) continue;
      const rawLabel = ci?.label?.trim() ? ci.label.trim() : baseItem.label;
      const resolvedLabel =
        itemId === 'branches' &&
        (rawLabel === 'شعب و استند NFC' || rawLabel === 'ساختار، شعب و تیم')
          ? branchesNavLabel
          : itemId === 'qr' && rawLabel === 'کد QR و پوستر'
            ? 'QR، استند NFC و لینک‌ها'
            : rawLabel;
      bucket.items.push({
        ...baseItem,
        label: resolvedLabel,
        _order: ci ? ci.order : 99,
      });
    }
    const result = orderedGroups
      .map((g) => {
        const b = groupBuckets.get(g.id);
        if (!b || b.items.length === 0) return null;
        return {
          id: g.id,
          title: b.title,
          items: b.items.sort((a, b2) => a._order - b2._order).map(({ _order: _o, ...rest }) => rest),
        };
      })
      .filter((x): x is ManagerNavGroup => Boolean(x));
    return result.length > 0 ? result : baseNavGroups;
  })();

  const rbacFilteredGroups = navGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => canUserAccessManagerTab(db, currentUser, activeTenant.id, i.id)),
    }))
    .filter((g) => g.items.length > 0);

  return simpleNavMode
    ? rbacFilteredGroups
        .map((g) => ({
          ...g,
          items: g.items.filter((i) => CORE_MANAGER_TABS.has(i.id) || i.id === rawActiveTab),
        }))
        .filter((g) => g.items.length > 0)
    : rbacFilteredGroups;
}
