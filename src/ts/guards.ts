// guards.ts – захисники типів: перевіряють дані, отримані ззовні
import type { Album, Entity, Post, User, UserCard, UsersCache } from '@/ts/types';

export type Guard<T> = (value: unknown) => value is T;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isOptionalString = (value: unknown): value is string | undefined =>
  value === undefined || typeof value === 'string';

export const isEntity = (value: unknown): value is Entity =>
  isRecord(value) && typeof value.id === 'number';

export const isUserCard = (value: unknown): value is UserCard =>
  isRecord(value) &&
  typeof value.id === 'number' &&
  typeof value.name === 'string' &&
  typeof value.email === 'string' &&
  isRecord(value.address) &&
  typeof value.address.city === 'string' &&
  isOptionalString(value.address.street) &&
  isOptionalString(value.address.zipcode) &&
  isRecord(value.company) &&
  typeof value.company.name === 'string' &&
  isOptionalString(value.company.catchPhrase);

export const isUser = (value: unknown): value is User =>
  isRecord(value) &&
  isOptionalString(value.phone) &&
  isOptionalString(value.website) &&
  isUserCard(value);

export const isPost = (value: unknown): value is Post =>
  isRecord(value) &&
  typeof value.id === 'number' &&
  typeof value.userId === 'number' &&
  typeof value.title === 'string' &&
  typeof value.body === 'string';

export const isAlbum = (value: unknown): value is Album =>
  isRecord(value) &&
  typeof value.id === 'number' &&
  typeof value.userId === 'number' &&
  typeof value.title === 'string';

// З перевірки одного елемента будує перевірку масиву: isArrayOf(isUser)
export const isArrayOf =
  <T>(guard: Guard<T>): Guard<T[]> =>
  (value: unknown): value is T[] =>
    Array.isArray(value) && value.every((item: unknown) => guard(item));

export const isUsersCache = (value: unknown): value is UsersCache =>
  isRecord(value) && typeof value.savedAt === 'number' && isArrayOf(isUserCard)(value.users);
