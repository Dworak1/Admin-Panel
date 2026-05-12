// ─── Cluster ─────────────────────────────────────────────────────────────────

export type ClusterId = 'tmn_cluster_id' | 'satara_cluster_id';

export interface Cluster {
  id: ClusterId;
  name: string;
  default_lang: Language;
  created_at: string;
}

// ─── Language ─────────────────────────────────────────────────────────────────

export type Language = 'en' | 'mr' | 'hi';

// ─── Roles ────────────────────────────────────────────────────────────────────

export type AdminRole = 'master_admin' | 'moderator';
export type UserRole = 'contributor' | 'moderator' | 'master_admin';

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  cluster_id: ClusterId;
  phone: string;
  email?: string;
  name: string;
  role: UserRole;
  avatar?: string;
  bio?: string;
  followers_count: number;
  following_count: number;
  wallet_balance: number;
  is_shadow_banned: boolean;
  created_at: string;
}

export interface AdminUser {
  id: string;
  cluster_id: ClusterId | 'both';
  email: string;
  name: string;
  role: AdminRole;
  avatar?: string;
  created_at: string;
}

// ─── Category ─────────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  cluster_id: ClusterId;
  name_en: string;
  name_mr: string;
  name_hi: string;
  created_at: string;
}

// ─── Location ─────────────────────────────────────────────────────────────────

export interface Location {
  id: string;
  cluster_id: ClusterId;
  name: string;
  active: boolean;
  created_at: string;
}

// ─── Article Translations ────────────────────────────────────────────────────

export interface TranslationFields {
  title: string;
  subtitle: string;
  brief: string;       // max 300 chars
  body: string;
  reviewed: boolean;
}

export interface ArticleTranslations {
  en: TranslationFields;
  mr?: TranslationFields;
  hi?: TranslationFields;
}

// ─── Article Media ────────────────────────────────────────────────────────────

export type MediaType = 'image' | 'video';

export interface MediaItem {
  url: string;
  type: MediaType;
}

// ─── Article Status ──────────────────────────────────────────────────────────

export type ArticleStatus = 'pending' | 'approved' | 'rejected' | 'shadow_banned';

// ─── Article ─────────────────────────────────────────────────────────────────

export interface Article {
  id: string;
  cluster_id: ClusterId;
  author_id: string;
  author: Pick<User, 'id' | 'name' | 'avatar' | 'role'>;
  author_role: UserRole;
  category_id: string;
  category?: Category;
  location_id?: string;
  location?: Location;
  original_lang: Language;
  translations: ArticleTranslations;
  media: MediaItem[];
  tags: string[];
  status: ArticleStatus;
  whatsapp_share: boolean;
  is_breaking_news: boolean;
  breaking_news_duration?: number;     // minutes
  breaking_news_expires_at?: string;
  rejection_reason?: string;
  resubmission_count: number;
  view_count: number;
  like_count: number;
  dislike_count: number;
  created_at: string;
  approved_at?: string;
}

// ─── Comment ─────────────────────────────────────────────────────────────────

export interface Comment {
  id: string;
  cluster_id: ClusterId;
  article_id: string;
  author_id: string;
  author: Pick<User, 'id' | 'name' | 'avatar'>;
  parent_id?: string;
  body: string;
  depth: number;      // 0–3
  created_at: string;
}

// ─── Reaction ────────────────────────────────────────────────────────────────

export type ReactionType = 'like' | 'dislike';

export interface Reaction {
  id: string;
  cluster_id: ClusterId;
  article_id: string;
  user_id: string;
  type: ReactionType;
  created_at: string;
}

// ─── Ad ──────────────────────────────────────────────────────────────────────

export type AdType = 'feed_card' | 'sponsored_article';

export interface Ad {
  id: string;
  cluster_id: ClusterId;
  title: string;
  media_url: string;
  target_url: string;
  ad_type: AdType;
  position: number;
  active: boolean;
  start_date: string;
  end_date: string;
  created_at: string;
}

// ─── Report ──────────────────────────────────────────────────────────────────

export type ReportStatus = 'open' | 'reviewed' | 'dismissed';
export type ReportContentType = 'article' | 'comment';

export interface Report {
  id: string;
  cluster_id: ClusterId;
  reporter_id: string;
  reporter?: Pick<User, 'id' | 'name'>;
  content_type: ReportContentType;
  content_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
}

// ─── Notification ────────────────────────────────────────────────────────────

export type NotificationType =
  | 'approval_alert'
  | 'rejection_alert'
  | 'follower_alert'
  | 'comment_alert'
  | 'system_message';

export interface Notification {
  id: string;
  cluster_id: ClusterId;
  user_id: string;
  type: NotificationType;
  payload: Record<string, unknown>;
  read: boolean;
  created_at: string;
}

// ─── AI Editor ───────────────────────────────────────────────────────────────

export interface AIEditorInput {
  raw_text?: string;
  file?: File;
  style_prompt: string;
  cluster_id: ClusterId;
}

export interface AIEditorResult {
  title: string;
  subtitle: string;
  brief: string;
  body: string;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthToken {
  user_id: string;
  role: AdminRole;
  cluster_id: ClusterId | 'both';
  issued_at: number;
  expires_at: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: AdminUser;
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface CursorPage<T> {
  data: T[];
  next_cursor?: string;
  has_more: boolean;
  total?: number;
}

// ─── API Response ─────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface ApiError {
  message: string;
  code?: string;
  status: number;
}

// ─── Dashboard Stats ─────────────────────────────────────────────────────────

export interface DashboardStats {
  total_articles: number;
  pending_articles: number;
  total_users: number;
  total_views: number;
  active_breaking_news: number;
  articles_today: number;
}
