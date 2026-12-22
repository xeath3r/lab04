// dom.ts – типізована робота з DOM

// Знаходить елемент і перевіряє його клас: null чи інший тег – одразу зрозуміла помилка
export function getElement<T extends Element>(selector: string, type: new () => T): T {
  const element = document.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error(`Елемент ${selector} не знайдено або він має інший тип`);
  }
  return element;
}

// Тип результату залежить від тегу: createElement('button') – HTMLButtonElement
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text; // дані сервера – лише textContent
  return element;
}
