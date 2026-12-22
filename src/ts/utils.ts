// utils.ts – допоміжні функції
import type { Guard } from '@/ts/guards';
import type { Entity } from '@/ts/types';

// Обробник виконується після паузи delay мс; типи його параметрів зберігаються
export const debounce = <A extends unknown[]>(fn: (...args: A) => void, delay: number) => {
  let timerId: number | undefined; // спільна для всіх викликів обгортки (замикання)
  return (...args: A): void => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => fn(...args), delay);
  };
};

// Значення однієї властивості з кожного об'єкта: pluck(posts, 'title')
export const pluck = <T, K extends keyof T>(items: readonly T[], key: K): T[K][] =>
  items.map((item) => item[key]);

// Дописує нові записи без повторів за id
export const mergeById = <T extends Entity>(current: readonly T[], next: readonly T[]): T[] => [
  ...new Map([...current, ...next].map((item) => [item.id, item])).values(),
];

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// Порожнє, пошкоджене або чуже за формою сховище дає null
export const readStorage = <T>(key: string, guard: Guard<T>): T | null => {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    return guard(data) ? data : null;
  } catch (error) {
    console.warn('Сховище пошкоджене, дані пропущено:', messageOf(error));
    return null;
  }
};

export const writeStorage = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Не вдалося записати у сховище:', messageOf(error));
  }
};
