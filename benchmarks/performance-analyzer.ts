/**
 * 性能分析工具 - 用于分析基准测试结果并提供详细的性能洞察
 */

import { createEvaluator, createCalculator } from '../src';
import { Parser } from '../src/parser';
import BigNumber from 'bignumber.js';

// ========================
// 性能分析接口
// ========================

export interface PerformanceMetrics {
  name: string;
  operationsPerSecond: number;
  averageTimeMs: number;
  minTimeMs: number;
  maxTimeMs: number;
  standardDeviation: number;
  relativeErrorMargin: number;
  samples: number;
}

export interface ComparisonResult {
  baseline: PerformanceMetrics;
  comparison: PerformanceMetrics;
  speedupRatio: number;
  performanceDifference: string;
  recommendation: string;
}

// ========================
// 性能测量工具
// ========================

export class PerformanceMeasurer {
  private measurements: number[] = [];

  /**
   * 执行性能测量
   */
  async measure<T>(
    name: string,
    testFunction: () => T,
    iterations: number = 1000,
    warmupIterations: number = 100,
  ): Promise<PerformanceMetrics> {
    this.measurements = [];

    // 预热阶段 - 让 V8 优化代码
    console.log(`🔥 预热 ${name}...`);
    for (let i = 0; i < warmupIterations; i++) {
      testFunction();
    }

    // 实际测量阶段
    console.log(`📊 测量 ${name}...`);
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      testFunction();
      const end = performance.now();
      this.measurements.push(end - start);
    }

    return this.calculateMetrics(name);
  }

  /**
   * 计算性能指标
   */
  private calculateMetrics(name: string): PerformanceMetrics {
    const sorted = [...this.measurements].sort((a, b) => a - b);
    const sum = this.measurements.reduce((a, b) => a + b, 0);
    const mean = sum / this.measurements.length;

    // 计算标准差
    const squaredDiffs = this.measurements.map((x) => Math.pow(x - mean, 2));
    const avgSquaredDiff =
      squaredDiffs.reduce((a, b) => a + b, 0) / this.measurements.length;
    const standardDeviation = Math.sqrt(avgSquaredDiff);

    return {
      name,
      operationsPerSecond: 1000 / mean, // 转换为每秒操作数
      averageTimeMs: mean,
      minTimeMs: sorted[0],
      maxTimeMs: sorted[sorted.length - 1],
      standardDeviation,
      relativeErrorMargin: (standardDeviation / mean) * 100,
      samples: this.measurements.length,
    };
  }
}

// ========================
// 性能比较工具
// ========================

// biome-ignore lint/complexity/noStaticOnlyClass: <explanation>
export class PerformanceComparator {
  /**
   * 比较两个性能测试结果
   */
  static compare(
    baseline: PerformanceMetrics,
    comparison: PerformanceMetrics,
  ): ComparisonResult {
    const speedupRatio =
      baseline.operationsPerSecond / comparison.operationsPerSecond;

    let performanceDifference: string;
    let recommendation: string;

    if (speedupRatio > 1.5) {
      performanceDifference = `${baseline.name} 比 ${comparison.name} 快 ${speedupRatio.toFixed(2)}x`;
      recommendation = `推荐使用 ${baseline.name} 以获得更好的性能`;
    } else if (speedupRatio > 1.1) {
      performanceDifference = `${baseline.name} 比 ${comparison.name} 稍快 ${speedupRatio.toFixed(2)}x`;
      recommendation = `${baseline.name} 性能略优，但差异不大`;
    } else if (speedupRatio > 0.9) {
      performanceDifference = `性能基本相当 (差异 ${Math.abs(1 - speedupRatio * 100).toFixed(1)}%)`;
      recommendation = `两者性能相近，可根据其他因素选择`;
    } else {
      performanceDifference = `${comparison.name} 比 ${baseline.name} 快 ${(1 / speedupRatio).toFixed(2)}x`;
      recommendation = `推荐使用 ${comparison.name} 以获得更好的性能`;
    }

    return {
      baseline,
      comparison,
      speedupRatio,
      performanceDifference,
      recommendation,
    };
  }

  /**
   * 生成性能报告
   */
  static generateReport(comparisons: ComparisonResult[]): string {
    let report = '\n📈 性能分析报告\n';
    report += '='.repeat(50) + '\n\n';

    comparisons.forEach((comp, index) => {
      report += `${index + 1}. ${comp.performanceDifference}\n`;
      report += `   💡 ${comp.recommendation}\n`;
      report += `   📊 详细数据:\n`;
      report += `      • ${comp.baseline.name}: ${comp.baseline.operationsPerSecond.toFixed(0)} ops/sec\n`;
      report += `      • ${comp.comparison.name}: ${comp.comparison.operationsPerSecond.toFixed(0)} ops/sec\n`;
      report += `      • 误差范围: ±${comp.baseline.relativeErrorMargin.toFixed(1)}% / ±${comp.comparison.relativeErrorMargin.toFixed(1)}%\n\n`;
    });

    return report;
  }
}

// ========================
// 内存使用分析器
// ========================

export class MemoryAnalyzer {
  private initialMemory: NodeJS.MemoryUsage;

  constructor() {
    // 强制垃圾回收（如果可用）
    if (global.gc) {
      global.gc();
    }
    this.initialMemory = process.memoryUsage();
  }

  /**
   * 分析内存使用情况
   */
  analyzeMemoryUsage(
    operationName: string,
    operation: () => void,
    iterations: number = 1000,
  ): void {
    console.log(`🧠 分析 ${operationName} 的内存使用...`);

    const beforeMemory = process.memoryUsage();

    // 执行操作
    for (let i = 0; i < iterations; i++) {
      operation();
    }

    const afterMemory = process.memoryUsage();

    // 计算内存差异
    const heapUsedDiff = afterMemory.heapUsed - beforeMemory.heapUsed;
    const heapTotalDiff = afterMemory.heapTotal - beforeMemory.heapTotal;
    const rssChange = afterMemory.rss - beforeMemory.rss;

    console.log(`📊 ${operationName} 内存分析结果:`);
    console.log(`   • 堆内存使用变化: ${this.formatBytes(heapUsedDiff)}`);
    console.log(`   • 堆内存总量变化: ${this.formatBytes(heapTotalDiff)}`);
    console.log(`   • RSS 变化: ${this.formatBytes(rssChange)}`);
    console.log(
      `   • 平均每次操作内存: ${this.formatBytes(heapUsedDiff / iterations)}`,
    );

    // 强制垃圾回收并检查回收效果
    if (global.gc) {
      global.gc();
      const afterGcMemory = process.memoryUsage();
      const gcReclaimedHeap = afterMemory.heapUsed - afterGcMemory.heapUsed;
      console.log(
        `   • 垃圾回收释放内存: ${this.formatBytes(gcReclaimedHeap)}`,
      );
    }
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(Math.abs(bytes)) / Math.log(k));
    const size = (bytes / Math.pow(k, i)).toFixed(1);
    return `${size} ${sizes[i]}`;
  }
}

// ========================
// 表达式复杂度分析器
// ========================

export class ExpressionComplexityAnalyzer {
  /**
   * 分析表达式的复杂度
   */
  static analyzeComplexity(expression: string): {
    score: number;
    factors: string[];
    category: 'simple' | 'medium' | 'complex' | 'very-complex';
  } {
    const factors: string[] = [];
    let score = 0;

    // 基础复杂度
    score += expression.length * 0.1;

    // 操作符数量
    const operators = expression.match(/[+\-*/%^&|<>]/g) || [];
    score += operators.length * 2;
    if (operators.length > 0) {
      factors.push(`${operators.length} 个操作符`);
    }

    // 括号嵌套
    const openParens = (expression.match(/\(/g) || []).length;
    score += openParens * 3;
    if (openParens > 0) {
      factors.push(`${openParens} 层括号嵌套`);
    }

    // 函数调用
    const functionCalls = (expression.match(/\w+\(/g) || []).length;
    score += functionCalls * 5;
    if (functionCalls > 0) {
      factors.push(`${functionCalls} 次函数调用`);
    }

    // 成员访问
    const memberAccess = (expression.match(/\./g) || []).length;
    score += memberAccess * 2;
    if (memberAccess > 0) {
      factors.push(`${memberAccess} 次成员访问`);
    }

    // 变量引用
    const variables = expression.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
    const uniqueVars = new Set(
      variables.filter((v) => !['sqrt', 'pow', 'add', 'multiply'].includes(v)),
    );
    score += uniqueVars.size * 1;
    if (uniqueVars.size > 0) {
      factors.push(`${uniqueVars.size} 个变量`);
    }

    // 分类
    let category: 'simple' | 'medium' | 'complex' | 'very-complex';
    if (score < 10) category = 'simple';
    else if (score < 25) category = 'medium';
    else if (score < 50) category = 'complex';
    else category = 'very-complex';

    return { score, factors, category };
  }

  /**
   * 批量分析表达式并排序
   */
  static analyzeAndSort(expressions: string[]): Array<{
    expression: string;
    analysis: ReturnType<typeof ExpressionComplexityAnalyzer.analyzeComplexity>;
  }> {
    return expressions
      .map((expr) => ({
        expression: expr,
        analysis: this.analyzeComplexity(expr),
      }))
      .sort((a, b) => a.analysis.score - b.analysis.score);
  }
}

// ========================
// 实用工具函数
// ========================

/**
 * 运行快速性能对比
 */
export async function quickPerformanceComparison() {
  const measurer = new PerformanceMeasurer();
  const memoryAnalyzer = new MemoryAnalyzer();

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

  const bigNumberEvaluatorOptions = {
    isComputable: (value: unknown): value is BigNumber =>
      BigNumber.isBigNumber(value),
    toComputable: (value: string | number | undefined | null) => {
      if (value == null) {
        return new BigNumber(NaN);
      }
      return new BigNumber(value);
    },
    binaryOperators: {
      '+': (a: BigNumber, b: BigNumber) => a.plus(b),
      '-': (a: BigNumber, b: BigNumber) => a.minus(b),
      '*': (a: BigNumber, b: BigNumber) => a.multipliedBy(b),
      '/': (a: BigNumber, b: BigNumber) => a.dividedBy(b),
      '%': (a: BigNumber, b: BigNumber) => a.modulo(b),
      '**': (a: BigNumber, b: BigNumber) => a.exponentiatedBy(b),
      '<<': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() << b.toNumber()),
      '>>': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() >> b.toNumber()),
      '>>>': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() >>> b.toNumber()),
      '|': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() | b.toNumber()),
      '&': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() & b.toNumber()),
      '^': (a: BigNumber, b: BigNumber) =>
        new BigNumber(a.toNumber() ^ b.toNumber()),
    },
    unaryOperators: {
      '+': (a: BigNumber) => a,
      '-': (a: BigNumber) => a.negated(),
      '~': (a: BigNumber) => new BigNumber(~a.toNumber()),
    },
  };

  const numberEvaluator = createEvaluator(numberEvaluatorOptions);
  const bigNumberEvaluator = createEvaluator(bigNumberEvaluatorOptions);

  const testExpression = '(a + b) * c - d / e';
  const context = { a: 10, b: 20, c: 5, d: 2, e: 3 };
  const bigNumberContext = {
    a: new BigNumber(10),
    b: new BigNumber(20),
    c: new BigNumber(5),
    d: new BigNumber(2),
    e: new BigNumber(3),
  };

  console.log('🚀 开始快速性能对比测试...\n');

  // 性能测试
  const numberPerf = await measurer.measure(
    'Number 求值器',
    () => numberEvaluator(testExpression, context),
    5000,
  );

  const bigNumberPerf = await measurer.measure(
    'BigNumber 求值器',
    () => bigNumberEvaluator(testExpression, bigNumberContext),
    5000,
  );

  // 内存测试
  memoryAnalyzer.analyzeMemoryUsage(
    'Number 求值器内存使用',
    () => numberEvaluator(testExpression, context),
    1000,
  );

  memoryAnalyzer.analyzeMemoryUsage(
    'BigNumber 求值器内存使用',
    () => bigNumberEvaluator(testExpression, bigNumberContext),
    1000,
  );

  // 比较结果
  const comparison = PerformanceComparator.compare(numberPerf, bigNumberPerf);
  const report = PerformanceComparator.generateReport([comparison]);

  console.log(report);
}

/**
 * 分析表达式复杂度
 */
export function analyzeExpressionComplexity() {
  const expressions = [
    '1 + 2',
    '(a + b) * c',
    '((a + b) * c - d) / e',
    'math.sqrt(calc.multiply(data.x, data.y)) + helper.add(10, 20)',
    '((((a + b) * c) - d) / ((e + f) * g)) + (((h - i) / j) * ((k + l) / m))',
  ];

  console.log('🔍 表达式复杂度分析\n');
  console.log('='.repeat(60));

  const analyzed = ExpressionComplexityAnalyzer.analyzeAndSort(expressions);

  analyzed.forEach((item, index) => {
    const { expression, analysis } = item;
    console.log(`\n${index + 1}. ${expression}`);
    console.log(
      `   复杂度评分: ${analysis.score.toFixed(1)} (${analysis.category})`,
    );
    console.log(`   影响因素: ${analysis.factors.join(', ')}`);
  });
}
