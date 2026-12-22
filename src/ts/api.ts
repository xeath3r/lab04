// js/api.js – звернення до REST API jsonplaceholder

// адресу задають файли .env.development і .env.production
export const BASE_URL = import.meta.env.VITE_API_URL;
export const PAGE_SIZE = 4; // усього 10 користувачів: сторінки 4 + 4 + 2

const TIMEOUT = 5000; // тайм-аут одного запиту, мс
const IDEMPOTENT = ['GET', 'HEAD', 'PUT', 'DELETE', 'OPTIONS'];

// Власна помилка з кодом стану: fetch не відхиляється на 404 і 500
export class HttpError extends Error {
  constructor(status, statusText) {
    super(`HTTP ${status} ${statusText}`.trim());
    this.name = 'HttpError';
    this.status = status;
  }
}

// Відповідь надійшла, але її тіло – не коректний JSON
export class ParseError extends Error {
  constructor(cause) {
    super('Сервер повернув некоректний JSON', { cause });
    this.name = 'ParseError';
  }
}

// Універсальна функція запиту
export async function request(url, { method = 'GET', body, signal, cache } = {}) {
  const headers = { Accept: 'application/json' };
  const options = { method, headers, cache };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  // скасування (AbortError) і тайм-аут (TimeoutError) – два різні сигнали
  const timeout = AbortSignal.timeout(TIMEOUT);
  options.signal = signal ? AbortSignal.any([signal, timeout]) : timeout;

  const response = await fetch(url, options);
  if (!response.ok) throw new HttpError(response.status, response.statusText);

  try {
    return await response.json();
  } catch (error) {
    // під час читання тіла може спрацювати й сигнал – таку помилку не змінюємо
    if (error.name === 'SyntaxError') throw new ParseError(error);
    throw error;
  }
}

// Пауза, яку можна перервати сигналом
const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      clearTimeout(timerId);
      reject(signal.reason);
    };
    const timerId = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });

// Повторювати є сенс після збою мережі, 429 і 5xx; 404 повтор не виправить.
// Тайм-аут одразу показуємо користувачеві, щоб він не чекав 15 секунд.
const isTemporary = (error) =>
  error.name === 'TypeError' ||
  (error.name === 'HttpError' && (error.status === 429 || error.status >= 500));

// До трьох спроб із затримками 500 і 1000 мс, лише для ідемпотентних методів
export async function requestWithRetry(url, options = {}, onRetry = () => {}) {
  const canRetry = IDEMPOTENT.includes(options.method ?? 'GET');
  const attempts = canRetry ? 3 : 1;

  for (let attempt = 1; ; attempt++) {
    try {
      return await request(url, options);
    } catch (error) {
      if (attempt >= attempts || !isTemporary(error)) throw error;
      onRetry(attempt + 1, attempts);
      await sleep(500 * 2 ** (attempt - 1), options.signal);
    }
  }
}

// Сторінка користувачів із пошуком і фільтрами
export const getUsers = ({ query, city, company, page, path = '/users' }, signal, onRetry) => {
  const params = new URLSearchParams({ _page: page, _limit: PAGE_SIZE });
  if (query) params.set('q', query);
  if (city) params.set('address.city', city);
  if (company) params.set('company.name', company);
  return requestWithRetry(`${BASE_URL}${path}?${params}`, { signal }, onRetry);
};

// Усі користувачі – для заповнення списків міст і компаній
export const getAllUsers = () => requestWithRetry(`${BASE_URL}/users`);

// Адреси трьох незалежних ресурсів одного користувача
export const userUrls = (id) => [
  `${BASE_URL}/users/${id}`,
  `${BASE_URL}/posts?userId=${id}`,
  `${BASE_URL}/albums?userId=${id}`,
];

// Паралельне завантаження: усі три запити стартують одночасно
export const getUserDetails = async (id, signal) => {
  const [user, posts, albums] = await Promise.all(
    userUrls(id).map((url) => requestWithRetry(url, { signal })),
  );
  return { user, posts, albums };
};
