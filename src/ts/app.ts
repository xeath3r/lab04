// js/app.js – довідник користувачів, точка входу сценаріїв
import { debounce, readStorage, writeStorage } from '@/js/utils.js';
import { BASE_URL, PAGE_SIZE, getUsers, getAllUsers, getUserDetails } from '@/js/api.js';
import { bindExperiments } from '@/js/experiments.js';

const CACHE_KEY = 'lab05-users';
const CACHE_TTL = 5 * 60 * 1000; // кеш дійсний 5 хвилин

const $ = (selector) => document.querySelector(selector);

const searchEl = $('#user-search');
const cityEl = $('#user-city');
const companyEl = $('#user-company');
const cardsEl = $('.users__cards');
const moreEl = $('.users__more');
const cacheEl = $('.users__cache');
const loadingEl = $("[data-panel='loading']");
const loadingTextEl = $('.status__text');
const errorEl = $("[data-panel='error']");
const errorTextEl = $('.status__message');
const emptyEl = $("[data-panel='empty']");
const retryEl = $('.status__retry');
const detailsEl = $('.details');

// Стан застосунку
const state = {
  users: [],
  page: 1,
  hasMore: false,
  path: '/users', // змінюється лише для демонстрації помилки 404
  controller: null, // контролер поточного запиту списку
  detailsController: null,
};

// ===== Допоміжні функції =====

const createElement = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text; // дані сервера – лише textContent
  return el;
};

// Зрозуміле повідомлення для користувача
const describeError = (error) => {
  if (error.name === 'TimeoutError')
    return 'Перевищено час очікування: сервер не відповів за 5 секунд.';
  if (error.name === 'HttpError') return `Сервер повернув помилку. Код стану: ${error.status}.`;
  if (error.name === 'TypeError')
    return "Немає зв'язку із сервером. Перевірте підключення до мережі.";
  return error.message;
};

// ===== Стани інтерфейсу: loading | error | empty | success =====
// Панелі перемикає лише ця функція, тому дві одночасно видимі бути не можуть

const setStatus = (status, message = '') => {
  const isLoading = status === 'loading';

  loadingEl.hidden = !isLoading;
  errorEl.hidden = status !== 'error';
  emptyEl.hidden = status !== 'empty';
  loadingTextEl.textContent = isLoading ? message || 'Завантаження…' : '';
  errorTextEl.textContent = status === 'error' ? message : '';

  // поле пошуку не вимикаємо: новий текст має скасувати поточний запит
  cityEl.disabled = isLoading;
  companyEl.disabled = isLoading;
  moreEl.disabled = isLoading;
  moreEl.hidden = !state.hasMore || status === 'error' || status === 'empty';
};

// ===== Картки =====

const createCard = (user) => {
  const card = createElement('article', 'card');
  const button = createElement(
    'button',
    'button button--small users__details',
    'Публікації та альбоми',
  );
  button.type = 'button';
  button.dataset.id = user.id;

  card.append(
    createElement('h2', 'card__title', user.name),
    createElement('p', 'card__text', user.email),
    createElement('p', 'card__text', `Місто: ${user.address.city}`),
    createElement('p', 'card__text', `Компанія: ${user.company.name}`),
    button,
  );
  return card;
};

const renderUsers = () => cardsEl.replaceChildren(...state.users.map(createCard));

// ===== Кеш =====

const isValidCache = (data) =>
  data !== null &&
  typeof data === 'object' &&
  typeof data.savedAt === 'number' &&
  Array.isArray(data.users) &&
  data.users.every((user) => user?.address?.city && user?.company?.name);

const showCache = () => {
  const cache = readStorage(CACHE_KEY, isValidCache);
  if (!cache || Date.now() - cache.savedAt > CACHE_TTL) return; // немає або застарів

  state.users = cache.users;
  renderUsers();
  const time = new Date(cache.savedAt).toLocaleTimeString('uk-UA');
  cacheEl.textContent = `Показано збережені дані від ${time}, оновлюємо…`;
};

// ===== Список користувачів =====

const loadUsers = async (page = 1) => {
  state.controller?.abort(); // скасовуємо попередній запит
  const controller = new AbortController();
  state.controller = controller;
  state.page = page;

  const filters = {
    query: searchEl.value.trim(),
    city: cityEl.value,
    company: companyEl.value,
  };

  setStatus('loading');
  try {
    const users = await getUsers(
      { ...filters, page, path: state.path },
      controller.signal,
      (attempt, total) => setStatus('loading', `Збій. Спроба ${attempt} з ${total}…`),
    );

    state.users = page === 1 ? users : [...state.users, ...users];
    state.hasMore = users.length === PAGE_SIZE; // менше за _limit – дані вичерпано
    cacheEl.textContent = '';
    renderUsers();
    setStatus(state.users.length === 0 ? 'empty' : 'success');

    // під час запуску фільтри порожні, тому зберігаємо саме такий список
    if (page === 1 && !filters.query && !filters.city && !filters.company) {
      writeStorage(CACHE_KEY, { savedAt: Date.now(), users });
    }
  } catch (error) {
    if (error.name === 'AbortError') return; // скасовано новішим запитом – не збій
    cacheEl.textContent = state.users.length > 0 ? 'Нижче – раніше завантажені дані.' : '';
    setStatus('error', describeError(error));
  }
};

// Новий пошук або фільтр: старі картки прибираємо, починаємо з першої сторінки
const startSearch = () => {
  state.path = '/users';
  state.users = [];
  state.hasMore = false;
  renderUsers();
  loadUsers(1);
};

// ===== Списки міст і компаній =====

const fillSelect = (select, values) => {
  const options = [...new Set(values)]
    .sort((a, b) => a.localeCompare(b))
    .map((value) => new Option(value, value));
  select.append(...options);
};

const loadFilters = async () => {
  try {
    const users = await getAllUsers();
    fillSelect(
      cityEl,
      users.map((user) => user.address.city),
    );
    fillSelect(
      companyEl,
      users.map((user) => user.company.name),
    );
  } catch (error) {
    console.warn('Фільтри не завантажено:', error.message); // список працює й без них
  }
};

// ===== Публікації та альбоми обраного користувача =====

const createList = (title, items) => {
  const section = createElement('section');
  const list = createElement('ul', 'details__list');
  list.append(...items.map((item) => createElement('li', '', item.title)));
  section.append(createElement('h3', '', `${title}: ${items.length}`), list);
  return section;
};

const showDetails = async (id) => {
  state.detailsController?.abort();
  const controller = new AbortController();
  state.detailsController = controller;

  detailsEl.hidden = false;
  detailsEl.replaceChildren(createElement('p', '', 'Завантаження публікацій та альбомів…'));
  detailsEl.scrollIntoView({ block: 'nearest' });

  try {
    const { user, posts, albums } = await getUserDetails(id, controller.signal);
    const columns = createElement('div', 'columns');
    columns.append(createList('Публікації', posts), createList('Альбоми', albums));
    detailsEl.replaceChildren(createElement('h2', '', user.name), columns);
  } catch (error) {
    if (error.name === 'AbortError') return;
    const retry = createElement('button', 'button', 'Повторити');
    retry.type = 'button';
    retry.addEventListener('click', () => showDetails(id));
    detailsEl.replaceChildren(createElement('p', 'status__message', describeError(error)), retry);
  }
};

// ===== Події =====

searchEl.addEventListener('input', debounce(startSearch, 400));
cityEl.addEventListener('change', startSearch);
companyEl.addEventListener('change', startSearch);
moreEl.addEventListener('click', () => loadUsers(state.page + 1));
retryEl.addEventListener('click', () => loadUsers(state.page)); // та сама сторінка

cardsEl.addEventListener('click', (event) => {
  const button = event.target.closest('.users__details');
  if (button) showDetails(button.dataset.id);
});

// Демонстрація стану помилки з кодом 404: користувача з id 0 не існує
$("[data-action='show-404']").addEventListener('click', () => {
  state.path = '/users/0';
  state.users = [];
  state.hasMore = false;
  renderUsers();
  loadUsers(1);
});

// ===== Запуск =====

$("[data-env='mode']").textContent = import.meta.env.MODE;
$("[data-env='api']").textContent = BASE_URL;

bindExperiments();
showCache(); // збережені дані – негайно
loadUsers(1); // потім оновлення із сервера
loadFilters();
