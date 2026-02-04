// compress-icons.js - 压缩生成的图标文件
// 使用图片处理工具将图标压缩到 40KB 以下

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');

const execPromise = util.promisify(exec);

// 图标目录
const imagesDir = path.join(__dirname, 'images');

// 目标最大大小（微信小程序限制）
const MAX_SIZE = 40 * 1024; // 40KB

// 检查是否安装了 ImageMagick
async function checkImageMagick() {
  try {
    await execPromise('magick -version');
    return true;
  } catch {
    return false;
  }
}

// 使用 ImageMagick 压缩图片
async function compressWithImageMagick(inputPath, quality = 85) {
  const outputPath = inputPath.replace('.png', '_temp.png');

  // 先调整大小到 81x81（微信 TabBar 推荐尺寸）
  // 然后压缩质量
  const command = `magick "${inputPath}" -resize 81x81 -quality ${quality} "${outputPath}"`;
  await execPromise(command);

  // 检查压缩后大小
  const stats = fs.statSync(outputPath);

  // 如果还是太大，继续降低质量
  if (stats.size > MAX_SIZE && quality > 30) {
    fs.unlinkSync(outputPath);
    return compressWithImageMagick(inputPath, quality - 10);
  }

  // 替换原文件
  fs.unlinkSync(inputPath);
  fs.renameSync(outputPath, inputPath);

  return stats.size;
}

// 使用简单的 PNG 优化方法（无需外部工具）
function simpleCompress(buffer) {
  // 这是一个简化的 PNG 压缩
  // 实际上我们需要更好的压缩方法
  return buffer;
}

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

// 主函数
async function main() {
  console.log('=================================');
  console.log('TabBar 图标压缩工具');
  console.log('目标: 将每个图标压缩到 40KB 以下');
  console.log('=================================\n');

  const iconFiles = [
    'home.png',
    'home-active.png',
    'list.png',
    'list-active.png',
    'settings.png',
    'settings-active.png'
  ];

  // 检查是否有 ImageMagick
  const hasImageMagick = await checkImageMagick();

  if (!hasImageMagick) {
    console.log('\n⚠️  未检测到 ImageMagick');
    console.log('请安装 ImageMagick 以进行图片压缩：');
    console.log('   Windows: https://imagemagick.org/script/download.php#windows');
    console.log('   或使用 winget: winget install ImageMagick.ImageMagick\n');
    console.log('正在使用替代方案：重新生成小尺寸图标...\n');

    // 重新生成小尺寸图标
    console.log('请运行: node regenerate-small-icons.js');
    console.log('该脚本会直接生成符合大小要求的图标。\n');
    return;
  }

  console.log('✓ 检测到 ImageMagick\n');

  let successCount = 0;
  let failCount = 0;

  for (const filename of iconFiles) {
    const filepath = path.join(imagesDir, filename);

    if (!fs.existsSync(filepath)) {
      console.log(`⚠️  文件不存在: ${filename}`);
      failCount++;
      continue;
    }

    const originalSize = getFileSize(filepath);
    console.log(`处理: ${filename}`);
    console.log(`  原始大小: ${formatSize(originalSize)}`);

    try {
      const compressedSize = await compressWithImageMagick(filepath);
      console.log(`  压缩后: ${formatSize(compressedSize)}`);
      console.log(`  压缩率: ${((1 - compressedSize / originalSize) * 100).toFixed(1)}%`);

      if (compressedSize <= MAX_SIZE) {
        console.log(`  ✓ 符合要求 (< 40KB)\n`);
        successCount++;
      } else {
        console.log(`  ⚠️  仍然超过 40KB 限制\n`);
        failCount++;
      }
    } catch (error) {
      console.error(`  ✗ 压缩失败: ${error.message}\n`);
      failCount++;
    }
  }

  console.log('=================================');
  console.log('压缩完成！');
  console.log('=================================');
  console.log(`成功: ${successCount} 个文件`);
  console.log(`失败: ${failCount} 个文件`);

  if (failCount === 0) {
    console.log('\n✓ 所有图标已压缩完成，可以在微信开发者工具中使用！');
  }
}

main().catch(error => {
  console.error('发生错误:', error);
  process.exit(1);
});
