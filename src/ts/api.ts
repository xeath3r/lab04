// api.ts – звернення до REST API
import { isAlbum, isArrayOf, isPost, isUser, isUserCard } from '@/ts/guards';
import type { Guard } from '@/ts/guards';
import { fail, ok } from '@/ts/result';
import type { ApiError, Result, UserCard, UserDetails, UsersQuery } from '@/ts/types';

// адресу задають файли .env.development і .env.production
export const BASE_URL = import.meta.env.VITE_API_URL;
export const PAGE_SIZE = 4; // усього 10 користувачів: сторінки 4 + 4 + 2

const TIMEOUT = 5000; // тайм-аут одного запиту, мс

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
const IDEMPOTENT: readonly HttpMethod[] = ['GET', 'PUT', 'DELETE'];

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  signal?: AbortSignal;
  cache?: RequestCache;
}

// Перетворює виняток fetch на значення типу ApiError
const toApiError = (error: unknown): ApiError => {
  if (error instanceof Error || error instanceof DOMException) {
    if (error.name === 'AbortError') return { kind: 'aborted' };
    if (error.name === 'TimeoutError') return { kind: 'timeout' };
    if (error.name === 'SyntaxError') return { kind: 'parse' };
  }
  return { kind: 'network' };
};

// Узагальнена обгортка над fetch: тип T підтверджує захисник guard
export async function getJson<T>(
  url: string,
  guard: Guard<T>,
  { method = 'GET', body, signal, cache = 'default' }: RequestOptions = {},
): Promise<Result<T, ApiError>> {
  const headers = new Headers({ Accept: 'application/json' });
  const init: RequestInit = { method, headers, cache };

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    init.body = JSON.stringify(body);
  }

  // скасування (AbortError) і тайм-аут (TimeoutError) – два різні сигнали
  const timeout = AbortSignal.timeout(TIMEOUT);
  init.signal = signal ? AbortSignal.any([signal, timeout]) : timeout;

  try {
    const response = await fetch(url, init);
    if (!response.ok) return fail({ kind: 'http', status: response.status });

    const data: unknown = await response.json(); // формі відповіді не довіряємо
    return guard(data) ? ok(data) : fail({ kind: 'structure' });
  } catch (error) {
    return fail(toApiError(error));
  }
}

// Пауза, яку перериває сигнал
const sleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const finish = (): void => {
      window.clearTimeout(timerId);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const timerId = window.setTimeout(finish, ms);
    signal?.addEventListener('abort', finish);
  });

// Повторювати є сенс після збою мережі, 429 і 5xx; 404 повтор не виправить
const isTemporary = (error: ApiError): boolean =>
  error.kind === 'network' ||
  (error.kind === 'http' && (error.status === 429 || error.status >= 500));

type RetryListener = (attempt: number, total: number) => void;

// До трьох спроб із затримками 500 і 1000 мс, лише для ідемпотентних методів
export async function getJsonWithRetry<T>(
  url: string,
  guard: Guard<T>,
  options: RequestOptions = {},
  onRetry?: RetryListener,
): Promise<Result<T, ApiError>> {
  const attempts = IDEMPOTENT.includes(options.method ?? 'GET') ? 3 : 1;

  for (let attempt = 1; ; attempt++) {
    const result = await getJson(url, guard, options);
    if (result.ok || attempt >= attempts || !isTemporary(result.error)) return result;

    onRetry?.(attempt + 1, attempts);
    await sleep(500 * 2 ** (attempt - 1), options.signal);
    if (options.signal?.aborted) return fail({ kind: 'aborted' });
  }
}

// Сторінка користувачів із пошуком і фільтрами
export const getUsers = (
  { query, city, company, page, path = '/users' }: UsersQuery,
  signal: AbortSignal,
  onRetry: RetryListener,
): Promise<Result<UserCard[], ApiError>> => {
  const params = new URLSearchParams({ _page: String(page), _limit: String(PAGE_SIZE) });
  if (query) params.set('q', query);
  if (city) params.set('address.city', city);
  if (company) params.set('company.name', company);
  const url = `${BASE_URL}${path}?${params.toString()}`;
  return getJsonWithRetry(url, isArrayOf(isUserCard), { signal }, onRetry);
};

// Усі користувачі – для заповнення списків міст і компаній
export const getAllUsers = (): Promise<Result<UserCard[], ApiError>> =>
  getJsonWithRetry(`${BASE_URL}/users`, isArrayOf(isUserCard));

// Паралельне завантаження: усі три запити стартують одночасно
export async function getUserDetails(
  id: number,
  signal: AbortSignal,
): Promise<Result<UserDetails, ApiError>> {
  const [user, posts, albums] = await Promise.all([
    getJsonWithRetry(`${BASE_URL}/users/${id}`, isUser, { signal }),
    getJsonWithRetry(`${BASE_URL}/posts?userId=${id}`, isArrayOf(isPost), { signal }),
    getJsonWithRetry(`${BASE_URL}/albums?userId=${id}`, isArrayOf(isAlbum), { signal }),
  ]);

  if (!user.ok) return user;
  if (!posts.ok) return posts;
  if (!albums.ok) return albums;
  return ok({ user: user.value, posts: posts.value, albums: albums.value });
}
