// js/strict-on.js – ситуації зі строгим режимом
(function () {
  "use strict";

  const output = document.querySelector("[data-log='on']");

  const check = (label, fn) => {
    let text;
    try {
      text = String(fn());
    } catch (error) {
      text = `${error.name}: ${error.message}`;
    }
    console.log("[strict]", label, "→", text);
    const li = document.createElement("li");
    li.className = "log__item";
    li.textContent = `${label} → ${text}`;
    output.append(li);
  };

  // --- помилки виконання ---
  check("неоголошена змінна", () => { undeclared = 1; return undeclared; });
  check("this у функції", function () { return String(this); });
  const frozen = Object.freeze({ a: 1 });
  check("заморожений об'єкт", () => { frozen.a = 2; return frozen.a; });
  check("delete Object.prototype", () => delete Object.prototype);

  // --- помилки розбору: рядок компілюється під час виконання, тому виняток можна перехопити ---
  check("інструкція with", () => new Function('"use strict"; with (Math) return PI;')());
  check("літерал 010", () => new Function('"use strict"; return 010;')());
  check("однакові параметри", () => new Function("a", "a", '"use strict"; return a;')(1, 2));
})();
