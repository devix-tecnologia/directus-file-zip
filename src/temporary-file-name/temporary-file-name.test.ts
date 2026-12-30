import { describe, expect, test } from 'vitest';
import { toTemporaryFileName, toUniqueFileName } from './index.js';

describe('toTemporaryFileName', () => {
  test.each([
    ['nota.pdf', 'nota.pdf'],
    ['../../nota.pdf', 'nota.pdf'],
    ['/etc/nota.pdf', 'nota.pdf'],
    ['..\\pasta\\nota.pdf', 'nota.pdf'],
    ['nota\0.pdf', 'nota.pdf'],
    ['.env', '.env'],
    ['..', 'file'],
    ['', 'file'],
    [null, 'file'],
    [undefined, 'file'],
  ])('reduz %j a %j', (filename, expected) => {
    expect(toTemporaryFileName(filename)).toBe(expected);
  });
});

describe('toUniqueFileName', () => {
  test('numera os nomes repetidos, sem diferenciar maiúsculas nem forma do acento', () => {
    const usedNames = new Set<string>();
    const names = ['ação.pdf', 'AÇÃO.pdf', 'ação.pdf'.normalize('NFD'), 'outra.pdf'].map(
      (name) => toUniqueFileName(name, usedNames).normalize('NFC'),
    );
    expect(names).toEqual(['ação.pdf', 'AÇÃO (2).pdf', 'ação (3).pdf', 'outra.pdf']);
  });

  test('numera antes da extensão e respeita o nome já numerado', () => {
    const usedNames = new Set<string>();
    const names = ['nota (2).pdf', 'nota.pdf', 'nota.pdf', 'LEIAME', 'LEIAME'].map(
      (name) => toUniqueFileName(name, usedNames),
    );
    expect(names).toEqual([
      'nota (2).pdf',
      'nota.pdf',
      'nota (3).pdf',
      'LEIAME',
      'LEIAME (2)',
    ]);
  });
});
