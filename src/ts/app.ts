// app.ts – довідник користувачів, точка входу сценаріїв
import { BASE_URL, PAGE_SIZE, getAllUsers, getUserDetails, getUsers } from '@/ts/api';
import { createElement, getElement } from '@/ts/dom';
import { bindExperiments } from '@/ts/experiments';
import { isUsersCache } from '@/ts/guards';
import { describeApiError } from '@/ts/result';
import type { Entity, ListState, UserCard, UserFilters, UsersCache } from '@/ts/types';
import { debounce, mergeById, pluck, readStorage, writeStorage } from '@/ts/utils';

const CACHE_KEY = 'lab06-users';
const CACHE_TTL = 5 * 60 * 1000; // кеш дійсний 5 хвилин

const searchEl = getElement('#user-search', HTMLInputElement);
const cityEl = getElement('#user-city', HTMLSelectElement);
const companyEl = getElement('#user-company', HTMLSelectElement);
const cardsEl = getElement('.users__cards', HTMLDivElement);
const moreEl = getElement('.users__more', HTMLButtonElement);
const cacheEl = getElement('.users__cache', HTMLParagraphElement);
const loadingEl = getElement("[data-panel='loading']", HTMLDivElement);
const loadingTextEl = getElement('.status__text', HTMLParagraphElement);
const errorEl = getElement("[data-panel='error']", HTMLDivElement);
const errorTextEl = getElement('.status__message', HTMLParagraphElement);
const emptyEl = getElement("[data-panel='empty']", HTMLParagraphElement);
const retryEl = getElement('.status__retry', HTMLButtonElement);
const detailsEl = getElement('.details', HTMLElement);

// ===== Дані застосунку =====

const filters: UserFilters = { query: '', city: '', company: '' };
let users: UserCard[] = [];
let currentPage = 1;
let path = '/users'; // змінюється лише для демонстрації помилки 404
let listController: AbortController | null = null;
let detailsController: AbortController | null = null;

// ===== Картки =====

const createCard = (user: UserCard): HTMLElement => {
  const card = createElement('article', 'card');
  const button = createElement(
    'button',
    'button button--small users__details',
    'Публікації та альбоми',
  );
  button.type = 'button';
  button.dataset.id = String(user.id);

  card.append(
    createElement('h2', 'card__title', user.name),
    createElement('p', 'card__text', user.email),
    createElement('p', 'card__text', `Місто: ${user.address.city}`),
    createElement('p', 'card__text', `Компанія: ${user.company.name}`),
    button,
  );
  return card;
};

const renderCards = (items: readonly UserCard[]): void =>
  cardsEl.replaceChildren(...items.map(createCard));

// ===== Стани інтерфейсу =====
// Панелі перемикає лише ця функція, тому дві одночасно видимі бути не можуть

function render(state: ListState): void {
  const isLoading = state.status === 'loading';
  loadingEl.hidden = !isLoading;
  errorEl.hidden = state.status !== 'error';
  emptyEl.hidden = state.status !== 'empty';

  // поле пошуку не вимикаємо: новий текст має скасувати поточний запит
  cityEl.disabled = isLoading;
  companyEl.disabled = isLoading;
  moreEl.disabled = isLoading;

  switch (state.status) {
    case 'loading':
      loadingTextEl.textContent = state.message;
      break;
    case 'ready':
      cacheEl.textContent = '';
      renderCards(state.users);
      moreEl.hidden = !state.hasMore;
      break;
    case 'empty':
      cacheEl.textContent = '';
      moreEl.hidden = true;
      break;
    case 'error':
      cacheEl.textContent = users.length > 0 ? 'Нижче – раніше завантажені дані.' : '';
      errorTextEl.textContent = state.message;
      moreEl.hidden = true;
      break;
    default: {
      const exhaustive: never = state; // новий стан без гілки – помилка компіляції
      throw new Error(`Невідомий стан: ${String(exhaustive)}`);
    }
  }
}

// ===== Кеш =====

const showCache = (): void => {
  const cache = readStorage(CACHE_KEY, isUsersCache);
  if (!cache || Date.now() - cache.savedAt > CACHE_TTL) return; // немає або застарів

  users = cache.users;
  renderCards(users);
  const time = new Date(cache.savedAt).toLocaleTimeString('uk-UA');
  cacheEl.textContent = `Показано збережені дані від ${time}, оновлюємо…`;
};

// ===== Список користувачів =====

async function loadUsers(page: number): Promise<void> {
  listController?.abort(); // скасовуємо попередній запит
  const controller = new AbortController();
  listController = controller;
  currentPage = page;

  const isStartList = page === 1 && !filters.query && !filters.city && !filters.company;

  render({ status: 'loading', message: 'Завантаження…' });
  const result = await getUsers({ ...filters, page, path }, controller.signal, (attempt, total) =>
    render({ status: 'loading', message: `Збій. Спроба ${attempt} з ${total}…` }),
  );
  if (controller.signal.aborted) return; // відповідь уже не потрібна

  if (!result.ok) {
    render({ status: 'error', message: describeApiError(result.error) });
    return;
  }

  users = page === 1 ? result.value : mergeById(users, result.value);
  if (users.length === 0) {
    render({ status: 'empty' });
    return;
  }
  render({ status: 'ready', users, hasMore: result.value.length === PAGE_SIZE });

  // під час запуску фільтри порожні, тому зберігаємо саме такий список
  if (isStartList) {
    writeStorage<UsersCache>(CACHE_KEY, { savedAt: Date.now(), users: result.value });
  }
}

// Новий пошук або фільтр: старі картки прибираємо, починаємо з першої сторінки
const startSearch = (newPath = '/users'): void => {
  path = newPath;
  users = [];
  renderCards(users);
  moreEl.hidden = true;
  void loadUsers(1);
};

// ===== Списки міст і компаній =====

const fillSelect = (select: HTMLSelectElement, values: readonly string[]): void => {
  const options = [...new Set(values)]
    .sort((a, b) => a.localeCompare(b))
    .map((value) => new Option(value, value));
  select.append(...options);
};

async function loadFilters(): Promise<void> {
  const result = await getAllUsers();
  if (!result.ok) {
    console.warn('Фільтри не завантажено:', describeApiError(result.error));
    return; // список працює й без них
  }
  fillSelect(cityEl, pluck(pluck(result.value, 'address'), 'city'));
  fillSelect(companyEl, pluck(pluck(result.value, 'company'), 'name'));
}

// ===== Публікації та альбоми обраного користувача =====

const createList = <T extends Entity & { title: string }>(
  title: string,
  items: readonly T[],
): HTMLElement => {
  const section = createElement('section');
  const list = createElement('ul', 'details__list');
  list.append(...pluck(items, 'title').map((text) => createElement('li', '', text)));
  section.append(createElement('h3', '', `${title}: ${items.length}`), list);
  return section;
};

async function showDetails(id: number): Promise<void> {
  detailsController?.abort();
  const controller = new AbortController();
  detailsController = controller;

  detailsEl.hidden = false;
  detailsEl.replaceChildren(createElement('p', '', 'Завантаження публікацій та альбомів…'));
  detailsEl.scrollIntoView({ block: 'nearest' });

  const result = await getUserDetails(id, controller.signal);
  if (controller.signal.aborted) return;

  if (!result.ok) {
    const retry = createElement('button', 'button', 'Повторити');
    retry.type = 'button';
    retry.addEventListener('click', () => void showDetails(id));
    detailsEl.replaceChildren(
      createElement('p', 'status__message', describeApiError(result.error)),
      retry,
    );
    return;
  }

  const { user, posts, albums } = result.value;
  const contacts = `Телефон: ${user.phone ?? 'не вказано'}, сайт: ${user.website ?? 'не вказано'}`;
  const columns = createElement('div', 'columns');
  columns.append(createList('Публікації', posts), createList('Альбоми', albums));
  detailsEl.replaceChildren(
    createElement('h2', '', user.name),
    createElement('p', '', contacts),
    columns,
  );
}

// ===== Події =====

const searchLater = debounce((query: string) => {
  filters.query = query;
  startSearch();
}, 400);

searchEl.addEventListener('input', (event: Event) => {
  const field = event.currentTarget as HTMLInputElement; // до паузи
  searchLater(field.value.trim());
});

cityEl.addEventListener('change', () => {
  filters.city = cityEl.value;
  startSearch();
});

companyEl.addEventListener('change', () => {
  filters.company = companyEl.value;
  startSearch();
});

moreEl.addEventListener('click', () => void loadUsers(currentPage + 1));
retryEl.addEventListener('click', () => void loadUsers(currentPage)); // та сама сторінка

cardsEl.addEventListener('click', (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>('.users__details');
  if (button) void showDetails(Number(button.dataset.id));
});

// Демонстрація стану помилки з кодом 404: користувача з id 0 не існує
getElement("[data-action='show-404']", HTMLButtonElement).addEventListener('click', () =>
  startSearch('/users/0'),
);

// ===== Запуск =====

getElement("[data-env='mode']", HTMLElement).textContent = import.meta.env.MODE;
getElement("[data-env='api']", HTMLElement).textContent = BASE_URL;

bindExperiments();
showCache(); // збережені дані – негайно
void loadUsers(1); // потім оновлення із сервера
void loadFilters();
