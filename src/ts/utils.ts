// js/utils.js – допоміжні функції з ЛР3, оформлені як модуль

// debounce з ЛР3 (js/events.js): обробник виконується після паузи delay мс
export const debounce = (fn, delay) => {
  let timerId; // спільна для всіх викликів обгортки (замикання)
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
};

// Захищене читання з ЛР3 (js/storage.js), узагальнене для будь-якого ключа:
// порожнє, пошкоджене або чуже за формою сховище дає null
export const readStorage = (key, isValid) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null');
    return isValid(data) ? data : null;
  } catch (error) {
    console.warn('Сховище пошкоджене, дані пропущено:', error.message);
    return null;
  }
};

// Запис теж може не вдатися (сховище переповнене або заборонене)
export const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Не вдалося записати у сховище:', error.message);
  }
};
