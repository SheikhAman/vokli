/**
 * Placeholders in snippet text.
 * Built-ins are filled automatically at copy time: {{date}}, {{time}}, {{datetime}}, {{weekday}}, {{year}}.
 * Any other {{name}} is a custom field the user fills in before copying.
 */
const PLACEHOLDER_PATTERN = /\{\{\s*([A-Za-z][A-Za-z0-9 _-]{0,29}?)\s*\}\}/g;

const BUILT_IN_NAMES = ['date', 'time', 'datetime', 'weekday', 'year'] as const;

function isBuiltIn(name: string): boolean {
  return (BUILT_IN_NAMES as readonly string[]).includes(name.toLocaleLowerCase());
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function builtInValue(name: string, now: Date): string {
  const date = `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  switch (name.toLocaleLowerCase()) {
    case 'date':
      return date;
    case 'time':
      return time;
    case 'datetime':
      return `${date} ${time}`;
    case 'weekday':
      return now.toLocaleDateString('en-US', { weekday: 'long' });
    default:
      return String(now.getFullYear());
  }
}

/** Custom field names in order of first appearance (built-ins excluded, case-insensitive unique). */
export function findCustomFields(text: string): string[] {
  const seen = new Set<string>();
  const fields: string[] = [];
  for (const match of text.matchAll(PLACEHOLDER_PATTERN)) {
    const name = (match[1] ?? '').trim();
    const key = name.toLocaleLowerCase();
    if (name !== '' && !isBuiltIn(name) && !seen.has(key)) {
      seen.add(key);
      fields.push(name);
    }
  }
  return fields;
}

/** Replaces built-ins with current values and custom fields with the supplied values. */
export function applyTemplate(
  text: string,
  values: Readonly<Record<string, string>> = {},
  now: Date = new Date(),
): string {
  const lowerValues = new Map(
    Object.entries(values).map(([key, value]) => [key.toLocaleLowerCase(), value]),
  );
  return text.replace(PLACEHOLDER_PATTERN, (whole, rawName: string) => {
    const name = rawName.trim();
    if (isBuiltIn(name)) {
      return builtInValue(name, now);
    }
    return lowerValues.get(name.toLocaleLowerCase()) ?? whole;
  });
}
