import {
  analyzeParsingOverhead,
  demonstrateCachingEffect,
  getCachingRecommendations,
} from './caching-utils';
import {
  analyzeExpressionComplexity,
  quickPerformanceComparison,
} from './performance-analyzer';


async function main() {
  console.log('🚀 Math-Expr-Eval 性能基准测试演示\n');
  console.log('='.repeat(60));

  try {
    // 1. 快速性能对比
    console.log('\n1️⃣ 快速性能对比测试');
    console.log('─'.repeat(30));
    await quickPerformanceComparison();

    // 2. 表达式复杂度分析
    console.log('\n2️⃣ 表达式复杂度分析');
    console.log('─'.repeat(30));
    analyzeExpressionComplexity();

    // 3. 缓存效果演示
    console.log('\n3️⃣ 缓存优化效果');
    console.log('─'.repeat(30));
    demonstrateCachingEffect();

    // 4. 解析开销分析
    console.log('\n4️⃣ 解析开销分析');
    console.log('─'.repeat(30));
    analyzeParsingOverhead();

    // 5. 缓存策略建议
    console.log('\n5️⃣ 缓存策略建议');
    console.log('─'.repeat(30));
    const recommendations = getCachingRecommendations();

    Object.entries(recommendations).forEach(([category, items]) => {
      console.log(`\n📋 ${category}:`);
      items.forEach((item, index) => {
        console.log(`   ${index + 1}. ${item}`);
      });
    });

    console.log('\n✅ 演示完成！');
    console.log('\n💡 提示：');
    console.log('   • 运行 `pnpm run bench` 查看完整基准测试');
    console.log('   • 查看 benchmarks/README.md 了解更多详情');
    console.log('   • 在生产环境中根据实际场景选择合适的优化策略');
  } catch (error) {
    console.error('❌ 演示过程中出现错误:', error);
    process.exit(1);
  }
}

// 运行演示
main();
