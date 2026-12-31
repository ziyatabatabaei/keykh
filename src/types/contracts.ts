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
  | 'clinic'
  | 'sports'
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
  | 'custom-page'
  | 'not-found';

export type AppointmentStatus =
  | 'pending_payment'
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type PaymentStatus = 'not_required' | 'pending' | 'paid' | 'failed';

export type ResourceKind = 'staff' | 'system' | 'table' | 'bay' | 'room';

export type SeatingZone = 'indoor' | 'outdoor';

export type PricingBasis = 'per_person' | 'per_table';

export type GameDeviceType = 'ps5' | 'ps4' | 'xbox_series' | 'pc' | 'vr' | 'other';

export interface SeatingLayoutConfig {
  hasIndoor: boolean;
  hasOutdoor: boolean;
}

export interface GameNetLayoutConfig {
  enabledDevices: GameDeviceType[];
  hasPc: boolean;
  hasConsole: boolean;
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
  avatarImage?: string;
  city?: string;
  bio?: string;
  birthDate?: string;
  specialtyTitle?: string;
  favoriteTenantIds?: string[];
  passwordHash: string; // PBKDF2-SHA256 salted hash (preview); WordPress uses phpass/bcrypt
  role: UserRole;
  tenantId?: string;
  tenantIds?: string[]; // Forward-compatible for multi-branch / multi-tenant management
  isDisabled?: boolean;
  adminNote?: string;
  createdAt: string;
}

export type BusinessStructure = 'single' | 'multi_branch';

export type BranchLinkStatus = 'approved' | 'pending' | 'rejected';

export type BranchBaseRole = 'owner' | 'manager' | 'staff';

export type BranchPermissionKey =
  | '*'
  | 'tab:overview'
  | 'tab:appointments'
  | 'tab:customers'
  | 'tab:analytics'
  | 'tab:marketing'
  | 'tab:offers'
  | 'tab:spaces'
  | 'tab:services'
  | 'tab:hours'
  | 'tab:profile'
  | 'tab:gallery'
  | 'tab:contact'
  | 'tab:qr'
  | 'tab:branches'
  | 'tab:account'
  | 'tab:tickets'
  | 'action:manage_appointments'
  | 'action:edit_catalog'
  | 'action:manage_branches';

export interface BranchRoleDefinition {
  id: string;
  name: string;
  description?: string;
  baseRole: BranchBaseRole;
  permissions: BranchPermissionKey[];
  isSystem?: boolean;
  scope?: 'platform' | 'brand';
}

export interface TenantMembership {
  id: string;
  userId: string;
  tenantId: string;
  role: BranchBaseRole;
  roleId?: string;
  customRoleName?: string;
  permissions: string[];
  createdAt: string;
}

export type PaymentAvailabilityMode = 'inherit' | 'enabled' | 'disabled';

export type BookingFlowOrder = 'service_first' | 'resource_first';

export interface ResourceServiceOverride {
  price?: number; // Custom price (Toman) for this (resource, service) pair
  durationMinutes?: number; // Custom duration (minutes) for this (resource, service) pair
  depositPercent?: number; // Custom upfront deposit percentage (0..100) for this pair
  allowInPersonPayment?: PaymentAvailabilityMode;
}

export interface BookingResource {
  id: string;
  tenantId: string;
  name: string;
  specialty?: string; // Specialist skill, bay type, doctor field, or room purpose
  kind: ResourceKind;
  customKindLabel?: string; // Optional free-text type label defined by manager (e.g., "جراح زیبایی", "کورت VIP")
  capacity: number; // Concurrent bookings supported on this resource (>= 1)
  isActive: boolean;
  serviceIds?: string[]; // Optional restriction to specific services
  zone?: SeatingZone; // Cafe/restaurant indoor or outdoor seating zone
  seats?: number; // People per table / station (e.g., 2, 4, 6)
  tableCode?: string; // Optional short display code (e.g., "A1", "T3", "PC-01")
  price?: number; // Optional dedicated reservation price (Toman)
  pricingBasis?: PricingBasis; // "per_table" (whole table/station) or "per_person" (× seats)
  discountPercent?: number; // Optional discount percentage (0..90)
  durationMinutes?: number; // Optional default reservation duration (minutes)
  description?: string; // Optional note/description shown to customers
  amenities?: string[]; // Optional tags (e.g. "پریز برق", "کنار پنجره", "مانیتور ۲۴۰ هرتز")
  minOrderAmount?: number; // Optional minimum order amount for cafe tables (Toman)
  deviceType?: GameDeviceType; // Optional device type for gamenet stations
  bookingMode?: 'online_and_walkin' | 'online_only';
  depositPercent?: number; // Optional upfront deposit percentage (0..100)
  freeCancelHours?: number; // Hours before start time allowing free cancellation
  noShowPenaltyPercent?: number; // Penalty % applied on late cancel or no-show (0..100)
  allowInPersonPayment?: PaymentAvailabilityMode; // 'inherit' | 'enabled' | 'disabled' (never allowed for deposit)
  serviceOverrides?: Record<string, ResourceServiceOverride>; // Per-service price/duration/deposit/in-person overrides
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
  shortName?: string; // Optional concise 1-word label for compact mobile category icon tiles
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
  group: 'profile' | 'booking' | 'operations' | 'growth' | 'loyalty' | 'branches' | 'branding';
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
  badgeText?: string;
  customHighlightBullets?: string[];
  displayOrder?: number;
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
  gameNetConfig?: GameNetLayoutConfig; // GameNet console/PC setup toggle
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
  businessStructure?: BusinessStructure; // 'single' (default) vs 'multi_branch'
  parentTenantId?: string; // Root/parent brand tenant ID for child branches
  branchLabel?: string; // Branch display label (e.g. "شعبه سعادت‌آباد")
  branchLinkStatus?: BranchLinkStatus; // Approval state when requesting link to an existing brand
  isPrimaryBranch?: boolean; // True for root/flagship branch
  branchInviteCode?: string; // Invite code issued by brand owner for adding new branch managers
  isVerifiedByAdmin?: boolean; // Platform trust verification badge
  allowInPersonPayment?: boolean; // Business-wide toggle for paying at venue (disabled automatically for deposit items)
  bookingFlowOrder?: BookingFlowOrder; // Default wizard order: service_first | resource_first
  roleDefinitions?: BranchRoleDefinition[]; // Brand-level customizable role templates & permissions
  customDomain?: string; // Optional dedicated hostname (e.g. nobat.brand.ir)
  customDomainStatus?: 'unconfigured' | 'pending_dns' | 'active';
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
  depositPercent?: number; // Optional upfront deposit percentage (0..100)
  freeCancelHours?: number; // Hours before start time allowing free cancellation
  noShowPenaltyPercent?: number; // Penalty % applied on late cancel or no-show (0..100)
  preparationNote?: string; // Optional pre-visit instruction shown to customers before booking & in receipt
  isGoldenHour?: boolean; // Enables off-peak / last-minute golden hour discount window
  goldenHourDiscountPercent?: number; // Discount % applied during golden hour window (1..90)
  goldenHourStartTime?: string; // HH:MM start of golden hour window
  goldenHourEndTime?: string; // HH:MM end of golden hour window
  intakeFields?: ServiceIntakeField[]; // Pre-booking questionnaire fields synced to ServicePassport
  allowInPersonPayment?: PaymentAvailabilityMode; // 'inherit' | 'enabled' | 'disabled' (never allowed for deposit)
  isActive: boolean;
}

export interface ServiceIntakeField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  required?: boolean;
  options?: string[];
  passportKey?: string;
}

export type GalleryItemType = 'portfolio' | 'gallery';

export interface GalleryAlbum {
  id: string;
  tenantId: string;
  title: string;
  description?: string;
  coverImage?: string;
  sortOrder?: number;
  isVisible: boolean;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  tenantId: string;
  albumId?: string; // Optional link to GalleryAlbum for multi-album galleries
  title: string;
  caption: string;
  imageUrl: string; // Primary cover photo (backward compatible)
  images?: string[]; // Optional additional photos for multi-photo portfolio items (includes cover first)
  galleryType?: GalleryItemType; // 'portfolio' (نمونه‌کارها) | 'gallery' (گالری محیط و فضا)
  serviceName?: string; // Optional associated service/work label for portfolio items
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
  partySize?: number;
  pricingBasis?: PricingBasis;
  depositPercent?: number;
  depositAmount?: number;
  remainingAmount?: number;
  freeCancelHours?: number;
  noShowPenaltyPercent?: number;
  discountCode?: string;
  discountAmount?: number;
  giftCardCode?: string;
  giftCardAmount?: number;
  status: AppointmentStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: 'online' | 'in_person' | 'free';
  isManualByManager?: boolean;
  checkedInAt?: string;
  serviceStartedAt?: string;
  zeroWaitThresholdMinutes?: number;
  waitDelayMinutes?: number;
  compensationAmount?: number;
  intakeAnswers?: Record<string, string>;
  createdAt: string;
}

export interface TenantFinanceConfig {
  fixedMonthlyCost: number; // Rent, utilities, fixed overhead (Toman)
  variableCostPercent: number; // Consumables/supplies % of gross revenue (0..90)
  staffCommissionPercent: number; // Staff payout % of net service revenue (0..90)
}

export type SmsAutomationTrigger =
  | 'reminder_24h'
  | 'post_visit_review'
  | 'winback_30d'
  | 'birthday'
  | 'vip_offer';

export interface SmsAutomationRule {
  id: string;
  trigger: SmsAutomationTrigger;
  title: string;
  description: string;
  enabled: boolean;
  delayDays?: number;
  discountPercent?: number;
  template: string;
}

export interface LoyaltyConfig {
  enabled: boolean;
  pointsPer10kToman: number;
  rewardThresholdPoints: number;
  rewardDiscountPercent: number;
  rewardTitle: string;
  cashbackPercent?: number; // Optional % of completed appointment price credited back to customer wallet (0..50)
  shareWalletAcrossBranches?: boolean; // Share wallet balance across approved multi-branch family when enabled
}

export interface DiscountCode {
  id: string;
  tenantId: string;
  code: string; // Uppercase alphanumeric
  type: 'percent' | 'fixed';
  value: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  maxUses?: number;
  usedCount: number;
  expiresAt?: string; // YYYY-MM-DD
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface ServicePackage {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  serviceId?: string;
  sessionsCount: number;
  price: number;
  originalPrice: number;
  validityDays: number;
  isActive: boolean;
}

export interface GiftCard {
  id: string;
  tenantId: string;
  code: string;
  initialBalance: number;
  remainingBalance: number;
  recipientName?: string;
  buyerName?: string;
  expiresAt?: string; // YYYY-MM-DD
  status: 'active' | 'used' | 'expired';
  createdAt: string;
}

export interface NfcStandConfig {
  standTitle: string;
  tagline: string;
  ctaLabel: string;
  cardTheme: 'accent' | 'dark' | 'light' | 'custom';
  cardStyle?: 'classic' | 'minimal' | 'framed';
  customBgHex?: string;
  customAccentHex?: string;
  badgeText?: string;
  showLogo?: boolean;
  cornerStyle?: 'rounded' | 'sharp';
  patternStyle?: 'none' | 'dots' | 'grid' | 'waves';
  includeQrFallback: boolean;
  targetPath?: string; // "" for home, "/book" or custom subpath
}

export interface TenantGrowthConfig {
  tenantId: string;
  finance: TenantFinanceConfig;
  smsRules: SmsAutomationRule[];
  loyalty: LoyaltyConfig;
  nfcStand: NfcStandConfig;
  branchGroupId?: string;
  branchLabel?: string;
  smsCredits?: number; // Remaining SMS credit balance for automated & marketing SMS
  smsCreditsTotalPurchased?: number; // Cumulative SMS credits purchased (preview/production)
  updatedAt: string;
}

export interface CustomerWallet {
  id: string;
  customerId: string;
  scopeTenantId: string; // Tenant root ID when brand-shared across approved branches, otherwise tenantId
  balance: number; // Current usable credit in Toman
  totalEarned: number;
  totalSpent: number;
  updatedAt: string;
}

export type WalletTransactionType =
  | 'cashback'
  | 'refund'
  | 'redeem'
  | 'manual_credit'
  | 'manual_debit';

export interface WalletTransaction {
  id: string;
  walletId: string;
  customerId: string;
  tenantId: string;
  type: WalletTransactionType;
  amount: number; // Signed delta (+ credit, - debit)
  description: string;
  appointmentId?: string;
  createdAt: string;
}

export interface SmsCreditPack {
  id: string;
  title: string;
  credits: number;
  priceToman: number;
  badge?: string;
}

export interface ServicePassportEntry {
  id: string;
  scopeTenantId: string; // Tenant root ID for approved multi-branch brands, else tenantId
  customerPhone: string;
  customerId?: string;
  vertical: string;
  fields: Record<string, string>;
  notes: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface CustomerOnWaySignal {
  id: string;
  tenantId: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  desiredTime: string;
  etaMinutes: number;
  createdAt: string;
}

export type CustomerTag = 'vip' | 'regular' | 'new' | 'risk' | 'sensitive';

export interface CustomerLedgerEntry {
  id: string;
  type: 'debit' | 'credit'; // 'debit' increases debt (- balance), 'credit' settles or adds credit (+ balance)
  amount: number;
  note: string;
  createdAt: string;
  createdBy?: string;
}

export interface CustomerCrmRecord {
  tenantId: string;
  phone: string; // Normalized Iranian mobile / lookup key within tenant
  name?: string; // Optional preferred label override set by manager
  tags?: CustomerTag[];
  notes?: string; // Private internal notes (preferences, allergies, car model, etc.)
  birthDate?: string; // Optional birthday / occasion text note
  ledgerEntries?: CustomerLedgerEntry[];
  ledgerBalance?: number; // Computed net balance: < 0 بدهکار, > 0 بستانکار, 0 تسویه
  updatedAt: string;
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
  status: 'waiting' | 'notified' | 'expired' | 'booked';
  notifiedAt?: string;
  offerExpiresAt?: string;
  createdAt: string;
}

export type WalkInQueueStatus = 'waiting' | 'called' | 'done' | 'cancelled';

export interface WalkInQueueEntry {
  id: string;
  tenantId: string;
  number: number;
  customerName: string;
  customerPhone?: string;
  serviceName?: string;
  status: WalkInQueueStatus;
  createdAt: string;
}

export type NotificationCategory =
  | 'booking'
  | 'review'
  | 'ticket'
  | 'wallet'
  | 'waitlist'
  | 'branch'
  | 'domain'
  | 'team'
  | 'loyalty'
  | 'system';

export type NotificationLogType =
  | 'booking_confirmed'
  | 'reminder_24h'
  | 'status_changed'
  | 'new_booking'
  | 'manager_message'
  | 'customer_message'
  | 'review_added'
  | 'ticket_created'
  | 'ticket_replied'
  | 'wallet_updated'
  | 'waitlist_opened'
  | 'branch_event'
  | 'domain_event'
  | 'team_event'
  | 'tenant_registered'
  | 'loyalty_event'
  | 'system_alert';

export interface NotificationLog {
  id: string;
  tenantId: string;
  appointmentId?: string;
  recipientPhone: string;
  recipientName: string;
  recipientRole?: 'manager' | 'customer' | 'admin';
  recipientUserId?: string;
  channel: 'sms' | 'system';
  category?: NotificationCategory;
  type: NotificationLogType;
  targetView?: string;
  targetId?: string;
  message: string;
  status: 'scheduled' | 'sent';
  isRead?: boolean;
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
    | 'stethoscope'
    | 'dumbbell'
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

export type HeaderCtaAction =
  | 'view'
  | 'scroll_directory'
  | 'scroll_section'
  | 'custom_page'
  | 'external_url';

export interface HeaderConfig {
  brandFirst: string;
  brandSecond: string;
  brandTagline?: string;
  brandLogoImage?: string;
  primaryCtaLabel: string;
  primaryCtaAction?: HeaderCtaAction;
  primaryCtaTarget?: string;
  secondaryCtaLabel?: string;
  secondaryCtaAction?: HeaderCtaAction;
  secondaryCtaTarget?: string;
  showSecondaryCta?: boolean;
  loginCtaLabel: string;
  panelCtaLabel?: string;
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
  | 'compass'
  | 'heart'
  | 'settings'
  | 'layout-grid'
  | 'users'
  | 'ticket'
  | 'clock';

export type MobileNavActionType =
  | 'view'
  | 'map'
  | 'search'
  | 'panel_or_auth'
  | 'ticket'
  | 'custom_page'
  | 'scroll_section'
  | 'customer_tab'
  | 'manager_page'
  | 'admin_tab'
  | 'quick_today';

export type MobileNavRoleKey = 'guest' | 'customer' | 'manager' | 'admin';

export interface MobileNavItem {
  id: string;
  label: string;
  iconName: MobileNavIconName;
  customIconUrl?: string;
  actionType: MobileNavActionType;
  target: string;
  isVisible: boolean;
}

export type MobileNavByRole = Record<MobileNavRoleKey, MobileNavItem[]>;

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
  imageUrl?: string;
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

export type FeatureTabSceneId =
  | 'profile'
  | 'calendar'
  | 'smart_slot'
  | 'analytics'
  | 'reminder'
  | 'map_search'
  | 'modular';

export interface PlatformFeatureTabRecord {
  id: string;
  orderLabel: string;
  title: string;
  shortSubtitle: string;
  description: string;
  highlights: string[];
  sceneId: FeatureTabSceneId;
  imageUrl?: string;
  enabled: boolean;
}

export interface BookingBoardStory {
  id: string;
  tag: string;
  businessName: string;
  serviceName: string;
  duration: string;
  priceLabel: string;
  dayLabel: string;
  freeSlotTime: string;
  busySlots: string[];
  trackingCode: string;
  imageUrl: string;
  imageAlt: string;
  accentColor: string;
  enabled: boolean;
}

export interface BookingBoardConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  lockBadgeLabel: string;
  confirmedBadgeLabel: string;
  highlights: string[];
  stories: BookingBoardStory[];
}

export type HeroScenarioIconName = 'scissors' | 'sparkles' | 'gamepad' | 'wrench' | 'coffee';

export interface HeroBookingScenarioRecord {
  id: string;
  businessName: string;
  categoryLabel: string;
  serviceName: string;
  duration: string;
  priceLabel: string;
  dayLabel: string;
  image: string;
  imageAlt: string;
  slots: { time: string; busy?: boolean }[];
  selectedSlotIndex: number;
  icon: HeroScenarioIconName;
  enabled?: boolean;
}

export interface SiteMediaSlotsConfig {
  heroMobileBackdrop?: string;
  plansBanner?: string;
  contactStudio?: string;
  registerVisual?: string;
}

export type HomeSectionId =
  | 'hero'
  | 'map_directory'
  | 'animated_board'
  | 'street_showcase'
  | 'how_it_works'
  | 'features_showcase'
  | 'showcase_tenants'
  | 'faq'
  | 'guides'
  | 'final_cta';

export interface HomeSectionConfig {
  id: HomeSectionId;
  label: string;
  description: string;
  enabled: boolean;
}

export interface SiteThemePaletteConfig {
  presetId: string;
  lightPrimary: string;
  lightBackground: string;
  lightSurface: string;
  lightText: string;
  darkPrimary: string;
  darkBackground: string;
  darkSurface: string;
  darkText: string;
}

export interface PanelMenuItemConfig {
  id: string;
  label: string;
  groupId: string;
  visible: boolean;
  order: number;
}

export interface PanelMenuGroupConfig {
  id: string;
  title: string;
  order: number;
}

export interface PanelMenuLayoutConfig {
  groups: PanelMenuGroupConfig[];
  items: PanelMenuItemConfig[];
}

export interface PanelMenusConfig {
  manager: PanelMenuLayoutConfig;
  customer: PanelMenuLayoutConfig;
}

export interface SiteConfig {
  header: HeaderConfig;
  home: HomeTextConfig;
  homeLayout?: HomeSectionConfig[];
  themePalette?: SiteThemePaletteConfig;
  aboutPage: AboutPageConfig;
  contactPage: ContactPageConfig;
  footer: FooterConfigRecord;
  articles: GuideArticleRecord[];
  testimonials: ManagerTestimonial[];
  supportChannels: SupportChannelRecord[];
  mobileNav?: MobileNavItem[];
  mobileNavByRole?: MobileNavByRole;
  panelMenus?: PanelMenusConfig;
  roadmap?: RoadmapConfig;
  featureTabs?: PlatformFeatureTabRecord[];
  bookingBoard?: BookingBoardConfig;
  heroScenarios?: HeroBookingScenarioRecord[];
  mediaSlots?: SiteMediaSlotsConfig;
  roleDefinitions?: BranchRoleDefinition[]; // Platform-wide role templates customizable by Super Admin
  pageMeta: Record<
    'home' | 'businesses' | 'plans' | 'register-business' | 'about' | 'contact',
    BuiltInPageMeta
  >;
  customPages: CustomPage[];
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  actorName: string;
  action: string;
  targetType: 'tenant' | 'user' | 'membership' | 'branch';
  targetId: string;
  summary: string;
  createdAt: string;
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
  galleryAlbums?: GalleryAlbum[];
  mediaAssets?: MediaAsset[];
  appointments: Appointment[];
  notifications: NotificationLog[];
  navMenu: NavMenuItem[];
  reviews?: ReviewItem[];
  articleComments?: ArticleComment[];
  waitlist?: WaitlistEntry[];
  tickets?: SupportTicket[];
  customerCrm?: CustomerCrmRecord[];
  discountCodes?: DiscountCode[];
  servicePackages?: ServicePackage[];
  giftCards?: GiftCard[];
  tenantGrowth?: TenantGrowthConfig[];
  siteConfig?: SiteConfig;
  contactMessages?: ContactMessage[];
  auditLogs?: AuditLogEntry[];
  customerWallets?: CustomerWallet[];
  walletTransactions?: WalletTransaction[];
  servicePassports?: ServicePassportEntry[];
  onWaySignals?: CustomerOnWaySignal[];
  walkInQueue?: WalkInQueueEntry[];
}
