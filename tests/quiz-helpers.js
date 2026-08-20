import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const indexHtmlUrl = new URL('../index.html', import.meta.url);

export function createQuizWindow({ random = () => Math.random() } = {}) {
  const html = readFileSync(indexHtmlUrl, 'utf8');
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: indexHtmlUrl.href,
    beforeParse(window) {
      window.Math.random = random;
      window.scrollTo = () => {};
    }
  });

  for (const name of [
    'allStatements',
    'typeInfo',
    'checkedItems',
    'randomizedStatements'
  ]) {
    Object.defineProperty(dom.window, name, {
      configurable: true,
      get: () => dom.window.eval(name)
    });
  }

  return dom.window;
}

export function statementIndicesForType(window, type, count) {
  return window.randomizedStatements
    .map((statement, index) => statement.type === type ? index : null)
    .filter(index => index !== null)
    .slice(0, count);
}

export function checkItems(window, indices) {
  indices.forEach(index => {
    window.document.querySelector(`[data-index="${index}"]`).click();
  });
}
