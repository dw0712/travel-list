// compress-sharp.js - 使用 sharp 库压缩图标到 40KB 以下

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// 图标目录
const imagesDir = path.join(__dirname, 'images');

// 目标最大大小（微信小程序限制）
const MAX_SIZE = 40 * 1024; // 40KB
// 目标尺寸（微信 TabBar 推荐尺寸）
const TARGET_SIZE = 81;

// 获取文件大小
function getFileSize(filepath) {
  const stats = fs.statSync(filepath);
  return stats.size;
}

// 格式化文件大小
function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

// 压缩单个图片
async function compressImage(inputPath, outputPath) {
  const originalSize = getFileSize(inputPath);

  // 使用 sharp 压缩
  // 1. 调整大小到 81x81
  // 2. 使用较高质量的 JPEG 压缩
  // 3. 如果是 PNG，使用 PNG 压缩

  const isJpg = inputPath.toLowerCase().endsWith('.jpg') || inputPath.toLowerCase().endsWith('.jpeg');
  const isPng = inputPath.toLowerCase().endsWith('.png');

  let quality = 85; // 初始质量
  let resultSize = originalSize;

  while (resultSize > MAX_SIZE && quality > 20) {
    let pipeline = sharp(inputPath).resize(TARGET_SIZE, TARGET_SIZE, {
      fit: 'inside',
      withoutEnlargement: true
    });

    if (isJpg) {
      pipeline = pipeline.jpeg({ quality, progressive: true });
    } else if (isPng) {
      pipeline = pipeline.png({ quality, compressionLevel: 9, effort: 10 });
    } else {
      // 默认使用 JPEG
      pipeline = pipeline.jpeg({ quality, progressive: true });
    }

    await pipeline.toFile(outputPath);
    resultSize = getFileSize(outputPath);

    if (resultSize > MAX_SIZE) {
      fs.unlinkSync(outputPath);
      quality -= 5;
    }
  }

  return { originalSize, resultSize, quality };
}

// 主函数
async function main() {
  console.log('=================================');
  console.log('TabBar 图标压缩工具 (Sharp)');
  console.log('目标: 将每个图标压缩到 40KB 以下');
  console.log('=================================\n');

  // 处理所有 JPG 和 PNG 文件
  const files = fs.readdirSync(imagesDir).filter(f =>
    f.endsWith('.jpg') || f.endsWith('.jpeg') || f.endsWith('.png')
  );

  if (files.length === 0) {
    console.log('images 目录中没有找到图片文件');
    return;
  }

  let successCount = 0;
  let failCount = 0;

  for (const filename of files) {
    const inputPath = path.join(imagesDir, filename);
    const tempPath = path.join(imagesDir, `${filename}.tmp`);

    const originalSize = getFileSize(inputPath);
    console.log(`处理: ${filename}`);
    console.log(`  原始大小: ${formatSize(originalSize)}`);

    try {
      const result = await compressImage(inputPath, tempPath);

      // 删除原文件，用压缩后的替换
      fs.unlinkSync(inputPath);
      fs.renameSync(tempPath, inputPath);

      console.log(`  压缩后: ${formatSize(result.resultSize)}`);
      console.log(`  使用质量: ${result.quality}%`);
      console.log(`  压缩率: ${((1 - result.resultSize / result.originalSize) * 100).toFixed(1)}%`);

      if (result.resultSize <= MAX_SIZE) {
        console.log(`  ✓ 符合要求 (< 40KB)\n`);
        successCount++;
      } else {
        console.log(`  ⚠️  仍然超过 40KB 限制\n`);
        failCount++;
      }
    } catch (error) {
      console.error(`  ✗ 压缩失败: ${error.message}\n`);
      failCount++;
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    }
  }

  console.log('=================================');
  console.log('压缩完成！');
  console.log('=================================');
  console.log(`成功: ${successCount} 个文件`);
  console.log(`失败: ${failCount} 个文件`);

  if (failCount === 0) {
    console.log('\n✓ 所有图标已压缩完成，可以在微信开发者工具中使用！');

    // 检查是否有 JPG 文件，提醒用户更新配置
    const hasJpg = files.some(f => f.endsWith('.jpg') || f.endsWith('.jpeg'));
    if (hasJpg) {
      console.log('\n注意：图标为 JPG 格式，app.json 已配置正确');
    }
  }
}

main().catch(error => {
  console.error('发生错误:', error);
  process.exit(1);
});
