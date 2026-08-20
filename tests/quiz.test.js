import { afterEach, describe, expect, it } from 'vitest';
import {
  checkItems,
  createQuizWindow,
  statementIndicesForType
} from './quiz-helpers.js';

const types = ['Replayer', 'Anticipator', 'Perceiver', 'Looper'];

let window;

afterEach(() => {
  window?.close();
  window = undefined;
});

describe('quiz data', () => {
  it('contains complete, unique statement and type data', () => {
    window = createQuizWindow({ random: () => 0.5 });

    expect(window.allStatements).toHaveLength(40);
    expect(new Set(window.allStatements.map(statement => statement.text)).size)
      .toBe(40);

    const statementsByType = window.allStatements.reduce((groups, statement) => {
      (groups[statement.type] ??= []).push(statement);
      return groups;
    }, {});
    expect(Object.keys(statementsByType).sort()).toEqual([...types].sort());
    types.forEach(type => {
      expect(statementsByType[type]).toHaveLength(10);
      expect(window.typeInfo[type]).toEqual(expect.objectContaining({
        name: expect.any(String),
        image: expect.any(String),
        description: expect.any(String)
      }));
    });

    expect(window.allStatements.every(statement => statement.type in window.typeInfo))
      .toBe(true);
  });
});

describe('shuffleArray', () => {
  it('returns a shuffled copy without changing the input', () => {
    window = createQuizWindow({ random: () => 0.5 });
    const input = ['a', 'b', 'c', 'd'];

    const shuffled = window.shuffleArray(input);

    expect(shuffled).toEqual(['a', 'd', 'b', 'c']);
    expect(shuffled).not.toBe(input);
    expect(input).toEqual(['a', 'b', 'c', 'd']);
    expect([...shuffled].sort()).toEqual([...input].sort());
  });
});

describe('checklist rendering and interaction', () => {
  it('renders both checklist pages from the randomized statements', () => {
    window = createQuizWindow({ random: () => 0.5 });
    const firstPageItems = [...window.document.querySelectorAll('#checklist1 .checkbox-container')];
    const secondPageItems = [...window.document.querySelectorAll('#checklist2 .checkbox-container')];
    const renderedItems = [...firstPageItems, ...secondPageItems];

    expect(firstPageItems).toHaveLength(20);
    expect(secondPageItems).toHaveLength(20);
    expect(firstPageItems.map(item => Number(item.dataset.index)))
      .toEqual([...Array(20).keys()]);
    expect(secondPageItems.map(item => Number(item.dataset.index)))
      .toEqual([...Array(20).keys()].map(index => index + 20));
    expect(renderedItems.map(item => item.querySelector('span').textContent))
      .toEqual(window.randomizedStatements.map(statement => statement.text));
  });

  it('toggles a rendered item and tracks its index', () => {
    window = createQuizWindow({ random: () => 0.5 });
    const item = window.document.querySelector('[data-index="0"]');

    item.click();
    expect(item.classList.contains('checked')).toBe(true);
    expect(window.checkedItems.has(0)).toBe(true);

    item.click();
    expect(item.classList.contains('checked')).toBe(false);
    expect(window.checkedItems.has(0)).toBe(false);
  });
});

describe('page navigation and results', () => {
  it('activates exactly one page and renders results when entering page 3', () => {
    window = createQuizWindow({ random: () => 0.5 });

    window.goToPage(2);
    expect([...window.document.querySelectorAll('.page.active')].map(page => page.id))
      .toEqual(['page2']);

    window.goToPage(3);
    expect(window.document.querySelectorAll('.page.active')).toHaveLength(1);
    expect(window.document.querySelector('#page3').classList.contains('active'))
      .toBe(true);
    expect(window.document.querySelectorAll('#breakdown > div')).toHaveLength(4);
  });
});

describe('updateResults scoring', () => {
  it('renders one dominant type for a single highest score', () => {
    window = createQuizWindow({ random: () => 0.5 });
    checkItems(window, statementIndicesForType(window, 'Replayer', 2));

    window.updateResults();

    expect([...window.document.querySelectorAll('#dominant-results h3')].map(node => node.textContent))
      .toEqual(['The Replayer']);
  });

  it('renders every type tied for the highest score', () => {
    window = createQuizWindow({ random: () => 0.5 });
    checkItems(window, [
      ...statementIndicesForType(window, 'Replayer', 2),
      ...statementIndicesForType(window, 'Anticipator', 2)
    ]);

    window.updateResults();

    expect([...window.document.querySelectorAll('#dominant-results h3')].map(node => node.textContent))
      .toEqual(['The Replayer', 'The Anticipator']);
  });

  it('renders no dominant type when nothing is checked', () => {
    window = createQuizWindow({ random: () => 0.5 });

    window.updateResults();

    expect(window.document.querySelector('#dominant-results').children).toHaveLength(0);
  });

  it('renders all breakdown counts and percentage widths, including zeroes', () => {
    window = createQuizWindow({ random: () => 0.5 });
    checkItems(window, [
      ...statementIndicesForType(window, 'Replayer', 3),
      ...statementIndicesForType(window, 'Perceiver', 1)
    ]);

    window.updateResults();

    const rows = [...window.document.querySelectorAll('#breakdown > div')];
    expect(rows).toHaveLength(4);
    expect(rows.map(row => ({
      type: row.querySelector('.text-zinc-400').textContent,
      count: row.querySelector('.text-zinc-500').textContent,
      width: row.querySelector('.result-progress').style.width
    }))).toEqual([
      { type: 'Replayer', count: '3/10', width: '30%' },
      { type: 'Anticipator', count: '0/10', width: '0%' },
      { type: 'Perceiver', count: '1/10', width: '10%' },
      { type: 'Looper', count: '0/10', width: '0%' }
    ]);
  });
});

describe('restartChecklist', () => {
  it('clears state, visual selections, and stale results before returning to page 1', () => {
    window = createQuizWindow({ random: () => 0.5 });
    const selectedIndices = [
      ...statementIndicesForType(window, 'Replayer', 2),
      ...statementIndicesForType(window, 'Looper', 1)
    ];
    checkItems(window, selectedIndices);
    window.goToPage(3);

    window.restartChecklist();

    expect(window.checkedItems.size).toBe(0);
    expect([...window.document.querySelectorAll('.checkbox-container.checked')])
      .toHaveLength(0);
    expect([...window.document.querySelectorAll('.page.active')].map(page => page.id))
      .toEqual(['page1']);

    window.updateResults();
    expect(window.document.querySelector('#dominant-results').children).toHaveLength(0);
    expect([...window.document.querySelectorAll('#breakdown .text-zinc-500')].map(node => node.textContent))
      .toEqual(['0/10', '0/10', '0/10', '0/10']);
  });
});
