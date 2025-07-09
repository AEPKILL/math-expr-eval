export const BINARY_OPERATORS = {
  '|': 8,
  '^': 9,
  '&': 10,
  '<<': 12,
  '>>': 12,
  '>>>': 12,
  '+': 13,
  '-': 13,
  '*': 14,
  '/': 14,
  '%': 14,
} as const;

export function getBinaryOperatorPrecedence(op: string): number {
  return (BINARY_OPERATORS as Record<string, number>)[op] || 0;
}
