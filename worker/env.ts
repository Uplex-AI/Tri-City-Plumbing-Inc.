export interface Env {
  DATABASE_URL?: string;
  SESSION_SECRET?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  RESEND_FROM_EMAIL?: string;
  NOTIFICATION_EMAIL?: string;
  APP_URL?: string;
  ADMIN_BOOTSTRAP_PASSWORD?: string;
  ADMIN_DEFAULT_PASSWORD?: string;
  ADMIN_DEFAULT_EMAIL?: string;
}
