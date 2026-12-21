// js/strict-off.js – той самий код без жодної директиви (нестрогий режим)
(function () {
  const output = document.querySelector("[data-log='off']");

  const check = (label, fn) => {
    let text;
    try {
      text = String(fn());
    } catch (error) {
      text = `${error.name}: ${error.message}`;
    }
    console.log("[sloppy]", label, "→", text);
    const li = document.createElement("li");
    li.className = "log__item";
    li.textContent = `${label} → ${text}`;
    output.append(li);
  };

  // --- помилки виконання (тут збою немає – діє «тиха» поведінка) ---
  check("неоголошена змінна", () => { undeclared = 1; return undeclared; });
  check("this у функції", function () { return String(this); });
  const frozen = Object.freeze({ a: 1 });
  check("заморожений об'єкт", () => { frozen.a = 2; return frozen.a; });
  check("delete Object.prototype", () => delete Object.prototype);

  // --- ті самі конструкції без директиви розбираються без помилок ---
  check("інструкція with", () => new Function("with (Math) return PI;")());
  check("літерал 010", () => new Function("return 010;")());
  check("однакові параметри", () => new Function("a", "a", "return a;")(1, 2));
})();
