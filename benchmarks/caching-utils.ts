/**
 * 缓存优化工具类 - 提供表达式缓存和预编译功能
 */

import { createEvaluator, type EvaluatorOptions } from '../src';
import { Parser } from '../src/parser';

/**
 * 演示缓存效果
 */
export function demonstrateCachingEffect() {
  console.log('🚀 缓存优化效果演示\n');

  // 创建测试配置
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

  const normalEvaluator = createEvaluator(numberEvaluatorOptions);
  const cachedEvaluator = createEvaluator({
    ...numberEvaluatorOptions,
    cacheExpression: true,
  });

  const testExpr = '(a + b + (a + b) + (a + b + (a + b))) * c - d / e';
  const testContext = { a: 10, b: 20, c: 5, d: 2, e: 3 };

  // 测试普通求值器
  console.time('普通求值器 - 10万次重复');
  for (let i = 0; i < 100000; i++) {
    normalEvaluator(testExpr, testContext);
  }
  console.timeEnd('普通求值器 - 10万次重复');

  // 测试缓存求值器
  console.time('缓存求值器 - 10万次重复');
  for (let i = 0; i < 100000; i++) {
    cachedEvaluator(testExpr, testContext);
  }
  console.timeEnd('缓存求值器 - 10万次重复');
}

/**
 * 分析解析开销占比
 */
export function analyzeParsingOverhead() {
  console.log('\n🔍 解析开销分析\n');

  // 创建测试配置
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

  const normalEvaluator = createEvaluator(numberEvaluatorOptions);

  const expressions = [
    '1 + 2',
    '(a + b) * c',
    '((a + b) * c - d) / e',
    '((a + b) * (c - d)) / ((e + f) * (g - h))',
    'math.sqrt(calc.multiply(data.x, data.y)) + helper.add(10, 20)',
  ];

  expressions.forEach((expr) => {
    const iterations = 100000;

    // 测量仅解析时间
    const parseStart = performance.now();
    for (let i = 0; i < iterations; i++) {
      const parser = new Parser(expr);
      parser.parse();
    }
    const parseTime = performance.now() - parseStart;

    // 测量完整求值时间
    const evalStart = performance.now();
    const simpleContext = {
      a: 1,
      b: 2,
      c: 3,
      d: 4,
      e: 5,
      f: 6,
      g: 7,
      h: 8,
      data: { x: 100, y: 200 },
      calc: {
        multiply: (a: number, b: number) => a * b,
        divide: (a: number, b: number) => a / b,
      },
      math: {
        sqrt: (n: number) => Math.sqrt(n),
        pow: (base: number, exp: number) => Math.pow(base, exp),
      },
      helper: {
        add: (a: number, b: number) => a + b,
        subtract: (a: number, b: number) => a - b,
      },
    };
    for (let i = 0; i < iterations; i++) {
      normalEvaluator(expr, simpleContext);
    }
    const evalTime = performance.now() - evalStart;

    const parseOverhead = ((parseTime / evalTime) * 100).toFixed(1);

    console.log(`表达式: ${expr}`);
    console.log(`  解析时间: ${parseTime.toFixed(2)}ms`);
    console.log(`  总时间: ${evalTime.toFixed(2)}ms`);
    console.log(`  解析开销占比: ${parseOverhead}%\n`);
  });
}

/**
 * 缓存策略建议
 */
export function getCachingRecommendations() {
  return {
    适合缓存的场景: [
      '大量重复计算相同表达式',
      '表达式复杂度高（包含多层嵌套、函数调用）',
      '解析开销占总时间比例 > 30%',
      '内存使用不是主要约束',
    ],
    不适合缓存的场景: [
      '表达式种类极多，很少重复',
      '表达式非常简单（如 "a + b"）',
      '内存使用受限的环境',
      '一次性计算场景',
    ],
    实现建议: [
      '使用 LRU 缓存避免内存泄漏',
      '监控缓存命中率，低于 50% 考虑关闭',
      '在生产环境中加入缓存统计和监控',
      '考虑表达式预编译为 JavaScript 函数',
    ],
    性能预期: [
      '简单表达式：10-30% 性能提升',
      '中等复杂度：30-60% 性能提升',
      '高复杂度：60-200% 性能提升',
      '首次解析有额外开销，后续计算受益',
    ],
  };
}
