// js/render.js – формування розмітки списку (лише createElement, append, textContent)
(function (App) {
  "use strict";

  const listEl = document.querySelector(".todo__list");
  const emptyEl = document.querySelector(".todo__empty");

  // Допоміжна функція: створити кнопку
  const createButton = (text, className) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `button button--small ${className}`;
    button.textContent = text;
    return button;
  };

  // Один елемент списку
  const createItem = (item, isEditing) => {
    const li = document.createElement("li");
    li.className = "todo__item";
    li.dataset.id = item.id; // ідентифікатор в атрибуті data-id
    if (item.done) li.classList.add("todo__item--done");

    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.className = "todo__toggle";
    toggle.checked = item.done;
    toggle.setAttribute("aria-label", `Позначити виконаною: ${item.title}`);
    li.append(toggle);

    if (isEditing) {
      // режим редагування на місці
      const input = document.createElement("input");
      input.type = "text";
      input.className = "form__input todo__edit-input";
      input.value = item.title;
      input.minLength = 3;
      input.maxLength = 80;
      input.required = true;
      input.setAttribute("aria-label", "Нова назва справи");
      li.append(
        input,
        createButton("Зберегти", "todo__save"),
        createButton("Скасувати", "button--light todo__cancel")
      );
    } else {
      const title = document.createElement("span");
      title.className = "todo__title";
      title.textContent = item.title; // дані користувача – лише через textContent

      const priority = document.createElement("span");
      priority.className = "todo__priority";
      priority.textContent = `Пріоритет: ${item.priority}`;

      li.append(
        title,
        priority,
        createButton("Редагувати", "button--light todo__edit"),
        createButton("Видалити", "button--danger todo__remove")
      );
    }
    return li;
  };

  // Відбір і впорядкування: filter, sort на копії масиву, map
  const getVisible = (state) => {
    const query = state.query.trim().toLowerCase();

    const filtered = state.items
      .filter((item) =>
        state.filter === "all" ||
        (state.filter === "done" ? item.done : !item.done))
      .filter((item) => item.title.toLowerCase().includes(query));

    const comparators = {
      new: (a, b) => b.createdAt - a.createdAt,
      title: (a, b) => a.title.localeCompare(b.title, "uk"),
      priority: (a, b) => b.priority - a.priority,
    };
    return [...filtered].sort(comparators[state.sort]);
  };

  const updateStats = (state, shown) => {
    const done = state.items.filter((item) => item.done).length;
    const values = {
      total: state.items.length,
      active: state.items.length - done,
      done,
      shown,
    };
    document.querySelectorAll("[data-stat]").forEach((el) => {
      el.textContent = values[el.dataset.stat];
    });
  };

  // Перемалювати весь список
  const list = (state) => {
    const visible = getVisible(state);
    const fragment = document.createDocumentFragment();
    visible
      .map((item) => createItem(item, item.id === state.editingId))
      .forEach((li) => fragment.append(li));

    listEl.replaceChildren(fragment);
    emptyEl.hidden = visible.length > 0;
    updateStats(state, visible.length);

    // фокус у поле редагування
    const editInput = listEl.querySelector(".todo__edit-input");
    if (editInput) editInput.focus();
  };

  App.render = { list };
})(window.App = window.App || {});
