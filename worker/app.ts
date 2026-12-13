import { Hono, type Context } from 'hono';
import { Repository } from '../server/db/repository';
import {
  clearSessionCookie,
  extractToken,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  hasStaffPermission,
  sessionCookie,
  verifyPassword,
} from '../server/auth';
import {
  fetchGa4AnalyticsOverview,
  getArtisanNotificationEmail,
  isGa4DataApiConfigured,
  isResendConfigured,
  sendContactMessageEmails,
  sendEnquiryEmails,
} from '../server/integrations';
import { buildRobotsTxt, buildSitemapXml, REDIRECT_MANIFEST } from '../server/seo';
import { saveValidatedPhotoToDisk, type StoredPhotoPayload } from '../server/storage/photoStorage';
import type { Env } from './env';
import type {
  AdminUser,
  BlogPost,
  ContentPage,
  Enquiry,
  EnquiryNote,
  FaqItem,
  PromotionItem,
  ServiceItem,
  SiteSettings,
  StaffPermission,
} from '../src/shared/types';
import {
  ALL_STAFF_PERMISSIONS,
  cleanText,
  isValidEnquiryStatus,
  normalizeSlug,
  sanitizeHref,
  sanitizePermissions,
  validateContactEmailInput,
  validateEnquiryInput,
} from '../src/shared/validators';

type AppEnv = { Bindings: Env; Variables: { user: AdminUser; repo: Repository } };

let repoPromise: Promise<Repository> | null = null;

export function resetRepositoryCache(): void {
  repoPromise = null;
}

async function repository(env: Env): Promise<Repository> {
  applyEnv(env);
  if (!repoPromise) {
    const repo = new Repository(env as Record<string, string | undefined>);
    repoPromise = repo.init().then(() => repo);
  }
  return repoPromise;
}

function applyEnv(env: Env): void {
  const target = globalThis as { process?: { env: Record<string, string | undefined> } };
  if (!target.process) target.process = { env: {} };
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === 'string') target.process.env[key] = value;
  }
}

export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.use('*', async (c, next) => {
    c.set('repo', await repository(c.env));
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    if (c.req.path.startsWith('/api/')) c.header('Cache-Control', 'no-store');
  });

  app.use('*', async (c, next) => {
    const target = REDIRECT_MANIFEST[c.req.path];
    if (target) return c.redirect(target, 301);
    await next();
  });

  app.get('/api/health', async (c) => {
    const settings = await c.get('repo').getSettings();
    return c.json({ ok: true, ...(await integrationStatus(c.get('repo'), settings)) });
  });

  app.get('/api/public/bootstrap', async (c) => {
    const data = await c.get('repo').getPublicBootstrap();
    return c.json({
      ...data,
      settings: {
        ...data.settings,
        paviorEnabled: false,
        paviorTeamId: '',
        googleRating: '',
        googleReviewCount: 0,
        googleReviewsUrl: '',
      },
    });
  });

  app.post('/api/enquiries', async (c) => {
    const repo = c.get('repo');
    const { raw, files } = await readBody(c);
    const validation = validateEnquiryInput(raw, { minDateYmd: new Date(Date.now() - 86400000).toISOString().slice(0, 10) });
    if (!validation.valid || !validation.data) {
      return c.json({ error: 'Please check the highlighted fields.', fieldErrors: validation.errors }, 400);
    }
    const photos: StoredPhotoPayload[] = [];
    try {
      for (const file of files) {
        photos.push(saveValidatedPhotoToDisk({ buffer: new Uint8Array(await file.arrayBuffer()), originalName: file.name, mimeType: file.type }));
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid photo upload.';
      return c.json({ error: message, fieldErrors: { photos: message } }, 400);
    }
    const now = new Date().toISOString();
    const enquiry: Enquiry = {
      id: `enq-${crypto.randomUUID()}`,
      ...validation.data,
      photos: photos.map((photo) => ({ id: photo.id, originalName: photo.originalName, mimeType: photo.mimeType, sizeBytes: photo.sizeBytes, createdAt: photo.createdAt })),
      status: 'New',
      internalNotes: [],
      customerEmailStatus: 'logged_preview',
      artisanEmailStatus: 'logged_preview',
      createdAt: now,
      updatedAt: now,
    };
    await repo.createEnquiry(enquiry, photos);
    const settings = await repo.getSettings();
    const emailResult = await sendEnquiryEmails(enquiry, settings, originOf(c));
    const updated = await repo.updateEnquiryDeliveryStatus(enquiry.id, emailResult.customerStatus, emailResult.artisanStatus, emailResult.error);
    return c.json({
      enquiryId: enquiry.id,
      enquiry: updated ?? enquiry,
      emailDelivery: emailResult,
      acknowledgement: `We have your ${enquiry.serviceRequested} request. If water is running, call ${settings.phoneDisplay}. Otherwise we will phone you to confirm a visit.`,
    }, 201);
  });

  app.post('/api/contact', async (c) => {
    const repo = c.get('repo');
    const validation = validateContactEmailInput(await readJson(c));
    if (!validation.valid || !validation.data) return c.json({ error: 'Please check the highlighted fields.', fieldErrors: validation.errors }, 400);
    const { name, email, phone, subject, message } = validation.data;
    const parts = name.split(/\s+/).filter(Boolean);
    const now = new Date().toISOString();
    const enquiry: Enquiry = {
      id: `msg-${crypto.randomUUID()}`,
      firstName: parts[0] || name,
      lastName: parts.slice(1).join(' ') || '-',
      email,
      phone: phone || 'Not provided',
      address: 'Email contact form',
      serviceRequested: `Contact Email — ${subject}`,
      message,
      photos: [],
      status: 'New',
      internalNotes: [],
      customerEmailStatus: 'logged_preview',
      artisanEmailStatus: 'logged_preview',
      createdAt: now,
      updatedAt: now,
    };
    await repo.createEnquiry(enquiry, []);
    const settings = await repo.getSettings();
    const emailResult = await sendContactMessageEmails(validation.data, settings);
    await repo.updateEnquiryDeliveryStatus(enquiry.id, emailResult.customerStatus, emailResult.artisanStatus, emailResult.error);
    return c.json({ contactId: enquiry.id, emailDelivery: emailResult, acknowledgement: `Thank you. We received your message. For an emergency, call ${settings.phoneDisplay}.` }, 201);
  });

  app.get('/api/auth/status', async (c) => {
    const user = await currentUser(c);
    return c.json({ needsBootstrap: false, hasEnvPasscode: false, user });
  });

  app.post('/api/auth/login', async (c) => {
    const repo = c.get('repo');
    const body = await readJson(c);
    const email = cleanText(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const found = await repo.findUserByEmail(email);
    if (!found || !found.isActive || !(await verifyPassword(password, found.passwordHash))) {
      return c.json({ error: 'Invalid email or password.' }, 401);
    }
    const { rawToken, expiresAt } = generateSessionToken();
    const tokenHash = await hashSessionToken(rawToken);
    await repo.createSession(found.id, tokenHash, expiresAt);
    c.header('Set-Cookie', sessionCookie(rawToken, new URL(c.req.url).protocol === 'https:'));
    const { passwordHash: _password, ...user } = found;
    return c.json({ user, token: rawToken });
  });

  app.post('/api/auth/logout', async (c) => {
    const token = extractToken(c.req.header('authorization'), c.req.header('cookie'));
    if (token) await c.get('repo').deleteSession(await hashSessionToken(token));
    c.header('Set-Cookie', clearSessionCookie(new URL(c.req.url).protocol === 'https:'));
    return c.json({ ok: true });
  });

  app.use('/api/admin/*', async (c, next) => {
    const user = await currentUser(c);
    if (!user) return c.json({ error: 'Authentication required.' }, 401);
    c.set('user', user);
    await next();
  });

  app.get('/api/admin/overview', async (c) => {
    const repo = c.get('repo');
    const [settings, enquiries, services, blogPosts, faqs, promotions] = await Promise.all([
      repo.getSettings(), repo.getEnquiries(), repo.getServices(true), repo.getBlogPosts(true), repo.getFaqs(true), repo.getPromotions(),
    ]);
    return c.json({
      user: c.get('user'),
      integrations: await integrationStatus(repo, settings),
      counts: {
        enquiriesTotal: enquiries.length,
        enquiriesByStatus: countStatuses(enquiries),
        servicesPublished: services.filter((item) => item.isPublished).length,
        servicesTotal: services.length,
        blogPostsPublished: blogPosts.filter((item) => item.isPublished).length,
        faqsPublished: faqs.filter((item) => item.isPublished).length,
        activePromotions: promotions.filter((item) => item.isActive).length,
      },
      recentEnquiries: enquiries.slice(0, 5),
      analytics: await fetchGa4AnalyticsOverview(30),
    });
  });

  app.get('/api/admin/content', async (c) => guard(c, 'content', async () => {
    const repo = c.get('repo');
    return c.json({ settings: await repo.getSettings(), pages: await repo.getContentPages(true) });
  }));
  app.put('/api/admin/settings', async (c) => guard(c, 'content', async () => saveSettings(c)));
  app.put('/api/admin/pages/:id', async (c) => guard(c, 'content', async () => savePage(c)));

  app.get('/api/admin/services', async (c) => guard(c, 'services', async () => c.json({ services: await c.get('repo').getServices(true) })));
  app.post('/api/admin/services', async (c) => guard(c, 'services', async () => createService(c)));
  app.put('/api/admin/services/reorder', async (c) => guard(c, 'services', async () => reorder(c, 'services')));
  app.put('/api/admin/services/:id', async (c) => guard(c, 'services', async () => updateService(c)));
  app.delete('/api/admin/services/:id', async (c) => guard(c, 'services', async () => remove(c, 'service')));

  app.get('/api/admin/blog', async (c) => guard(c, 'blog', async () => c.json({ posts: await c.get('repo').getBlogPosts(true) })));
  app.post('/api/admin/blog', async (c) => guard(c, 'blog', async () => createPost(c)));
  app.put('/api/admin/blog/:id', async (c) => guard(c, 'blog', async () => updatePost(c)));
  app.delete('/api/admin/blog/:id', async (c) => guard(c, 'blog', async () => remove(c, 'post')));

  app.get('/api/admin/faqs', async (c) => guard(c, 'faqs', async () => c.json({ faqs: await c.get('repo').getFaqs(true) })));
  app.post('/api/admin/faqs', async (c) => guard(c, 'faqs', async () => createFaq(c)));
  app.put('/api/admin/faqs/reorder', async (c) => guard(c, 'faqs', async () => reorder(c, 'faqs')));
  app.put('/api/admin/faqs/:id', async (c) => guard(c, 'faqs', async () => updateFaq(c)));
  app.delete('/api/admin/faqs/:id', async (c) => guard(c, 'faqs', async () => remove(c, 'faq')));

  app.get('/api/admin/promotions', async (c) => guard(c, 'promotions', async () => c.json({ promotions: await c.get('repo').getPromotions() })));
  app.post('/api/admin/promotions', async (c) => guard(c, 'promotions', async () => createPromo(c)));
  app.put('/api/admin/promotions/:id', async (c) => guard(c, 'promotions', async () => updatePromo(c)));
  app.delete('/api/admin/promotions/:id', async (c) => guard(c, 'promotions', async () => remove(c, 'promo')));

  app.get('/api/admin/inquiries', async (c) => guard(c, 'inquiries', async () => c.json({ enquiries: await c.get('repo').getEnquiries() })));
  app.get('/api/admin/inquiries/:id/photos/:photoId', async (c) => guard(c, 'inquiries', async () => {
    const photo = await c.get('repo').getEnquiryPhotoData(param(c, 'id'), param(c, 'photoId'));
    if (!photo) return c.json({ error: 'Photograph not found.' }, 404);
    const body = new Uint8Array(photo.buffer.byteLength);
    body.set(photo.buffer);
    return new Response(body, { headers: { 'Content-Type': photo.mimeType, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  }));
  app.patch('/api/admin/inquiries/:id', async (c) => guard(c, 'inquiries', async () => updateEnquiry(c)));
  app.post('/api/admin/inquiries/:id/retry-email', async (c) => guard(c, 'inquiries', async () => retryEmail(c)));

  app.get('/api/admin/analytics', async (c) => guard(c, 'analytics', async () => c.json(await fetchGa4AnalyticsOverview(30))));
  app.get('/api/admin/users', async (c) => {
    if (c.get('user').role !== 'admin') return c.json({ error: 'You do not have permission to do that.' }, 403);
    return c.json({ users: await c.get('repo').listUsers() });
  });
  app.post('/api/admin/users', async (c) => {
    if (c.get('user').role !== 'admin') return c.json({ error: 'You do not have permission to do that.' }, 403);
    return createUser(c);
  });
  app.patch('/api/admin/users/:id', async (c) => {
    if (c.get('user').role !== 'admin') return c.json({ error: 'You do not have permission to do that.' }, 403);
    return updateUser(c);
  });
  app.get('/api/admin/audit-logs', async (c) => {
    if (c.get('user').role !== 'admin') return c.json({ error: 'You do not have permission to do that.' }, 403);
    return c.json({ logs: await c.get('repo').listAuditLogs(150) });
  });
  app.get('/api/admin/integrations', async (c) => c.json({ status: await integrationStatus(c.get('repo'), await c.get('repo').getSettings()) }));

  app.get('/sitemap.xml', async (c) => {
    const repo = c.get('repo');
    const [pages, services, posts] = await Promise.all([repo.getContentPages(false), repo.getServices(false), repo.getBlogPosts(false)]);
    return c.body(buildSitemapXml(originOf(c), pages, services, posts), 200, { 'Content-Type': 'application/xml; charset=utf-8' });
  });
  app.get('/robots.txt', (c) => c.body(buildRobotsTxt(originOf(c)), 200, { 'Content-Type': 'text/plain; charset=utf-8' }));

  return app;
}

type Ctx = Context<AppEnv>;

async function guard(c: Ctx, permission: StaffPermission, action: () => Promise<Response>): Promise<Response> {
  if (!hasStaffPermission(c.get('user'), permission)) return c.json({ error: 'You do not have permission to do that.' }, 403);
  return action();
}

async function currentUser(c: Ctx): Promise<AdminUser | null> {
  const token = extractToken(c.req.header('authorization'), c.req.header('cookie'));
  if (!token) return null;
  const user = await c.get('repo').resolveSession(await hashSessionToken(token));
  return user?.isActive ? user : null;
}

async function saveSettings(c: Ctx): Promise<Response> {
  const before = await c.get('repo').getSettings();
  const incoming = await readJson(c);
  const next: SiteSettings = { ...before, ...incoming, paviorEnabled: false, paviorTeamId: '' };
  next.email = cleanText(next.email, 160) || before.email;
  next.phoneDisplay = cleanText(next.phoneDisplay, 40) || before.phoneDisplay;
  next.phoneHref = sanitizeHref(next.phoneHref, before.phoneHref);
  const saved = await c.get('repo').updateSettings(next, c.get('user').displayName);
  return c.json({ settings: saved });
}

async function savePage(c: Ctx): Promise<Response> {
  const pages = await c.get('repo').getContentPages(true);
  const existing = pages.find((page) => page.id === param(c, 'id'));
  if (!existing) return c.json({ error: 'Page not found.' }, 404);
  const body = await readJson(c);
  const updated: ContentPage = { ...existing, ...body, id: existing.id, slug: existing.slug, updatedAt: new Date().toISOString(), updatedBy: c.get('user').displayName };
  return c.json({ page: await c.get('repo').upsertContentPage(updated) });
}

async function createService(c: Ctx): Promise<Response> {
  const body = await readJson(c);
  const name = cleanText(body.name, 120);
  if (!name) return c.json({ error: 'Service name is required.' }, 400);
  const services = await c.get('repo').getServices(true);
  const slug = normalizeSlug(cleanText(body.slug || name, 120), '/');
  const service: ServiceItem = {
    id: `svc-${crypto.randomUUID()}`,
    slug,
    category: 'plumbing',
    name,
    shortDescription: cleanText(body.shortDescription, 300),
    heroSubtitle: cleanText(body.heroSubtitle, 400),
    highlights: lines(body.highlights),
    bodyParagraphs: lines(body.bodyParagraphs),
    imageUrl: cleanText(body.imageUrl, 400),
    ctaLabel: cleanText(body.ctaLabel, 60) || 'Book An Appointment',
    ctaHref: '/contact-us#enquiry-form',
    sortOrder: services.length + 1,
    isFeatured: Boolean(body.isFeatured),
    isPublished: body.isPublished !== false,
    metaTitle: cleanText(body.metaTitle, 160) || `${name} | Tri City Plumbing Inc.`,
    metaDescription: cleanText(body.metaDescription, 320),
    updatedAt: new Date().toISOString(),
    updatedBy: c.get('user').displayName,
  };
  return c.json({ service: await c.get('repo').upsertService(service) }, 201);
}

async function updateService(c: Ctx): Promise<Response> {
  const existing = (await c.get('repo').getServices(true)).find((item) => item.id === param(c, 'id'));
  if (!existing) return c.json({ error: 'Service not found.' }, 404);
  const body = await readJson(c);
  const updated: ServiceItem = {
    ...existing,
    ...body,
    id: existing.id,
    category: 'plumbing',
    highlights: Array.isArray(body.highlights) ? lines(body.highlights) : existing.highlights,
    bodyParagraphs: Array.isArray(body.bodyParagraphs) ? lines(body.bodyParagraphs) : existing.bodyParagraphs,
    updatedAt: new Date().toISOString(),
    updatedBy: c.get('user').displayName,
  };
  return c.json({ service: await c.get('repo').upsertService(updated) });
}

async function createPost(c: Ctx): Promise<Response> {
  const body = await readJson(c);
  const title = cleanText(body.title, 180);
  if (!title) return c.json({ error: 'Post title is required.' }, 400);
  const post: BlogPost = {
    id: `post-${crypto.randomUUID()}`,
    slug: normalizeSlug(cleanText(body.slug || title, 180), '/post'),
    title,
    excerpt: cleanText(body.excerpt, 300),
    body: lines(body.body),
    category: 'Plumbing',
    featuredImage: cleanText(body.featuredImage, 400),
    imageAlt: cleanText(body.imageAlt, 180),
    seoTitle: cleanText(body.seoTitle, 160) || title,
    seoDescription: cleanText(body.seoDescription, 320),
    publishedAt: cleanText(body.publishedAt, 20) || new Date().toISOString().slice(0, 10),
    isPublished: body.isPublished !== false,
    updatedAt: new Date().toISOString(),
    updatedBy: c.get('user').displayName,
  };
  return c.json({ post: await c.get('repo').upsertBlogPost(post) }, 201);
}

async function updatePost(c: Ctx): Promise<Response> {
  const existing = (await c.get('repo').getBlogPosts(true)).find((item) => item.id === param(c, 'id'));
  if (!existing) return c.json({ error: 'Post not found.' }, 404);
  const body = await readJson(c);
  const updated: BlogPost = { ...existing, ...body, id: existing.id, body: Array.isArray(body.body) ? lines(body.body) : existing.body, updatedAt: new Date().toISOString(), updatedBy: c.get('user').displayName };
  return c.json({ post: await c.get('repo').upsertBlogPost(updated) });
}

async function createFaq(c: Ctx): Promise<Response> {
  const body = await readJson(c);
  const faq: FaqItem = {
    id: `faq-${crypto.randomUUID()}`,
    question: cleanText(body.question, 180),
    answer: cleanText(body.answer, 800),
    targetPage: 'home',
    sortOrder: Number(body.sortOrder) || 100,
    isPublished: body.isPublished !== false,
    updatedAt: new Date().toISOString(),
    updatedBy: c.get('user').displayName,
  };
  if (faq.question.length < 8) return c.json({ error: 'Enter the question.' }, 400);
  return c.json({ faq: await c.get('repo').upsertFaq(faq) }, 201);
}

async function updateFaq(c: Ctx): Promise<Response> {
  const existing = (await c.get('repo').getFaqs(true)).find((item) => item.id === param(c, 'id'));
  if (!existing) return c.json({ error: 'Question not found.' }, 404);
  const body = await readJson(c);
  return c.json({ faq: await c.get('repo').upsertFaq({ ...existing, ...body, id: existing.id, updatedAt: new Date().toISOString(), updatedBy: c.get('user').displayName }) });
}

async function createPromo(c: Ctx): Promise<Response> {
  const body = await readJson(c);
  const promo: PromotionItem = {
    id: `promo-${crypto.randomUUID()}`,
    title: cleanText(body.title, 120),
    summary: cleanText(body.summary, 300),
    ctaLabel: 'Book An Appointment',
    ctaHref: '/contact-us#enquiry-form',
    imageUrl: cleanText(body.imageUrl, 400),
    isActive: Boolean(body.isActive),
    updatedAt: new Date().toISOString(),
    updatedBy: c.get('user').displayName,
  };
  return c.json({ promotion: await c.get('repo').upsertPromotion(promo) }, 201);
}

async function updatePromo(c: Ctx): Promise<Response> {
  const existing = (await c.get('repo').getPromotions()).find((item) => item.id === param(c, 'id'));
  if (!existing) return c.json({ error: 'Promotion not found.' }, 404);
  const body = await readJson(c);
  return c.json({ promotion: await c.get('repo').upsertPromotion({ ...existing, ...body, id: existing.id, updatedAt: new Date().toISOString(), updatedBy: c.get('user').displayName }) });
}

async function reorder(c: Ctx, kind: 'services' | 'faqs'): Promise<Response> {
  const body = await readJson(c);
  const orderedIds = Array.isArray(body.orderedIds) ? body.orderedIds.filter((id): id is string => typeof id === 'string') : [];
  if (kind === 'services') {
    await c.get('repo').reorderServices(orderedIds, c.get('user').displayName);
    return c.json({ services: await c.get('repo').getServices(true) });
  }
  await c.get('repo').reorderFaqs(orderedIds, c.get('user').displayName);
  return c.json({ faqs: await c.get('repo').getFaqs(true) });
}

async function remove(c: Ctx, kind: 'service' | 'post' | 'faq' | 'promo'): Promise<Response> {
  const id = param(c, 'id');
  const repo = c.get('repo');
  const ok = kind === 'service' ? await repo.deleteService(id) : kind === 'post' ? await repo.deleteBlogPost(id) : kind === 'faq' ? await repo.deleteFaq(id) : await repo.deletePromotion(id);
  if (!ok) return c.json({ error: 'Not found.' }, 404);
  return c.json({ ok: true });
}

async function updateEnquiry(c: Ctx): Promise<Response> {
  const existing = await c.get('repo').getEnquiryById(param(c, 'id'));
  if (!existing) return c.json({ error: 'Enquiry not found.' }, 404);
  const body = await readJson(c);
  const nextStatus = typeof body.status === 'string' ? body.status : existing.status;
  if (!isValidEnquiryStatus(nextStatus)) return c.json({ error: 'Invalid enquiry status.' }, 400);
  const notes: EnquiryNote[] = [...existing.internalNotes];
  const note = cleanText(body.note, 1500);
  if (note) notes.unshift({ id: `note-${crypto.randomUUID()}`, authorId: c.get('user').id, authorName: c.get('user').displayName, note, createdAt: new Date().toISOString() });
  const saved = await c.get('repo').updateEnquiryStatusAndNotes(existing.id, nextStatus, notes, { id: c.get('user').id, displayName: c.get('user').displayName });
  return c.json({ enquiry: saved });
}

async function retryEmail(c: Ctx): Promise<Response> {
  const existing = await c.get('repo').getEnquiryById(param(c, 'id'));
  if (!existing) return c.json({ error: 'Enquiry not found.' }, 404);
  const settings = await c.get('repo').getSettings();
  const emailResult = await sendEnquiryEmails(existing, settings, originOf(c));
  const updated = await c.get('repo').updateEnquiryDeliveryStatus(existing.id, emailResult.customerStatus, emailResult.artisanStatus, emailResult.error);
  return c.json({ enquiry: updated, emailDelivery: emailResult });
}

async function createUser(c: Ctx): Promise<Response> {
  const body = await readJson(c);
  const email = cleanText(body.email, 160).toLowerCase();
  const displayName = cleanText(body.displayName, 80);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email.includes('@') || displayName.length < 2 || password.length < 8) return c.json({ error: 'Valid email, name, and password are required.' }, 400);
  const created = await c.get('repo').createUser({
    email,
    displayName,
    passwordHash: await hashPassword(password),
    role: body.role === 'staff' ? 'staff' : 'admin',
    permissions: body.role === 'staff' ? sanitizePermissions(body.permissions) : [...ALL_STAFF_PERMISSIONS],
  });
  return c.json({ user: created }, 201);
}

async function updateUser(c: Ctx): Promise<Response> {
  const body = await readJson(c);
  const patch: Parameters<Repository['updateUser']>[1] = {
    displayName: typeof body.displayName === 'string' ? cleanText(body.displayName, 80) : undefined,
    isActive: typeof body.isActive === 'boolean' ? body.isActive : undefined,
  };
  if (typeof body.password === 'string' && body.password.length >= 8) patch.passwordHash = await hashPassword(body.password);
  const updated = await c.get('repo').updateUser(param(c, 'id'), patch);
  if (!updated) return c.json({ error: 'User not found.' }, 404);
  return c.json({ user: updated });
}

async function integrationStatus(repo: Repository, settings: SiteSettings) {
  const db = await repo.checkDatabaseHealth();
  return {
    databaseConnected: db.connected,
    databaseMode: db.mode,
    databaseMessage: db.message,
    resendConfigured: isResendConfigured(),
    resendFromEmail: process.env.EMAIL_FROM || process.env.RESEND_FROM_EMAIL || null,
    artisanNotificationEmail: getArtisanNotificationEmail(settings.email),
    ga4MeasurementConfigured: Boolean(process.env.VITE_GA4_MEASUREMENT_ID),
    ga4DataApiConfigured: isGa4DataApiConfigured(),
    paviorConfigured: false,
    whatsappConfigured: false,
    monitoringConfigured: false,
  };
}

function countStatuses(enquiries: Enquiry[]) {
  return {
    New: enquiries.filter((item) => item.status === 'New').length,
    Contacted: enquiries.filter((item) => item.status === 'Contacted').length,
    Scheduled: enquiries.filter((item) => item.status === 'Scheduled').length,
    Completed: enquiries.filter((item) => item.status === 'Completed').length,
  };
}

function param(c: Ctx, name: string): string {
  return c.req.param(name) ?? '';
}

function lines(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => cleanText(item, 1500)).filter(Boolean);
}

function originOf(c: { env: Env; req: { url: string } }): string {
  if (c.env.APP_URL) return c.env.APP_URL.replace(/\/$/, '');
  const url = new URL(c.req.url);
  return `${url.protocol}//${url.host}`;
}

async function readJson(c: { req: { json: () => Promise<unknown> } }): Promise<Record<string, unknown>> {
  const body = await c.req.json().catch(() => ({}));
  return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

async function readBody(c: { req: { header: (name: string) => string | undefined; json: () => Promise<unknown>; formData: () => Promise<FormData> } }): Promise<{ raw: Record<string, unknown>; files: File[] }> {
  const type = c.req.header('content-type') || '';
  if (!type.includes('multipart/form-data')) return { raw: await readJson(c), files: [] };
  const form = await c.req.formData();
  const raw: Record<string, unknown> = {};
  for (const [key, value] of form.entries()) if (typeof value === 'string') raw[key] = value;
  return { raw, files: form.getAll('photos').filter((item): item is File => item instanceof File) };
}
