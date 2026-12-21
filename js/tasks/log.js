// js/tasks/log.js – спільна функція перевірки для всіх задач:
// викликає console.assert і дублює результат на сторінці
(function (App) {
  "use strict";

  let failed = 0;

  const check = (condition, message) => {
    console.assert(condition, message);
    if (!condition) failed++;
    const list = document.querySelector("[data-log='tasks']");
    const li = document.createElement("li");
    li.className = condition ? "log__item" : "log__item log__item--fail";
    li.textContent = `${condition ? "✔" : "✘"} ${message}`;
    list.append(li);
  };

  const done = (taskName) => {
    console.log(`${taskName}: перевірки завершено`);
  };

  App.tasks = { check, done, get failed() { return failed; } };
})(window.App = window.App || {});
