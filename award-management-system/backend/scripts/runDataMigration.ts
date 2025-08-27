#!/usr/bin/env ts-node

// 数据迁移执行脚本
// 用于执行从旧数据结构到新增强数据结构的迁移

import { dataMigrationTool, MigrationOptions } from '../src/utils/dataMigrationTool';
import { logger } from '../src/utils/logger';
import { db } from '../src/utils/database';

// 命令行参数解析
interface CliOptions {
  dryRun: boolean;
  batchSize: number;
  skipExisting: boolean;
  validateData: boolean;
  verbose: boolean;
  help: boolean;
}

function parseArgs(): CliOptions {
  const args = process.argv.slice(2);
  const options: CliOptions = {
    dryRun: false,
    batchSize: 100,
    skipExisting: true,
    validateData: true,
    verbose: false,
    help: false
  };
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--batch-size':
        options.batchSize = parseInt(args[++i]) || 100;
        break;
      case '--no-skip-existing':
        options.skipExisting = false;
        break;
      case '--no-validate':
        options.validateData = false;
        break;
      case '--verbose':
      case '-v':
        options.verbose = true;
        break;
      case '--help':
      case '-h':
        options.help = true;
        break;
      default:
        console.warn(`Unknown option: ${arg}`);
    }
  }
  
  return options;
}

function printHelp() {
  console.log(`
Data Migration Tool

Usage: npm run migrate [options]

Options:
  --dry-run              Run migration without making changes
  --batch-size <number>  Number of records to process in each batch (default: 100)
  --no-skip-existing     Don't skip already migrated records
  --no-validate          Skip data validation
  --verbose, -v          Enable verbose logging
  --help, -h             Show this help message

Examples:
  npm run migrate --dry-run                    # Preview migration without changes
  npm run migrate --batch-size 50              # Process 50 records at a time
  npm run migrate --verbose                    # Enable detailed logging
  npm run migrate --dry-run --verbose          # Preview with detailed logging
`);
}

async function main() {
  const options = parseArgs();
  
  if (options.help) {
    printHelp();
    process.exit(0);
  }
  
  console.log('🚀 Starting Data Migration Tool\n');
  
  if (options.verbose) {
    console.log('Migration Options:', {
      dryRun: options.dryRun,
      batchSize: options.batchSize,
      skipExisting: options.skipExisting,
      validateData: options.validateData
    });
    console.log('');
  }
  
  if (options.dryRun) {
    console.log('🔍 DRY RUN MODE - No changes will be made\n');
  }
  
  try {
    // 检查数据库连接
    console.log('📊 Checking database connection...');
    await db.raw('SELECT 1');
    console.log('✅ Database connection successful\n');
    
    // 获取迁移前状态
    console.log('📈 Getting migration status...');
    const statusBefore = await dataMigrationTool.getMigrationStatus();
    
    console.log('Current Status:');
    console.log(`  Awards: ${statusBefore.migratedAwards}/${statusBefore.totalAwards} migrated`);
    console.log(`  Classifications: ${statusBefore.migratedClassifications}/${statusBefore.totalClassifications} migrated`);
    console.log(`  Rules: ${statusBefore.totalRules} total`);
    console.log(`  Pay Components: ${statusBefore.totalPayComponents} total`);
    console.log(`  Leave Entitlements: ${statusBefore.totalLeaveEntitlements} total\n`);
    
    // 执行迁移
    console.log('🔄 Starting migration process...');
    const startTime = Date.now();
    
    const migrationOptions: MigrationOptions = {
      dryRun: options.dryRun,
      batchSize: options.batchSize,
      skipExisting: options.skipExisting,
      validateData: options.validateData
    };
    
    const result = await dataMigrationTool.migrateAllData(migrationOptions);
    
    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;
    
    // 显示结果
    console.log('\n✅ Migration completed!\n');
    
    console.log('Migration Results:');
    console.log(`  Awards migrated: ${result.migratedAwards}`);
    console.log(`  Classifications migrated: ${result.migratedClassifications}`);
    console.log(`  Pay Components created: ${result.migratedPayComponents}`);
    console.log(`  Rules processed: ${result.migratedRules}`);
    console.log(`  Leave Entitlements created: ${result.migratedLeaveEntitlements}`);
    console.log(`  Duration: ${duration.toFixed(2)} seconds\n`);
    
    // 显示警告
    if (result.warnings.length > 0) {
      console.log('⚠️  Warnings:');
      result.warnings.forEach((warning, index) => {
        console.log(`  ${index + 1}. ${warning}`);
      });
      console.log('');
    }
    
    // 显示错误
    if (result.errors.length > 0) {
      console.log('❌ Errors:');
      result.errors.forEach((error, index) => {
        console.log(`  ${index + 1}. ${error}`);
      });
      console.log('');
    }
    
    // 获取迁移后状态
    if (!options.dryRun) {
      console.log('📈 Final migration status...');
      const statusAfter = await dataMigrationTool.getMigrationStatus();
      
      console.log('Final Status:');
      console.log(`  Awards: ${statusAfter.migratedAwards}/${statusAfter.totalAwards} migrated`);
      console.log(`  Classifications: ${statusAfter.migratedClassifications}/${statusAfter.totalClassifications} migrated`);
      console.log(`  Pay Components: ${statusAfter.totalPayComponents} total`);
      console.log(`  Leave Entitlements: ${statusAfter.totalLeaveEntitlements} total\n`);
    }
    
    // 成功退出
    if (result.errors.length === 0) {
      console.log('🎉 Migration completed successfully!');
      process.exit(0);
    } else {
      console.log('⚠️  Migration completed with errors. Please review the error messages above.');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('💥 Migration failed:', error.message);
    
    if (options.verbose) {
      console.error('Stack trace:', error.stack);
    }
    
    process.exit(1);
  } finally {
    // 关闭数据库连接
    await db.destroy();
  }
}

// 处理未捕获的异常
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// 处理中断信号
process.on('SIGINT', () => {
  console.log('\n🛑 Migration interrupted by user');
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Migration terminated');
  process.exit(1);
});

// 运行主函数
if (require.main === module) {
  main();
}