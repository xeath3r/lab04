// Навмисні помилки для звіту. Перевірка: npm run typecheck:errors
// До застосунку цей файл не входить.
import type { ListState, User } from '@/ts/types';

// 1. Властивості з такою назвою немає (правильно: user.address.city)
export const cityOf = (user: User): string => user.city;

// 2. Пропущено перевірку: website – необов'язкова властивість
export const siteOf = (user: User): string => user.website.toUpperCase();

// 3. Неповний розбір об'єднання: забуто стан 'error'
export function label(state: ListState): string {
  switch (state.status) {
    case 'loading':
      return state.message;
    case 'ready':
      return `Знайдено: ${state.users.length}`;
    case 'empty':
      return 'Порожньо';
    default: {
      const exhaustive: never = state;
      return exhaustive;
    }
  }
}
