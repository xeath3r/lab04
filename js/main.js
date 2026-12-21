// js/main.js – точка входу, підключається останнім
(function (App) {
  "use strict";

  // Стан застосунку
  const state = {
    items: App.storage.load(), // відновлення під час завантаження
    filter: "all",             // all | active | done
    query: "",
    sort: "new",               // new | title | priority
    editingId: null,           // id справи в режимі редагування
  };

  // старі записи без дати створення
  state.items.forEach((item, index) => {
    if (typeof item.createdAt !== "number") item.createdAt = index;
  });

  App.render.list(state);
  App.events.bind(state);
})(window.App);
