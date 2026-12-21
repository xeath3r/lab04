// Your custom Reduce
(function (App) {
  "use strict";
  const { check, done } = App.tasks;

  // Якщо початкове значення не передано – береться перший елемент
  const reduce = (arr, fn, ...init) => {
    let start = 0;
    let retValue;
    if (init.length > 0) {
      retValue = init[0];
    } else {
      if (arr.length === 0) throw new TypeError("Reduce of empty array with no initial value");
      retValue = arr[0];
      start = 1;
    }
    for (let i = start; i < arr.length; i++) {
      retValue = fn(retValue, arr[i], i, arr);
    }
    return retValue;
  };

  const arr = [1, 2, 3, 4];
  const sum = (accumulator, val) => accumulator + val;

  const sum01 = arr.reduce(sum, 0);   // вбудований reduce
  const sum02 = reduce(arr, sum, 0);  // власна реалізація
  check(sum01 === sum02, "reduce: збіг із вбудованим методом (з початковим значенням)");

  check(arr.reduce(sum) === reduce(arr, sum), "reduce: збіг із вбудованим методом (без початкового значення)");
  check(reduce([], sum, 10) === 10, "reduce: порожній масив з початковим значенням повертає його");
  check(reduce([7], sum) === 7, "reduce: один елемент без початкового значення");

  let errorName = "";
  try {
    reduce([], sum);
  } catch (error) {
    errorName = error.name;
  }
  check(errorName === "TypeError", "reduce: порожній масив без початкового значення – TypeError, як у вбудованому");

  check(JSON.stringify(arr) === JSON.stringify([1, 2, 3, 4]), "reduce: вхідний масив не змінено");

  done("custom reduce");
})(window.App);
