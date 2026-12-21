// Your custom Flat
(function (App) {
  "use strict";
  const { check, done } = App.tasks;

  const flat = (arr, depth = 1) => {
    const result = [];
    for (let i = 0; i < arr.length; i++) {
      if (Array.isArray(arr[i]) && depth > 0) {
        result.push(...flat(arr[i], depth - 1)); // рекурсивно на глибину depth - 1
      } else {
        result.push(arr[i]);
      }
    }
    return result;
  };

  const arr = [1, [2, [3, [4, [5]]]], 6];
  const before = JSON.stringify(arr);

  check(JSON.stringify(arr.flat(1)) === JSON.stringify(flat(arr, 1)), "flat: збіг із вбудованим flat для глибини 1");
  check(JSON.stringify(arr.flat(2)) === JSON.stringify(flat(arr, 2)), "flat: збіг із вбудованим flat для глибини 2");
  check(JSON.stringify(arr.flat(Infinity)) === JSON.stringify(flat(arr, Infinity)), "flat: збіг із вбудованим flat для глибини Infinity");
  check(JSON.stringify(arr.flat()) === JSON.stringify(flat(arr)), "flat: глибина за замовчуванням – 1");
  check(flat([]).length === 0, "flat: порожній масив дає порожній масив");

  check(JSON.stringify(arr) === before, "flat: вихідна структура не змінена");

  done("custom flat");
})(window.App);
