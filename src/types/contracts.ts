/**
 * KeyKhalie Shared Domain Contracts (packages/contracts mirror)
 * Designed to stay identical when migrated to Next.js + WordPress REST API (kk.keykhalie.ir).
 */

export type UserRole = 'customer' | 'manager' | 'admin';

export type ThemePresetId =
  | 'barber'
  | 'beauty'
  | 'gamenet'
  | 'mechanic'
  | 'cafe'
  | 'neutral';

export type AppView =
  | 'home'
  | 'businesses'
  | 'register-business'
  | 'tenant'
  | 'customer'
  | 'manager'
  | 'admin'
  | 'plans'
  | 'about'
  | 'contact'
  | 'articles'
  | 'article'
  | 'custom-page';

export type AppointmentStatus =
  | 'pending_payment'
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export type PaymentStatus = 'not_required' | 'pending' | 'paid' | 'failed';

export type ResourceKind = 'staff' | 'system' | 'table' | 'bay' | 'room';

export type SeatingZone = 'indoor' | 'outdoor';

export interface SeatingLayoutConfig {
  hasIndoor: boolean;
  hasOutdoor: boolean;
}

export interface DateScheduleOverride {
  isOpen: boolean;
  startTime?: string; // "HH:MM"
  endTime?: string; // "HH:MM"
  breakStart?: string; // "HH:MM"
  breakEnd?: string; // "HH:MM"
  note?: string;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  passwordHash: string; // PBKDF2-SHA256 salted hash (preview); WordPress uses phpass/bcrypt
  role: UserRole;
  tenantId?: string;
  tenantIds?: string[]; // Forward-compatible for multi-branch / multi-tenant management
  createdAt: string;
}

export interface TenantMembership {
  id: string;
  userId: string;
  tenantId: string;
  role: 'owner' | 'manager' | 'staff';
  permissions: string[];
  createdAt: string;
}

export interface BookingResource {
  id: string;
  tenantId: string;
  name: string;
  kind: ResourceKind;
  capacity: number; // Concurrent bookings supported on this resource (>= 1)
  isActive: boolean;
  serviceIds?: string[]; // Optional restriction to specific services
  zone?: SeatingZone; // Cafe/restaurant indoor or outdoor seating zone
  seats?: number; // People per table (e.g., 2, 4, 6)
  tableCode?: string; // Optional short display code (e.g., "A1", "T3")
}

export interface MediaAsset {
  id: string;
  tenantId?: string;
  ownerUserId: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  purpose: 'logo' | 'cover' | 'gallery' | 'category' | 'article';
  storageDriver: 'wp-media' | 'object-storage' | 'preview-local';
  createdAt: string;
}

export interface BusinessCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  themePreset: ThemePresetId;
  serviceLabel: string; // e.g., "خدمت", "پکیج بازی", "سرویس خودرو", "میز و فضا"
  bookingVerb: string; // e.g., "رزرو نوبت", "رزرو سیستم", "ثبت پذیرش", "رزرو میز"
  bookingNoun?: string; // e.g., "نوبت" (default) or "رزرو" (cafe/restaurant/gamenet)
  coverImage: string;
  streetImage?: string;
  isActive: boolean;
}

export interface FeatureCatalogItem {
  key: string;
  name: string;
  description: string;
  group: 'profile' | 'booking' | 'growth' | 'branding';
  globallyEnabled: boolean;
}

export interface PlanLimits {
  maxServices: number; // -1 means unlimited
  maxGalleryItems: number; // -1 means unlimited
  maxMonthlyBookings: number; // -1 means unlimited
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  audience: string; // Who this plan is designed for
  monthlyPrice: number; // Toman
  isRecommended?: boolean;
  isActive: boolean;
  features: Record<string, boolean>; // keyed by FeatureCatalogItem.key
  limits: PlanLimits;
}

export interface WorkingDay {
  dayIndex: number; // 0 = Saturday ... 6 = Friday
  dayName: string;
  isOpen: boolean;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  breakStart?: string; // Optional daily break start "HH:MM"
  breakEnd?: string; // Optional daily break end "HH:MM"
}

export interface TenantVisibleSections {
  showDescription: boolean;
  showGallery: boolean;
  showHours: boolean;
  showContact: boolean;
}

export type ProfileSectionKey =
  | 'services'
  | 'gallery'
  | 'hours'
  | 'reviews';

export interface Tenant {
  id: string;
  slug: string; // username.keykhalie.ir or /business/username
  name: string;
  tagline: string;
  categoryId: string;
  planId: string;
  ownerUserId: string;
  province?: string;
  city: string;
  neighborhood: string;
  address: string;
  lat?: number;
  lng?: number;
  phone: string;
  instagram?: string;
  description: string;
  coverImage: string;
  logoText: string;
  logoImage?: string; // Manager-uploaded or preset square logo
  themePresetOverride?: ThemePresetId; // Per-business storefront palette customization
  slotIntervalMinutes: number;
  bufferMinutes?: number; // Buffer gap between consecutive bookings on the same resource
  workingDays: WorkingDay[];
  holidayDates?: string[]; // Calendar exception dates ["YYYY-MM-DD"]
  dateOverrides?: Record<string, DateScheduleOverride>; // Per-date custom hours / closures for upcoming weeks & month
  bookingWindowDays?: number; // Days ahead customers can book (default 35)
  seatingConfig?: SeatingLayoutConfig; // Cafe/restaurant indoor & outdoor floor toggle
  visibleSections: TenantVisibleSections;
  profileSectionOrder?: ProfileSectionKey[]; // Drag-and-drop order of public profile sections
  staffMembers?: string[];
  accentOverride?: string;
  heroBgColor?: string;
  customChannels?: {
    id: string;
    platform: 'eitaa' | 'rubika' | 'whatsapp' | 'telegram' | 'instagram' | 'custom';
    label: string;
    url: string;
  }[];
  featureOverrides?: Record<string, boolean>; // Admin per-manager feature customization
  limitOverrides?: Partial<PlanLimits>; // Admin per-manager quota customization
  isActive: boolean;
  createdAt: string;
}

export interface ServiceItem {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  durationMinutes: number;
  durationNote?: string; // Optional explanation for long or flexible-duration services
  price: number;
  isActive: boolean;
}

export interface GalleryItem {
  id: string;
  tenantId: string;
  title: string;
  caption: string;
  imageUrl: string;
  isVisible: boolean;
  createdAt: string;
}

export interface Appointment {
  id: string;
  trackingCode: string;
  tenantId: string;
  serviceId: string;
  serviceName: string;
  resourceId?: string;
  resourceName?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  durationMinutes: number;
  price: number;
  staffName?: string;
  note?: string;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  tenantId: string;
  appointmentId: string;
  customerId: string;
  customerName: string;
  rating: number; // 1..5
  comment: string;
  createdAt: string;
}

export interface WaitlistEntry {
  id: string;
  tenantId: string;
  serviceId: string;
  serviceName: string;
  date: string;
  desiredTime: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  status: 'waiting' | 'notified';
  createdAt: string;
}

export interface NotificationLog {
  id: string;
  tenantId: string;
  appointmentId: string;
  recipientPhone: string;
  recipientName: string;
  channel: 'sms' | 'system';
  type: 'booking_confirmed' | 'reminder_24h' | 'status_changed';
  message: string;
  status: 'scheduled' | 'sent';
  createdAt: string;
}

export type NavActionType =
  | 'view'
  | 'scroll_directory'
  | 'category'
  | 'tenant'
  | 'scroll_how'
  | 'custom_page';

export interface NavSubMenuItem {
  id: string;
  label: string;
  description?: string;
  actionType: NavActionType;
  target: string; // view name, categoryId, tenantSlug, custom page slug, or section id
  iconName?:
    | 'scissors'
    | 'sparkles'
    | 'gamepad'
    | 'wrench'
    | 'coffee'
    | 'layers'
    | 'grid'
    | 'user'
    | 'shield'
    | 'compass';
  isVisible: boolean;
}

export interface NavMenuItem {
  id: string;
  label: string;
  actionType: NavActionType;
  target: string;
  iconName?: MobileNavIconName;
  customIconUrl?: string;
  isVisible: boolean;
  children: NavSubMenuItem[];
}

export type TicketCategory = 'technical' | 'billing' | 'feature' | 'account';
export type TicketPriority = 'normal' | 'urgent';
export type TicketStatus = 'open' | 'in_progress' | 'answered' | 'closed';

export interface SupportTicketReply {
  id: string;
  senderRole: 'manager' | 'admin';
  senderName: string;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  tenantId: string;
  tenantName: string;
  managerUserId: string;
  managerName: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  replies: SupportTicketReply[];
  createdAt: string;
  updatedAt: string;
}

export interface ManagerTestimonial {
  id: string;
  managerName: string;
  businessName: string;
  city: string;
  roleLabel: string;
  quote: string;
  rating: number;
  enabled: boolean;
}

export interface CustomPageSection {
  id: string;
  heading: string;
  body: string;
}

export interface CustomPage {
  id: string;
  slug: string; // SEO permalink: /page/:slug
  title: string;
  subtitle: string;
  metaDescription: string;
  sections: CustomPageSection[];
  isPublished: boolean;
  showInHeader?: boolean;
  updatedAt: string;
}

export interface BuiltInPageMeta {
  title: string;
  subtitle: string;
  seoTitle: string;
  metaDescription: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email?: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAt: string;
}

export interface HeaderConfig {
  brandFirst: string;
  brandSecond: string;
  brandLogoImage?: string;
  primaryCtaLabel: string;
  loginCtaLabel: string;
}

export interface HomeTextConfig {
  heroKickerPrefix: string;
  heroTitleLine1: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  heroPrimaryBtn: string;
  heroSecondaryBtn: string;
  mapSectionTitle: string;
  mapSectionSubtitle: string;
  stepsTitle: string;
  stepsSubtitle: string;
  featuresTitle: string;
  featuresSubtitle: string;
  showcaseTitle: string;
  showcaseSubtitle: string;
  guidesTitle: string;
  guidesSubtitle: string;
  faqTitle: string;
  faqSubtitle: string;
  finalCtaTitle: string;
  finalCtaSubtitle: string;
}

export interface AboutPageConfig {
  kicker: string;
  title: string;
  lead: string;
  storyHeading: string;
  storyParagraphs: string[];
  featuresHeading: string;
  featuresSubtitle: string;
  businessesHeading: string;
  businessesSubtitle: string;
  testimonialsHeading: string;
  testimonialsSubtitle: string;
}

export interface ContactPageConfig {
  kicker: string;
  title: string;
  subtitle: string;
  channelsHeading: string;
  formHeading: string;
  formSubtitle: string;
  officeAddress: string;
  workingHoursText: string;
}

export interface ArticleComment {
  id: string;
  articleId: string;
  authorName: string;
  authorId?: string;
  content: string;
  status: 'approved' | 'pending';
  createdAt: string;
}

export interface GuideArticleRecord {
  id: string;
  slug?: string; // WordPress post slug (/article/:slug)
  category: string; // Primary display category
  categories?: string[]; // Full WordPress categories list
  tags?: string[]; // WordPress taxonomy tags
  authorName?: string;
  publishedAt?: string; // ISO date string
  readTime: string;
  readMinutes?: number; // Numeric reading minutes for progress & badge
  title: string;
  excerpt: string;
  featuredImage?: string;
  paragraphs: string[];
  enabled: boolean;
}

export interface FooterServiceItemRecord {
  id: string;
  label: string;
  description: string;
  action: 'businesses' | 'register-business' | 'plans' | 'faq' | 'map' | 'street' | 'ticket' | 'about' | 'contact';
  enabled: boolean;
}

export interface FooterConfigRecord {
  aboutTitle: string;
  aboutHeading: string;
  aboutDescription: string;
  aboutNote: string;
  customerServicesTitle: string;
  customerServices: FooterServiceItemRecord[];
  managerServicesTitle: string;
  managerServices: FooterServiceItemRecord[];
  bottomTagline: string;
}

export interface SupportChannelRecord {
  id: string;
  label: string;
  value: string;
  hint: string;
  href: string;
  type: 'phone' | 'email' | 'telegram' | 'ticket';
  enabled: boolean;
}

export type MobileNavIconName =
  | 'home'
  | 'store'
  | 'map-pin'
  | 'calendar-check'
  | 'search'
  | 'phone'
  | 'life-buoy'
  | 'user'
  | 'sparkles'
  | 'compass';

export type MobileNavActionType =
  | 'view'
  | 'map'
  | 'panel_or_auth'
  | 'ticket'
  | 'custom_page'
  | 'scroll_section';

export interface MobileNavItem {
  id: string;
  label: string;
  iconName: MobileNavIconName;
  customIconUrl?: string;
  actionType: MobileNavActionType;
  target: string;
  isVisible: boolean;
}

export type RoadmapIconName =
  | 'map-pin'
  | 'scissors'
  | 'calendar-check'
  | 'check-circle'
  | 'sparkles'
  | 'bell'
  | 'compass'
  | 'star';

export interface RoadmapStepRecord {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
  iconName: RoadmapIconName;
  enabled: boolean;
}

export interface RoadmapConfig {
  eyebrow: string;
  outcomeTitle: string;
  outcomeSubtitle: string;
  outcomeBadge: string;
  outcomeCtaLabel?: string;
  outcomeCtaTarget?: string;
  steps: RoadmapStepRecord[];
}

export interface SiteConfig {
  header: HeaderConfig;
  home: HomeTextConfig;
  aboutPage: AboutPageConfig;
  contactPage: ContactPageConfig;
  footer: FooterConfigRecord;
  articles: GuideArticleRecord[];
  testimonials: ManagerTestimonial[];
  supportChannels: SupportChannelRecord[];
  mobileNav?: MobileNavItem[];
  roadmap?: RoadmapConfig;
  pageMeta: Record<
    'home' | 'businesses' | 'plans' | 'register-business' | 'about' | 'contact',
    BuiltInPageMeta
  >;
  customPages: CustomPage[];
}

export interface KeyKhalieDatabase {
  version: number;
  users: User[];
  memberships?: TenantMembership[];
  categories: BusinessCategory[];
  featureCatalog: FeatureCatalogItem[];
  plans: SubscriptionPlan[];
  tenants: Tenant[];
  resources?: BookingResource[];
  services: ServiceItem[];
  gallery: GalleryItem[];
  mediaAssets?: MediaAsset[];
  appointments: Appointment[];
  notifications: NotificationLog[];
  navMenu: NavMenuItem[];
  reviews?: ReviewItem[];
  articleComments?: ArticleComment[];
  waitlist?: WaitlistEntry[];
  tickets?: SupportTicket[];
  siteConfig?: SiteConfig;
  contactMessages?: ContactMessage[];
}
