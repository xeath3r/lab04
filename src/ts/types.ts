// types.ts – типи предметної області, стани й похідні типи

// ===== Сутності =====

export interface Entity {
  readonly id: number;
}

export interface Address {
  city: string;
  street?: string;
  zipcode?: string;
}

export interface Company {
  name: string;
  catchPhrase?: string;
}

export interface User extends Entity {
  name: string;
  email: string;
  phone?: string;
  website?: string;
  address: Address;
  company: Company;
}

export interface Post extends Entity {
  readonly userId: number;
  title: string;
  body: string;
}

export interface Album extends Entity {
  readonly userId: number;
  title: string;
}

// ===== Результат операції =====

export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

// Усі причини, з яких запит може не вдатися
export type ApiError =
  | { kind: 'aborted' }
  | { kind: 'timeout' }
  | { kind: 'network' }
  | { kind: 'http'; status: number }
  | { kind: 'parse' } // тіло відповіді – не JSON
  | { kind: 'structure' }; // JSON коректний, але не тієї форми

// ===== Стан списку: дискриміноване об'єднання =====

export type ListState =
  | { status: 'loading'; message: string }
  | { status: 'ready'; users: readonly UserCard[]; hasMore: boolean }
  | { status: 'empty' }
  | { status: 'error'; message: string };

// ===== Похідні типи =====

// скорочене подання для картки списку
export type UserCard = Pick<User, 'id' | 'name' | 'email' | 'address' | 'company'>;

// форма створення публікації: id призначає сервер
export type NewPost = Omit<Post, 'id'>;

export interface UserFilters {
  query: string;
  city: string;
  company: string;
}

// параметри запиту: будь-який фільтр можна не вказувати
export type UsersQuery = Partial<UserFilters> & { page: number; path?: string };

// дані для блоку подробиць змінювати не можна
export type UserDetails = Readonly<{ user: User; posts: Post[]; albums: Album[] }>;

export interface UsersCache {
  readonly savedAt: number;
  users: UserCard[];
}
