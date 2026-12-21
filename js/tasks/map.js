// Your custom Map
(function (App) {
  "use strict";
  const { check, done } = App.tasks;

  const map = (arr, fn) => {
    const result = [];
    for (let i = 0; i < arr.length; i++) {
      result.push(fn(arr[i], i, arr));
    }
    return result;
  };

  const arr = [1, 2, 3, 4];
  const double = (val) => val * 2;

  const map01 = arr.map(double);     // вбудований map
  const map02 = map(arr, double);    // власна реалізація

  check(JSON.stringify(map01) === JSON.stringify(map02), "map: результат збігається з Array.prototype.map");
  check(map02.length === arr.length, "map: довжина нового масиву така сама");
  check(map02 !== arr, "map: повертає новий масив");
  check(map([], double).length === 0, "map: порожній масив дає порожній масив");

  const withIndex = map(["a", "b", "c"], (val, i) => `${i}${val}`);
  check(JSON.stringify(withIndex) === JSON.stringify(["0a", "1b", "2c"]), "map: індекс передається у функцію");

  check(JSON.stringify(arr) === JSON.stringify([1, 2, 3, 4]), "map: вхідний масив не змінено");

  done("custom map");
})(window.App);
