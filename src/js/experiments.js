// js/experiments.js – вимірювання часу і вправи з CORS із ЛР4
import { BASE_URL, request, userUrls } from '@/js/api.js';

// для вправ із CORS потрібна повна адреса: запит через проксі не міждоменний
const EXTERNAL_URL = 'https://jsonplaceholder.typicode.com';

const logEl = document.querySelector("[data-log='experiments']");

const print = (text) => {
  const li = document.createElement('li');
  li.className = 'log__item';
  li.textContent = text;
  logEl.prepend(li); // найновіший запис зверху
};

// Кеш браузера вимкнено, щоб порівняння було чесним
const load = (url) => request(url, { cache: 'no-store' });

const measure = async (action) => {
  const start = performance.now();
  await action();
  return Math.round(performance.now() - start);
};

// Послідовно: кожен запит чекає на попередній. Паралельно: стартують разом
const compareTime = async () => {
  const urls = userUrls(1);
  await load(urls[0]); // прогрів: з'єднання встановлено для обох варіантів

  const sequential = await measure(async () => {
    for (const url of urls) await load(url);
  });
  const parallel = await measure(() => Promise.all(urls.map(load)));

  print(`Послідовно: ${sequential} мс, Promise.all: ${parallel} мс`);
};

// Один із трьох запитів навмисно хибний (404)
const compareFailure = async () => {
  const urls = [...userUrls(1).slice(0, 2), `${BASE_URL}/albums/0`];

  try {
    await Promise.all(urls.map(load));
  } catch (error) {
    print(`Promise.all: відхилено (${error.message}), результатів немає`);
  }

  const results = await Promise.allSettled(urls.map(load));
  const summary = results.map((result) =>
    result.status === 'fulfilled' ? 'fulfilled' : `rejected (${result.reason.message})`,
  );
  print(`Promise.allSettled: ${summary.join(', ')}`);
};

// Простий запит: GET без власних заголовків, тому тут «чистий» fetch
const simpleRequest = async () => {
  const response = await fetch(`${EXTERNAL_URL}/posts/1`);
  print(`Простий GET: код ${response.status}`);
};

// Content-Type: application/json змушує браузер спершу надіслати OPTIONS
const preflightRequest = async () => {
  const created = await request(`${EXTERNAL_URL}/posts`, {
    method: 'POST',
    body: { title: 'Нова публікація', body: 'Текст', userId: 1 },
  });
  print(`POST із попереднім запитом: створено запис id ${created.id}`);
};

// example.com не повертає Access-Control-Allow-Origin
const blockedRequest = async () => {
  await fetch('https://example.com/');
  print('Запит до example.com виконано');
};

const actions = {
  time: compareTime,
  failure: compareFailure,
  simple: simpleRequest,
  preflight: preflightRequest,
  blocked: blockedRequest,
};

export const bindExperiments = () => {
  document.querySelectorAll('[data-experiment]').forEach((button) => {
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await actions[button.dataset.experiment]();
      } catch (error) {
        print(`${error.name}: ${error.message}`);
      } finally {
        button.disabled = false;
      }
    });
  });
};
