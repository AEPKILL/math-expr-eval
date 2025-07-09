/**
 * 缓存优化演示 - 展示如何通过缓存解析结果来显著提升重复表达式的性能
 */

import { bench, describe } from 'vitest';
import { createEvaluator } from '../src';
import { Parser } from '../src/parser';

// ========================
// 配置和测试数据
// ========================

const numberEvaluatorOptions = {
  isComputable: (v: unknown): v is number => typeof v === 'number',
  toComputable: (v: string | number | undefined | null) => {
    if (typeof v === 'string') return Number.parseFloat(v);
    if (typeof v === 'number') return v;
    return 0;
  },
  binaryOperators: {
    '+': (a: number, b: number) => a + b,
    '-': (a: number, b: number) => a - b,
    '*': (a: number, b: number) => a * b,
    '/': (a: number, b: number) => a / b,
    '%': (a: number, b: number) => a % b,
    '**': (a: number, b: number) => a ** b,
    '<<': (a: number, b: number) => a << b,
    '>>': (a: number, b: number) => a >> b,
    '>>>': (a: number, b: number) => a >>> b,
    '|': (a: number, b: number) => a | b,
    '&': (a: number, b: number) => a & b,
    '^': (a: number, b: number) => a ^ b,
  },
  unaryOperators: {
    '+': (a: number) => +a,
    '-': (a: number) => -a,
    '~': (a: number) => ~a,
  },
};

// 创建求值器实例
const normalEvaluator = createEvaluator(numberEvaluatorOptions);
const cachedEvaluator = createEvaluator({
  ...numberEvaluatorOptions,
  cacheExpression: true,
});

// 测试数据
const testExpressions = [
  '(a + b) * c',
  '(x + y) / z',
  'a * b + c * d',
  '((a + b) * c - d) / e',
  'x ** 2 + y ** 2',
];

const contexts = [
  { a: 10, b: 20, c: 5, d: 2, e: 3, x: 7, y: 8, z: 4 },
  { a: 15, b: 25, c: 8, d: 4, e: 6, x: 12, y: 15, z: 9 },
  { a: 5, b: 10, c: 3, d: 1, e: 2, x: 6, y: 9, z: 2 },
];

// ========================
// 基准测试
// ========================

describe('缓存优化性能对比', () => {
  bench('普通求值器 - 重复表达式', () => {
    // 模拟重复使用相同表达式的场景
    for (let i = 0; i < 1000; i++) {
      for (const expr of testExpressions) {
        const context = contexts[i % contexts.length];
        normalEvaluator(expr, context);
      }
    }
  });

  bench('缓存求值器 - 重复表达式', () => {
    // 相同的测试，但使用缓存版本
    for (let i = 0; i < 1000; i++) {
      for (const expr of testExpressions) {
        const context = contexts[i % contexts.length];
        cachedEvaluator(expr, context);
      }
    }
  });
});

describe('单一表达式重复求值', () => {
  const singleExpression = '(a + b) * c - d / e';

  bench('普通求值器 - 单一表达式 10万次', () => {
    for (let i = 0; i < 100000; i++) {
      const context = contexts[i % contexts.length];
      normalEvaluator(singleExpression, context);
    }
  });

  bench('缓存求值器 - 单一表达式 10万次', () => {
    for (let i = 0; i < 100000; i++) {
      const context = contexts[i % contexts.length];
      cachedEvaluator(singleExpression, context);
    }
  });
});

describe('解析开销分析', () => {
  const complexExpression = '((a + b) * (c - d)) / ((e + f) * (g - h))';

  bench('仅解析 - 1万次', () => {
    for (let i = 0; i < 10000; i++) {
      const parser = new Parser(complexExpression);
      parser.parse();
    }
  });

  bench('解析 + 求值 - 1万次', () => {
    for (let i = 0; i < 10000; i++) {
      const context = { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8 };
      normalEvaluator(complexExpression, context);
    }
  });

  bench('缓存版求值 - 1万次', () => {
    for (let i = 0; i < 10000; i++) {
      const context = { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8 };
      cachedEvaluator(complexExpression, context);
    }
  });
});
