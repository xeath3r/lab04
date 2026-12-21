// Your custom Filter
(function (App) {
  "use strict";
  const { check, done } = App.tasks;

  const filter = (arr, fn) => {
    const result = [];
    for (let i = 0; i < arr.length; i++) {
      if (fn(arr[i], i, arr)) result.push(arr[i]);
    }
    return result;
  };

  const arr = [5, 12, 8, 130, 44];
  const isBig = (val) => val > 10;

  const filter01 = arr.filter(isBig);   // вбудований filter
  const filter02 = filter(arr, isBig);  // власна реалізація

  check(JSON.stringify(filter01) === JSON.stringify(filter02), "filter: результат збігається з Array.prototype.filter");
  check(filter02 !== arr, "filter: повертає новий масив");
  check(filter(arr, (val) => val > 1000).length === 0, "filter: жоден елемент не підходить – порожній масив");
  check(JSON.stringify(filter(arr, () => true)) === JSON.stringify(arr), "filter: підходять усі – копія всіх елементів");
  check(filter([], isBig).length === 0, "filter: порожній масив дає порожній масив");

  check(JSON.stringify(arr) === JSON.stringify([5, 12, 8, 130, 44]), "filter: вхідний масив не змінено");

  done("custom filter");
})(window.App);
