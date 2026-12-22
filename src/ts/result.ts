// result.ts – результат операції та помилки API
import type { ApiError, Result } from '@/ts/types';

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });

export const fail = <E>(error: E): Result<never, E> => ({ ok: false, error });

// Зрозуміле повідомлення для користувача
export function describeApiError(error: ApiError): string {
  switch (error.kind) {
    case 'aborted':
      return 'Запит скасовано.';
    case 'timeout':
      return 'Перевищено час очікування: сервер не відповів за 5 секунд.';
    case 'network':
      return "Немає зв'язку із сервером. Перевірте підключення до мережі.";
    case 'http':
      return `Сервер повернув помилку. Код стану: ${error.status}.`;
    case 'parse':
      return 'Сервер повернув некоректний JSON';
    case 'structure':
      return 'Сервер повернув дані неочікуваної структури.';
    default: {
      const exhaustive: never = error; // забутий варіант стане помилкою компіляції
      return exhaustive;
    }
  }
}

// Потрібен там, де проміс має відхилятися: Promise.all та allSettled
export class ApiFailure extends Error {
  override name = 'ApiFailure';

  constructor(public readonly reason: ApiError) {
    super(reason.kind === 'http' ? `HTTP ${reason.status}` : describeApiError(reason));
  }
}

export const unwrap = <T>(result: Result<T, ApiError>): T => {
  if (!result.ok) throw new ApiFailure(result.error);
  return result.value;
};
