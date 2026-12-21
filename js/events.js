// js/events.js – обробники подій
(function (App) {
  "use strict";

  // Власна функція debounce: обробник виконується після паузи delay мс
  const debounce = (fn, delay) => {
    let timerId; // спільна для всіх викликів обгортки (замикання)
    return (...args) => {
      clearTimeout(timerId);
      timerId = setTimeout(() => fn(...args), delay);
    };
  };

  // Показати / прибрати помилку біля поля
  const showError = (input, message) => {
    const error = document.getElementById(`${input.id}-error`);
    input.setCustomValidity(message);
    if (message) {
      input.setAttribute("aria-invalid", "true");
      error.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      error.textContent = "";
    }
  };

  // Перевірка назви: обов'язковість, мінімальна довжина, формат
  const checkTitle = (input) => {
    input.setCustomValidity(""); // спершу скидаємо власну помилку
    const { validity } = input;
    if (validity.valueMissing || input.value.trim() === "") return "Введіть назву справи";
    if (input.value.trim().length < 3) return "Назва має містити щонайменше 3 символи";
    if (!/[a-zA-Zа-яА-ЯґҐєЄіІїЇ]/.test(input.value)) return "Назва має містити хоча б одну літеру";
    return "";
  };

  // Перевірка пріоритету: обов'язковість і формат числа 1–5
  const checkPriority = (input) => {
    input.setCustomValidity("");
    const { validity } = input;
    if (validity.valueMissing || validity.badInput) return "Введіть число від 1 до 5";
    if (validity.rangeUnderflow || validity.rangeOverflow) return "Пріоритет – від 1 до 5";
    if (validity.stepMismatch) return "Пріоритет має бути цілим числом";
    return "";
  };

  // Унікальний ідентифікатор (із запасним варіантом для старих браузерів)
  const createId = () =>
    window.crypto && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const bind = (state) => {
    const form = document.forms.todo;
    const list = document.querySelector(".todo__list");
    const { title, priority } = form.elements;

    // Зберегти й перемалювати після кожної зміни
    const commit = () => {
      App.storage.save(state.items);
      App.render.list(state);
    };

    const findItem = (li) => state.items.find((item) => item.id === li.dataset.id);

    const saveEdit = (li) => {
      const input = li.querySelector(".todo__edit-input");
      const value = input.value.trim();
      if (value.length < 3) {
        input.setCustomValidity("Назва має містити щонайменше 3 символи");
        input.reportValidity();
        return;
      }
      findItem(li).title = value;
      state.editingId = null;
      commit();
    };

    // --- Додавання через форму з валідацією ---
    form.addEventListener("submit", (event) => {
      event.preventDefault(); // сторінка не перезавантажується

      const titleMessage = checkTitle(title);
      const priorityMessage = checkPriority(priority);
      showError(title, titleMessage);
      showError(priority, priorityMessage);

      if (titleMessage) { title.focus(); return; }
      if (priorityMessage) { priority.focus(); return; }

      state.items.push({
        id: createId(),
        title: title.value.trim(),
        priority: Number(priority.value),
        done: false,
        createdAt: Date.now(),
      });
      commit();
      form.reset();
      title.focus();
    });

    // прибирати помилку, щойно користувач виправив поле
    title.addEventListener("input", () => {
      if (title.hasAttribute("aria-invalid")) showError(title, checkTitle(title));
    });
    priority.addEventListener("input", () => {
      if (priority.hasAttribute("aria-invalid")) showError(priority, checkPriority(priority));
    });

    // --- Делегування: один обробник click на всьому списку ---
    list.addEventListener("click", (event) => {
      const li = event.target.closest(".todo__item");
      if (!li || !list.contains(li)) return;

      if (event.target.matches(".todo__toggle")) {
        const item = findItem(li);
        item.done = !item.done;
        commit();
      } else if (event.target.matches(".todo__remove")) {
        state.items = state.items.filter((item) => item.id !== li.dataset.id);
        commit();
      } else if (event.target.matches(".todo__edit")) {
        state.editingId = li.dataset.id;
        App.render.list(state);
      } else if (event.target.matches(".todo__save")) {
        saveEdit(li);
      } else if (event.target.matches(".todo__cancel")) {
        state.editingId = null;
        App.render.list(state);
      }
    });

    // Enter – зберегти, Escape – скасувати (теж делегуванням)
    list.addEventListener("keydown", (event) => {
      if (!event.target.matches(".todo__edit-input")) return;
      const li = event.target.closest(".todo__item");
      if (event.key === "Enter") saveEdit(li);
      if (event.key === "Escape") {
        state.editingId = null;
        App.render.list(state);
      }
    });

    // --- Пошук з debounce, фільтр і впорядкування ---
    document.querySelector("#search").addEventListener("input", debounce((event) => {
      state.query = event.target.value;
      App.render.list(state);
    }, 300));

    document.querySelector("#filter").addEventListener("change", (event) => {
      state.filter = event.target.value;
      App.render.list(state);
    });

    document.querySelector("#sort").addEventListener("change", (event) => {
      state.sort = event.target.value;
      App.render.list(state);
    });

    // --- Повне очищення сховища ---
    document.querySelector("[data-action='clear']").addEventListener("click", () => {
      if (!confirm("Видалити всі справи?")) return;
      App.storage.clear();
      state.items = [];
      state.editingId = null;
      App.render.list(state);
    });
  };

  App.events = { bind, debounce };
})(window.App = window.App || {});
