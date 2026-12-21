// Your custom Find
(function (App) {
  "use strict";
  const { check, done } = App.tasks;

  const find = (arr, fn) => {
    for (let i = 0; i < arr.length; i++) {
      if (fn(arr[i], i, arr)) return arr[i];
    }
    return undefined;
  };

  const users = [
    { id: 1, name: "Олена", age: 19 },
    { id: 2, name: "Максим", age: 22 },
    { id: 3, name: "Ірина", age: 25 },
  ];
  const isAdult = (user) => user.age > 20;

  const find01 = users.find(isAdult);   // вбудований find
  const find02 = find(users, isAdult);  // власна реалізація

  check(find01 === find02, "find: збіг із Array.prototype.find (той самий об'єкт)");
  check(find02.id === 2, "find: повертає перший відповідний елемент");
  check(find(users, (user) => user.age > 100) === undefined, "find: немає збігу – undefined");
  check(find([], isAdult) === undefined, "find: порожній масив – undefined");

  check(users.length === 3 && users[0].name === "Олена", "find: вхідний масив не змінено");

  done("custom find");
})(window.App);
