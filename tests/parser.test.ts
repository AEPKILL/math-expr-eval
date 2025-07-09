import { describe, expect, it } from 'vitest';
import { Parser } from '../src/parser';

describe('Parser', () => {
  describe('Literals', () => {
    it('should parse decimal integers', () => {
      const parser = new Parser('123');
      expect(parser.parse()).toEqual({
        type: 'Literal',
        raw: '123',
      });
    });

    it('should parse decimal floats', () => {
      const parser = new Parser('123.45');
      expect(parser.parse()).toEqual({
        type: 'Literal',
        raw: '123.45',
      });
    });

    it('should parse floats starting with a dot', () => {
      const parser = new Parser('.5');
      expect(parser.parse()).toEqual({
        type: 'Literal',
        raw: '.5',
      });
    });

    it('should parse hexadecimal numbers', () => {
      const parser = new Parser('0xFF');
      expect(parser.parse()).toEqual({
        type: 'Literal',
        raw: '0xFF',
      });
    });

    it('should parse octal numbers', () => {
      const parser = new Parser('0o77');
      expect(parser.parse()).toEqual({
        type: 'Literal',
        raw: '0o77',
      });
    });

    it('should parse binary numbers', () => {
      const parser = new Parser('0b1010');
      expect(parser.parse()).toEqual({
        type: 'Literal',
        raw: '0b1010',
      });
    });

    it('should parse scientific notation', () => {
      const parser = new Parser('1.23e-4');
      expect(parser.parse()).toEqual({
        type: 'Literal',
        raw: '1.23e-4',
      });
    });

    it('should parse BigInt', () => {
      const parser = new Parser('123n');
      expect(parser.parse()).toEqual({
        type: 'Literal',
        raw: '123n',
      });
    });
  });

  describe('Identifiers', () => {
    it('should parse valid identifiers', () => {
      const parser = new Parser('myVar_1$');
      expect(parser.parse()).toEqual({
        type: 'Identifier',
        name: 'myVar_1$',
      });
    });
  });

  describe('Unary Expressions', () => {
    it('should parse a positive unary expression', () => {
      const parser = new Parser('+a');
      expect(parser.parse()).toEqual({
        type: 'UnaryExpression',
        operator: '+',
        argument: {
          type: 'Identifier',
          name: 'a',
        },
      });
    });

    it('should parse a negative unary expression', () => {
      const parser = new Parser('-10');
      expect(parser.parse()).toEqual({
        type: 'UnaryExpression',
        operator: '-',
        argument: {
          type: 'Literal',
          raw: '10',
        },
      });
    });

    it('should handle chained unary operators', () => {
      const parser = new Parser('-+10');
      expect(parser.parse()).toEqual({
        type: 'UnaryExpression',
        operator: '-',
        argument: {
          type: 'UnaryExpression',
          operator: '+',
          argument: {
            type: 'Literal',
            raw: '10',
          },
        },
      });
    });

    it('should parse bitwise NOT operator', () => {
      const parser = new Parser('~a');
      expect(parser.parse()).toEqual({
        type: 'UnaryExpression',
        operator: '~',
        argument: {
          type: 'Identifier',
          name: 'a',
        },
      });
    });
  });

  describe('Binary Expressions', () => {
    it('should parse simple binary expressions', () => {
      const parser = new Parser('a + b');
      expect(parser.parse()).toEqual({
        type: 'BinaryExpression',
        left: { type: 'Identifier', name: 'a' },
        operator: '+',
        right: { type: 'Identifier', name: 'b' },
      });
    });

    it('should respect operator precedence', () => {
      const parser = new Parser('a + b * c');
      expect(parser.parse()).toEqual({
        type: 'BinaryExpression',
        left: { type: 'Identifier', name: 'a' },
        operator: '+',
        right: {
          type: 'BinaryExpression',
          left: { type: 'Identifier', name: 'b' },
          operator: '*',
          right: { type: 'Identifier', name: 'c' },
        },
      });
    });

    it('should handle parentheses to override precedence', () => {
      const parser = new Parser('(a + b) * c');
      expect(parser.parse()).toEqual({
        type: 'BinaryExpression',
        left: {
          type: 'BinaryExpression',
          left: { type: 'Identifier', name: 'a' },
          operator: '+',
          right: { type: 'Identifier', name: 'b' },
        },
        operator: '*',
        right: { type: 'Identifier', name: 'c' },
      });
    });
  });

  describe('Member and Call Expressions', () => {
    it('should parse member access with dot notation', () => {
      const parser = new Parser('a.b.c');
      expect(parser.parse()).toEqual({
        type: 'MemberExpression',
        object: {
          type: 'MemberExpression',
          object: { type: 'Identifier', name: 'a' },
          property: { type: 'Identifier', name: 'b' },
          computed: false,
          optional: false,
        },
        property: { type: 'Identifier', name: 'c' },
        computed: false,
        optional: false,
      });
    });

    it('should parse member access with computed property', () => {
      const parser = new Parser('a[b]');
      expect(parser.parse()).toEqual({
        type: 'MemberExpression',
        object: { type: 'Identifier', name: 'a' },
        property: { type: 'Identifier', name: 'b' },
        computed: true,
        optional: false,
      });
    });

    it('should parse a simple call expression', () => {
      const parser = new Parser('myFunc(a, 1)');
      expect(parser.parse()).toEqual({
        type: 'CallExpression',
        callee: { type: 'Identifier', name: 'myFunc' },
        arguments: [
          { type: 'Identifier', name: 'a' },
          { type: 'Literal', raw: '1' },
        ],
        optional: false,
      });
    });

    it('should parse a call expression with spread element', () => {
      const parser = new Parser('myFunc(a, ...b, c)');
      expect(parser.parse()).toEqual({
        type: 'CallExpression',
        callee: { type: 'Identifier', name: 'myFunc' },
        arguments: [
          { type: 'Identifier', name: 'a' },
          {
            type: 'SpreadElement',
            argument: { type: 'Identifier', name: 'b' },
          },
          { type: 'Identifier', name: 'c' },
        ],
        optional: false,
      });
    });

    it('should parse chained calls and member access', () => {
      const parser = new Parser('a.b(c).d');
      expect(parser.parse()).toEqual({
        type: 'MemberExpression',
        object: {
          type: 'CallExpression',
          callee: {
            type: 'MemberExpression',
            object: { type: 'Identifier', name: 'a' },
            property: { type: 'Identifier', name: 'b' },
            computed: false,
            optional: false,
          },
          arguments: [{ type: 'Identifier', name: 'c' }],
          optional: false,
        },
        property: { type: 'Identifier', name: 'd' },
        computed: false,
        optional: false,
      });
    });

    it('should parse optional member access', () => {
      const parser = new Parser('a?.b');
      expect(parser.parse()).toEqual({
        type: 'MemberExpression',
        object: { type: 'Identifier', name: 'a' },
        property: { type: 'Identifier', name: 'b' },
        computed: false,
        optional: true,
      });
    });

    it('should parse optional call expression', () => {
      const parser = new Parser('myFunc?.()');
      expect(parser.parse()).toEqual({
        type: 'CallExpression',
        callee: { type: 'Identifier', name: 'myFunc' },
        arguments: [],
        optional: true,
      });
    });

    it('should parse optional member access with computed property', () => {
      const parser = new Parser('a?.[b]');
      expect(parser.parse()).toEqual({
        type: 'MemberExpression',
        object: { type: 'Identifier', name: 'a' },
        property: { type: 'Identifier', name: 'b' },
        computed: true,
        optional: true,
      });
    });
  });

  describe('Complex Expressions', () => {
    it('should parse complex nested expressions correctly', () => {
      const parser = new Parser('-a.b(c[d] + e) * f');
      expect(parser.parse()).toEqual({
        type: 'BinaryExpression',
        operator: '*',
        left: {
          type: 'UnaryExpression',
          operator: '-',
          argument: {
            type: 'CallExpression',
            callee: {
              type: 'MemberExpression',
              object: { type: 'Identifier', name: 'a' },
              property: { type: 'Identifier', name: 'b' },
              computed: false,
              optional: false,
            },
            arguments: [
              {
                type: 'BinaryExpression',
                operator: '+',
                left: {
                  type: 'MemberExpression',
                  object: { type: 'Identifier', name: 'c' },
                  property: { type: 'Identifier', name: 'd' },
                  computed: true,
                  optional: false,
                },
                right: { type: 'Identifier', name: 'e' },
              },
            ],
            optional: false,
          },
        },
        right: { type: 'Identifier', name: 'f' },
      });
    });
  });

  describe('Error Handling', () => {
    it('should throw on invalid number format', () => {
      expect(() => new Parser('33.44.55').parse()).toThrow(
        'Invalid number format with multiple decimal points (at position 5)',
      );
    });

    it('should throw on unterminated parenthesized expression', () => {
      expect(() => Parser.parse('(a+b')).toThrow("Expected ')' (at position 4)");
    });

    it('should throw on unexpected token', () => {
      expect(() => Parser.parse('a b')).toThrow(
        'Unexpected token "b" at end of expression (at position 2)',
      );
    });

    it('should throw on incomplete expression', () => {
      expect(() => Parser.parse('a+')).toThrow(
        'Unexpected end of expression (at position 2)',
      );
    });

    it('should throw on spread element outside call arguments', () => {
      expect(() => Parser.parse('...a')).toThrow(
        'Spread syntax (...) can only be used inside function call arguments. (at position 0)',
      );
    });
  });
});
