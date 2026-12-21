// Your custom deepClone
(function (App) {
  "use strict";
  const { check, done } = App.tasks;

  // seen запам'ятовує вже скопійовані об'єкти – так обробляються циклічні посилання
  const deepClone = (value, seen = new WeakMap()) => {
    if (value === null || typeof value !== "object") return value; // примітиви та функції
    if (seen.has(value)) return seen.get(value);

    if (value instanceof Date) return new Date(value.getTime());

    if (value instanceof Map) {
      const copy = new Map();
      seen.set(value, copy);
      value.forEach((val, key) => copy.set(deepClone(key, seen), deepClone(val, seen)));
      return copy;
    }

    if (value instanceof Set) {
      const copy = new Set();
      seen.set(value, copy);
      value.forEach((val) => copy.add(deepClone(val, seen)));
      return copy;
    }

    const copy = Array.isArray(value) ? [] : {};
    seen.set(value, copy);
    for (const key of Object.keys(value)) {
      copy[key] = deepClone(value[key], seen);
    }
    return copy;
  };

  const source = {
    name: "Звіт",
    nested: { level: 1, list: [1, 2, { deep: true }] },
    created: new Date(2026, 11, 21),
    tags: new Map([["lab", 3]]),
    note: undefined,
  };
  const before = JSON.stringify(source);

  const clone = deepClone(source);

  check(JSON.stringify(clone) === JSON.stringify(source), "deepClone: рядкові подання оригіналу й копії рівні");
  check(clone !== source, "deepClone: clone !== source");
  check(clone.nested !== source.nested, "deepClone: clone.nested !== source.nested");
  check(clone.nested.list !== source.nested.list, "deepClone: вкладений масив теж скопійовано");

  clone.nested.level = 99;
  clone.nested.list[2].deep = false;
  check(source.nested.level === 1 && source.nested.list[2].deep === true, "deepClone: зміна копії не впливає на оригінал");
  check(JSON.stringify(source) === before, "deepClone: оригінал не змінено");

  // значення, яких JSON.stringify не розрізняє
  check(clone.created instanceof Date && clone.created !== source.created, "deepClone: Date залишається Date (нова дата)");
  check(clone.created.getTime() === source.created.getTime(), "deepClone: дата має те саме значення");
  check(clone.tags instanceof Map && clone.tags.get("lab") === 3, "deepClone: Map скопійовано з усіма ключами");
  check("note" in clone && clone.note === undefined, "deepClone: властивість зі значенням undefined збережено");

  // циклічне посилання: копія посилається сама на себе, без нескінченної рекурсії
  const cyclic = { title: "цикл" };
  cyclic.self = cyclic;
  const cyclicClone = deepClone(cyclic);
  check(cyclicClone.self === cyclicClone && cyclicClone !== cyclic, "deepClone: циклічне посилання відтворено в копії");

  // порівняння з вбудованою structuredClone()
  const etalon = structuredClone(source);
  check(etalon.created.getTime() === deepClone(source).created.getTime() &&
        etalon.tags.get("lab") === deepClone(source).tags.get("lab"),
        "deepClone: результат збігається зі structuredClone()");

  done("custom deepClone");
})(window.App);
