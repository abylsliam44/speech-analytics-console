import { delay, http, HttpResponse } from 'msw';
import type { CallsQuery, LoginRequest, ReviewFlagRequest, User } from '@/shared/api/contracts';
import { STORAGE_KEYS, storage } from '@/shared/lib/storage';
import { DEFAULT_MOCK_CONFIG, type MockApiConfig } from '@/shared/config/mockApi';
import * as db from './db';

const readConfig = (): MockApiConfig => storage.get(STORAGE_KEYS.mockApi, DEFAULT_MOCK_CONFIG);

const API = '*/api';

/** Simulates network latency and random server failures for every endpoint. */
async function simulateNetwork() {
  const { latencyMs, errorRate } = readConfig();
  if (latencyMs > 0) await delay(latencyMs * (0.6 + Math.random() * 0.8));
  if (errorRate > 0 && Math.random() < errorRate) {
    return HttpResponse.json({ message: 'Simulated server error (see Settings → Mock API).' }, { status: 503 });
  }
  return null;
}

function requireUser(request: Request): User | Response {
  const user = db.userByToken(request.headers.get('Authorization'));
  return user ?? HttpResponse.json({ message: 'Session expired. Please sign in again.' }, { status: 401 });
}

export const handlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    await delay(readConfig().latencyMs);
    const body = (await request.json()) as LoginRequest;
    const result = db.login(body.email, body.password);
    return result
      ? HttpResponse.json(result)
      : HttpResponse.json({ message: 'Invalid email or password.' }, { status: 401 });
  }),

  http.get(`${API}/auth/me`, async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    return user instanceof Response ? user : HttpResponse.json(user);
  }),

  http.patch(`${API}/auth/me`, async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const patch = (await request.json()) as Partial<User>;
    if (patch.name !== undefined && patch.name.trim().length < 3) {
      return HttpResponse.json({ message: 'Name must be at least 3 characters.' }, { status: 422 });
    }
    return HttpResponse.json(db.updateUser(user.id, patch));
  }),

  http.get(`${API}/calls`, async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const url = new URL(request.url);
    const q: CallsQuery = {
      page: Number(url.searchParams.get('page') ?? 1),
      pageSize: Number(url.searchParams.get('pageSize') ?? 10),
      search: url.searchParams.get('search') ?? undefined,
      risk: (url.searchParams.get('risk') as CallsQuery['risk']) ?? 'all',
      topic: (url.searchParams.get('topic') as CallsQuery['topic']) ?? 'all',
      status: (url.searchParams.get('status') as CallsQuery['status']) ?? 'all',
    };
    return HttpResponse.json(db.listCalls(q));
  }),

  http.get(`${API}/calls/:id`, async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const call = db.getCall(String(params.id));
    return call ? HttpResponse.json(call) : HttpResponse.json({ message: `Call ${String(params.id)} not found.` }, { status: 404 });
  }),

  http.post(`${API}/calls/:id/flags/:flagId/review`, async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const body = (await request.json()) as Pick<ReviewFlagRequest, 'status' | 'correction'>;
    const result = db.reviewFlag({ callId: String(params.id), flagId: String(params.flagId), ...body }, user.name);
    return result ? HttpResponse.json(result.call) : HttpResponse.json({ message: 'Flag not found.' }, { status: 404 });
  }),

  http.get(`${API}/stats/dashboard`, async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    if (user instanceof Response) return user;
    const days = Number(new URL(request.url).searchParams.get('days') ?? 14);
    return HttpResponse.json(db.getDashboardStats(days));
  }),

  http.get(`${API}/notifications`, async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    if (user instanceof Response) return user;
    return HttpResponse.json(db.listNotifications());
  }),

  http.post(`${API}/notifications/read-all`, async ({ request }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    if (user instanceof Response) return user;
    db.markAllNotificationsRead();
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(`${API}/notifications/:id/read`, async ({ request, params }) => {
    const failure = await simulateNetwork();
    if (failure) return failure;
    const user = requireUser(request);
    if (user instanceof Response) return user;
    return db.markNotificationRead(String(params.id))
      ? new HttpResponse(null, { status: 204 })
      : HttpResponse.json({ message: 'Not found' }, { status: 404 });
  }),
];
