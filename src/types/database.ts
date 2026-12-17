export type UserRole = "guest" | "free" | "premium" | "admin";
export type DbUserRole = "free" | "premium" | "admin";
export type UserStatus = "active" | "suspended" | "banned" | "deleted";
export type StaffRole = "super_admin" | "editor" | "support";

export type SignalType = "free" | "premium";
export type SignalDirection = "LONG" | "SHORT";
export type SignalStatus =
  | "scheduled"
  | "active"
  | "tp1_hit"
  | "tp2_hit"
  | "tp3_hit"
  | "sl_hit"
  | "cancelled"
  | "expired";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  avatar_url: string;
  role: DbUserRole;
  plan: string;
  status: UserStatus;
  expiry_date: string | null;
  is_lifetime: boolean;
  internal_notes: string;
  preferred_language: "en" | "si";
  last_login_at: string | null;
  last_ip: string;
  last_device: string;
  reminder_7d_sent_at: string | null;
  reminder_1d_sent_at: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StaffPermissions {
  dashboard: boolean;
  users: boolean;
  signals: boolean;
  announcements: boolean;
  releases: boolean;
  packages: boolean;
  payments: boolean;
  content: boolean;
  support: boolean;
  team: boolean;
  security: boolean;
  settings: boolean;
}

export interface StaffMember {
  id: string;
  user_id: string;
  staff_role: StaffRole;
  permissions: StaffPermissions;
  active: boolean;
  invited_by: string | null;
  created_at: string;
  updated_at: string;
  user?: Pick<UserProfile, "id" | "email" | "full_name" | "role">;
}

export interface SignalConfirmation {
  name: string;
  timeframe: string;
  passed: boolean;
  value: string;
}

export interface Signal {
  id: string;
  type: SignalType;
  pair: string;
  direction: SignalDirection;
  entry_price: number;
  tp1: number;
  tp2: number;
  tp3: number;
  sl: number;
  leverage: string;
  conviction_score: number;
  win_rate?: number;
  ai_generated?: boolean;
  confirmations?: SignalConfirmation[];
  grade: string;
  safe_a_plus: boolean;
  risk_level: string;
  status: SignalStatus;
  pnl_percent: number;
  chart_image_url: string;
  notes: string;
  pinned: boolean;
  archived: boolean;
  scheduled_for: string | null;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PackagePlan {
  id: string;
  slug: string;
  name: string;
  price_lkr: number;
  duration_days: number | null;
  is_lifetime: boolean;
  badge: string;
  description: string;
  features: string[];
  active: boolean;
  is_highlighted: boolean;
  sort_order: number;
  discount_price_lkr: number | null;
  offer_label: string;
  offer_ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Coupon {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  max_uses: number | null;
  current_uses: number;
  expires_at: string | null;
  applicable_package_ids: string[] | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  image_url: string;
  button_label: string;
  button_url: string;
  include_app_link: boolean;
  audience_type:
    | "all_premium"
    | "all_free"
    | "everyone"
    | "plan"
    | "selected_users"
    | "single_user";
  audience_filter: Record<string, unknown>;
  delivery_in_app: boolean;
  delivery_email: boolean;
  pinned_banner: boolean;
  status: "draft" | "scheduled" | "published" | "recalled";
  scheduled_for: string | null;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface InboxMessage {
  id: string;
  user_id: string;
  announcement_id: string | null;
  title: string;
  body: string;
  image_url: string;
  button_label: string;
  button_url: string;
  app_download_url: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface AppRelease {
  id: string;
  version: string;
  platform: string;
  download_url: string;
  changelog: string;
  release_date: string;
  is_mandatory: boolean;
  visibility: "premium_only" | "admin_only";
  auto_send_on_upgrade: boolean;
  is_active: boolean;
  download_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  user_id: string | null;
  user_email: string;
  user_name: string;
  package_id: string | null;
  package_name: string;
  amount_lkr: number;
  coupon_code: string;
  discount_lkr: number;
  method: "WhatsApp" | "Bank Transfer" | "Card" | "Crypto" | "Other";
  receipt_url: string;
  status: "pending" | "confirmed" | "refunded";
  notes: string;
  paid_at: string;
  confirmed_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentRequest {
  id: string;
  user_id: string | null;
  user_email: string;
  user_name: string;
  user_phone: string;
  package_id: string | null;
  package_name: string;
  amount_lkr: number;
  coupon_code: string;
  status: "pending" | "confirmed" | "rejected";
  notes: string;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  type: "contact" | "upgrade_request" | "support";
  status: "new" | "open" | "resolved";
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: string;
  brand_name: string;
  company_name: string;
  logo_url: string;
  favicon_url: string;
  maintenance_mode: boolean;
  maintenance_message: string;
  site_banner_enabled: boolean;
  site_banner_text: string;
  site_banner_link: string;
  whatsapp_primary: string;
  whatsapp_secondary: string;
  contact_phones: string[];
  socials: {
    telegram: string;
    twitter: string;
    instagram: string;
    youtube: string;
  };
  seo_title: string;
  seo_description: string;
  og_image_url: string;
  email_templates: {
    welcome: string;
    upgrade: string;
    expiry_reminder: string;
  };
  notification_prefs: {
    alert_missing_free_signal: boolean;
    alert_expiring_7d: boolean;
    alert_failed_logins: boolean;
    email_on_upgrade: boolean;
  };
  timezone: string;
  currency: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  ip_address: string;
  created_at: string;
}

export interface SessionRecord {
  id: string;
  user_id: string;
  device_info: string;
  ip_address: string;
  user_agent: string;
  is_failed_attempt: boolean;
  revoked: boolean;
  last_active_at: string;
  created_at: string;
}

export interface LandingContent {
  hero: {
    badge: string;
    headline: string;
    subheadline: string;
    cta_primary: string;
    cta_secondary: string;
  };
  stats: Array<{
    label: string;
    value: string;
    suffix: string;
    detail: string;
  }>;
  features: Array<{
    id: string;
    title: string;
    description: string;
    tag: string;
    span: "wide" | "normal";
  }>;
  how_it_works: Array<{
    step: string;
    title: string;
    description: string;
  }>;
  testimonials: Array<{
    name: string;
    role: string;
    quote: string;
    pnl: string;
    pair: string;
  }>;
  results_gallery: Array<{
    title: string;
    pair: string;
    pnl: string;
    image_url: string;
  }>;
  faqs: Array<{
    question: string;
    answer: string;
  }>;
  footer: {
    tagline: string;
    risk_disclaimer: string;
    copyright: string;
  };
}
