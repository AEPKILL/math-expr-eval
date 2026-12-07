import { describe, expect, it } from 'vitest';
import { createCalculator } from '../src/calculator';

describe('createCalculator', () => {
  describe('with <number> as computable', () => {
    const calc = createCalculator<number>({
      isComputable: (v: unknown): v is number => typeof v === 'number',
      toComputable: (v: unknown) => {
        if (typeof v === 'string') return Number.parseFloat(v);
        if (typeof v === 'number') return v;
        return 0;
      },
      binaryOperators: {
        '+': (a: number, b: number) => a + b,
        '-': (a: number, b: number) => a - b,
        '*': (a: number, b: number) => a * b,
        '/': (a: number, b: number) => a / b,
      } as any,
      unaryOperators: {
        '-': (a: number) => -a,
        '+': (a: number) => a,
        '~': (a: number) => ~a,
      },
    });

    it('should evaluate simple expressions', () => {
      expect(calc`1 + 2`).toBe(3);
      expect(calc`3 * 4`).toBe(12);
      expect(calc`10 / 2`).toBe(5);
      expect(calc`5 - 2`).toBe(3);
      expect(calc`-5`).toBe(-5);
    });

    it('should handle template literal placeholders', () => {
      const a = 10;
      const b = 20;
      expect(calc`${a} + ${b}`).toBe(30);
      expect(calc`5 + ${b}`).toBe(25);
      expect(calc`${a} - 3`).toBe(7);
    });

    it('should handle different data types for placeholders', () => {
      expect(calc`1 + ${'5'}`).toBe(6);
      expect(calc`1 + ${null}`).toBe(1);
      expect(calc`1 + ${undefined}`).toBe(1);
      expect(calc`${'2.5'} + 3`).toBe(5.5);
    });

    it('should handle expressions starting and ending with placeholders', () => {
      const x = 5;
      const y = 8;
      expect(calc`${x} * ${y}`).toBe(40);
    });

    it('should handle only placeholders', () => {
      const z = 100;
      expect(calc`${z}`).toBe(100);
    });
  });

  describe('with custom computable type', () => {
    it('should work with custom computable types', () => {
      class MyNumber {
        constructor(public value: number) {}
        add(other: MyNumber) {
          return new MyNumber(this.value + other.value);
        }
      }

      const calc = createCalculator<MyNumber>({
        isComputable: (v: unknown): v is MyNumber => v instanceof MyNumber,
        toComputable: (v: unknown) => {
          if (typeof v === 'number') return new MyNumber(v);
          return new MyNumber(0);
        },
        binaryOperators: {
          '+': (a: MyNumber, b: MyNumber) => a.add(b),
        } as any,
        unaryOperators: {
          '+': (a: MyNumber) => a,
          '-': (a: MyNumber) => new MyNumber(-a.value),
          '~': (a: MyNumber) => new MyNumber(~a.value),
        },
      });

      const a = new MyNumber(10);
      const b = 20;
      const result = calc`${a} + ${b}`;
      expect(result).toBeInstanceOf(MyNumber);
      expect(result.value).toBe(30);
    });
  });

  describe('with context', () => {
    const createNumberCalc = (
      context?: Record<string, unknown>,
      cacheExpression?: boolean,
    ) =>
      createCalculator<number>({
        isComputable: (v: unknown): v is number => typeof v === 'number',
        toComputable: (v: unknown) => {
          if (typeof v === 'string') return Number.parseFloat(v);
          if (typeof v === 'number') return v;
          return 0;
        },
        binaryOperators: {
          '+': (a: number, b: number) => a + b,
          '-': (a: number, b: number) => a - b,
          '*': (a: number, b: number) => a * b,
          '/': (a: number, b: number) => a / b,
        } as any,
        unaryOperators: {
          '-': (a: number) => -a,
          '+': (a: number) => a,
          '~': (a: number) => ~a,
        },
        context,
        cacheExpression,
      });

    it('should support calling functions from context', () => {
      const calc = createNumberCalc({
        min: Math.min,
        max: Math.max,
      });

      const a = 10;
      const b = 20;
      expect(calc`min(10, 20)`).toBe(10);
      expect(calc`min(${a}, ${b})`).toBe(10);
      expect(calc`max(${a}, ${b}) + min(${b}, 5)`).toBe(25);
      expect(calc`min(${'15'}, ${b})`).toBe(15);
    });

    it('should support constants, nested objects, methods, and spread from context', () => {
      const helper = {
        base: 100,
        add(x: number) {
          return this.base + x;
        },
      };
      const calc = createNumberCalc({
        PI: 3,
        math: {
          min: Math.min,
        },
        helper,
        nums: [1, 2, 3],
        sum: (...args: number[]) => args.reduce((acc, n) => acc + n, 0),
      });

      expect(calc`PI * ${2}`).toBe(6);
      expect(calc`math.min(${10}, ${3})`).toBe(3);
      expect(calc`helper.add(${5})`).toBe(105);
      expect(calc`sum(...nums, ${4})`).toBe(10);
    });

    it('should pass computable arguments to context functions for custom computable types', () => {
      class MyNumber {
        constructor(public value: number) {}
      }

      const calc = createCalculator<MyNumber>({
        isComputable: (v: unknown): v is MyNumber => v instanceof MyNumber,
        toComputable: (v: unknown) => {
          if (typeof v === 'string') return new MyNumber(Number.parseFloat(v));
          if (typeof v === 'number') return new MyNumber(v);
          return new MyNumber(0);
        },
        binaryOperators: {
          '+': (a: MyNumber, b: MyNumber) => new MyNumber(a.value + b.value),
        } as any,
        unaryOperators: {
          '+': (a: MyNumber) => a,
          '-': (a: MyNumber) => new MyNumber(-a.value),
          '~': (a: MyNumber) => new MyNumber(~a.value),
        },
        context: {
          min: (...args: MyNumber[]) =>
            args.reduce((acc, cur) => (cur.value < acc.value ? cur : acc)),
        },
      });

      const a = new MyNumber(10);
      const result = calc`min(${a}, ${'5'}, 20)`;
      expect(result).toBeInstanceOf(MyNumber);
      expect(result.value).toBe(5);
    });

    it('should work with null-prototype context and prevent prototype access', () => {
      const nullProtoContext = Object.create(null);
      nullProtoContext.min = Math.min;

      const calcWithNullProto = createNumberCalc(nullProtoContext);
      expect(calcWithNullProto`min(${8}, ${3})`).toBe(3);
      expect(() => calcWithNullProto`toString`).toThrow(
        'Identifier not found: toString',
      );

      const calcWithPlainObj = createNumberCalc({ min: Math.min });
      expect(() => calcWithPlainObj`toString`).toThrow(
        'Identifier not found: toString',
      );
      expect(() => calcWithPlainObj`unknownFn(${1})`).toThrow(
        'Identifier not found: unknownFn',
      );
    });

    it('should work with cacheExpression enabled', () => {
      const calc = createNumberCalc({ min: Math.min }, true);
      expect(calc`min(${10}, ${20})`).toBe(10);
      expect(calc`min(${30}, ${5})`).toBe(5);
    });
  });
});