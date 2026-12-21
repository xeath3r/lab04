// js/storage.js – робота зі сховищем localStorage
(function (App) {
  "use strict";

  const KEY = "todo-items"; // приватна константа файлу

  // Перевірка, що об'єкт має правильну форму справи
  const isValidItem = (item) =>
    item !== null &&
    typeof item === "object" &&
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.done === "boolean" &&
    Number.isInteger(item.priority);

  // Читання: порожнє або пошкоджене сховище дає порожній масив
  const load = () => {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (!Array.isArray(data)) return [];
      return data.filter(isValidItem);
    } catch (error) {
      console.warn("Сховище пошкоджене, починаємо з порожнього списку:", error.message);
      return [];
    }
  };

  const save = (items) => localStorage.setItem(KEY, JSON.stringify(items));

  const clear = () => localStorage.removeItem(KEY);

  App.storage = { load, save, clear }; // явний експорт у простір імен
})(window.App = window.App || {});
