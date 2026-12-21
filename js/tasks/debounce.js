// Your custom Debounce (додаткова задача)
(function (App) {
  "use strict";
  const { check, done } = App.tasks;

  const debounce = (fn, delay) => {
    let timerId;
    return (...args) => {
      clearTimeout(timerId);
      timerId = setTimeout(() => fn(...args), delay);
    };
  };

  let calls = 0;
  let lastArg = null;
  const handler = (value) => { calls++; lastArg = value; };
  const debounced = debounce(handler, 100);

  // п'ять викликів поспіль – обробник має виконатися один раз, з останнім аргументом
  debounced(1);
  debounced(2);
  debounced(3);
  debounced(4);
  debounced(5);

  check(calls === 0, "debounce: одразу після серії викликів обробник ще не виконувався");

  setTimeout(() => {
    check(calls === 1, "debounce: після паузи обробник виконано рівно 1 раз");
    check(lastArg === 5, "debounce: обробник отримав аргумент останнього виклику");
    done("custom debounce");
  }, 300);
})(window.App);
