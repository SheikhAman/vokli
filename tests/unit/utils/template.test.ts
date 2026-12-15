import { describe, expect, it } from 'vitest';
import { applyTemplate, findCustomFields } from '../../../src/utils/template';

const now = new Date(2026, 11, 5, 9, 7); // 5 Dec 2026, 09:07 local, a Saturday

describe('findCustomFields', () => {
  it('lists custom fields once, in order, ignoring built-ins', () => {
    expect(findCustomFields('Hi {{name}}, today is {{date}}. Bye {{Name}} {{ company }}')).toEqual([
      'name',
      'company',
    ]);
  });

  it('ignores malformed placeholders', () => {
    expect(findCustomFields('{{ }} {{1abc}} {name} {{a}')).toEqual([]);
  });
});

describe('applyTemplate', () => {
  it('fills built-in placeholders from the supplied time', () => {
    expect(applyTemplate('{{date}} {{time}} {{datetime}} {{year}} {{weekday}}', {}, now)).toBe(
      '2026-12-05 09:07 2026-12-05 09:07 2026 Saturday',
    );
  });

  it('is case-insensitive for built-ins and fields', () => {
    expect(applyTemplate('{{DATE}} {{ Name }}', { name: 'Ana' }, now)).toBe('2026-12-05 Ana');
  });

  it('keeps unknown fields that have no value', () => {
    expect(applyTemplate('Hello {{name}}', {}, now)).toBe('Hello {{name}}');
  });

  it('does not re-expand placeholders inside supplied values', () => {
    expect(applyTemplate('{{a}}', { a: '{{date}}' }, now)).toBe('{{date}}');
  });

  it('leaves text without placeholders unchanged', () => {
    expect(applyTemplate('plain $& text', {}, now)).toBe('plain $& text');
  });
});
