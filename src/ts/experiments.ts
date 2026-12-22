// experiments.ts – вимірювання часу і вправи з CORS із ЛР4
import { BASE_URL, getJson } from '@/ts/api';
import { createElement, getElement } from '@/ts/dom';
import { isArrayOf, isEntity } from '@/ts/guards';
import type { Guard } from '@/ts/guards';
import { ApiFailure, unwrap } from '@/ts/result';
import type { Entity, NewPost } from '@/ts/types';

// для вправ із CORS потрібна повна адреса: запит через проксі не міждоменний
const EXTERNAL_URL = 'https://jsonplaceholder.typicode.com';

const logEl = getElement("[data-log='experiments']", HTMLUListElement);

const print = (text: string): void => {
  logEl.prepend(createElement('li', 'log__item', text)); // найновіший запис зверху
};

const describe = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const isEntityOrList: Guard<Entity | Entity[]> = (value): value is Entity | Entity[] =>
  isEntity(value) || isArrayOf(isEntity)(value);

// Кеш браузера вимкнено, щоб порівняння було чесним
const load = async (url: string): Promise<Entity | Entity[]> =>
  unwrap(await getJson(url, isEntityOrList, { cache: 'no-store' }));

const urls = [
  `${BASE_URL}/users/1`,
  `${BASE_URL}/posts?userId=1`,
  `${BASE_URL}/albums?userId=1`,
] as const;

const measure = async (action: () => Promise<unknown>): Promise<number> => {
  const start = performance.now();
  await action();
  return Math.round(performance.now() - start);
};

// Послідовно: кожен запит чекає на попередній. Паралельно: стартують разом
const compareTime = async (): Promise<void> => {
  await load(urls[0]); // прогрів: з'єднання встановлено для обох варіантів

  const sequential = await measure(async () => {
    for (const url of urls) await load(url);
  });
  const parallel = await measure(() => Promise.all(urls.map(load)));

  print(`Послідовно: ${sequential} мс, Promise.all: ${parallel} мс`);
};

// Один із трьох запитів навмисно хибний (404)
const compareFailure = async (): Promise<void> => {
  const broken = [urls[0], urls[1], `${BASE_URL}/albums/0`];

  try {
    await Promise.all(broken.map(load));
  } catch (error) {
    print(`Promise.all: відхилено (${describe(error)}), результатів немає`);
  }

  const results = await Promise.allSettled(broken.map(load));
  const summary = results.map((result) =>
    result.status === 'fulfilled' ? 'fulfilled' : `rejected (${describe(result.reason)})`,
  );
  print(`Promise.allSettled: ${summary.join(', ')}`);
};

// Простий запит: GET без власних заголовків, тому тут «чистий» fetch
const simpleRequest = async (): Promise<void> => {
  const response = await fetch(`${EXTERNAL_URL}/posts/1`);
  print(`Простий GET: код ${response.status}`);
};

// Content-Type: application/json змушує браузер спершу надіслати OPTIONS
const preflightRequest = async (): Promise<void> => {
  const post: NewPost = { title: 'Нова публікація', body: 'Текст', userId: 1 };
  const result = await getJson(`${EXTERNAL_URL}/posts`, isEntity, { method: 'POST', body: post });
  print(`POST із попереднім запитом: створено запис id ${unwrap(result).id}`);
};

// example.com не повертає Access-Control-Allow-Origin
const blockedRequest = async (): Promise<void> => {
  await fetch('https://example.com/');
  print('Запит до example.com виконано');
};

type ExperimentName = 'time' | 'failure' | 'simple' | 'preflight' | 'blocked';

// Record вимагає дію для кожної назви: пропущену компілятор помітить
const actions: Record<ExperimentName, () => Promise<void>> = {
  time: compareTime,
  failure: compareFailure,
  simple: simpleRequest,
  preflight: preflightRequest,
  blocked: blockedRequest,
};

const isExperimentName = (value: string | undefined): value is ExperimentName =>
  value !== undefined && Object.hasOwn(actions, value);

const run = async (button: HTMLButtonElement, name: ExperimentName): Promise<void> => {
  button.disabled = true;
  try {
    await actions[name]();
  } catch (error) {
    const type = error instanceof Error && !(error instanceof ApiFailure) ? `${error.name}: ` : '';
    print(`${type}${describe(error)}`);
  } finally {
    button.disabled = false;
  }
};

export const bindExperiments = (): void => {
  document.querySelectorAll<HTMLButtonElement>('button[data-experiment]').forEach((button) => {
    const name = button.dataset.experiment;
    if (!isExperimentName(name)) return;
    button.addEventListener('click', () => void run(button, name));
  });
};
