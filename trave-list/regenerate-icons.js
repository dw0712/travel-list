// regenerate-icons.js - 使用 Nano Banana Pro API 生成小尺寸 TabBar 图标

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

// API 配置
const API_KEY = '62144a488b8ab55ea445d561e64d0a55';
const BASE_URL = 'api.kie.ai';
const CREATE_TASK_PATH = '/api/v1/jobs/createTask';
const QUERY_TASK_PATH = '/api/v1/jobs/recordInfo';

// 图标配置 - 使用更简洁的提示词生成小图标
const iconPrompts = [
  {
    name: 'home',
    prompt: 'Minimalist house icon, simple line art, 81x81px, white background, mobile app UI, tiny file size',
    activePrompt: 'Minimalist house icon, solid filled, 81x81px, bright green #52C41A, white background, mobile app UI'
  },
  {
    name: 'list',
    prompt: 'Minimalist clipboard checklist icon, simple line art, 81x81px, white background, mobile app UI, tiny file size',
    activePrompt: 'Minimalist clipboard checklist icon, solid filled, 81x81px, bright green #52C41A, white background, mobile app UI'
  },
  {
    name: 'settings',
    prompt: 'Minimalist gear settings icon, simple line art, 81x81px, white background, mobile app UI, tiny file size',
    activePrompt: 'Minimalist gear settings icon, solid filled, 81x81px, bright green #52C41A, white background, mobile app UI'
  }
];

// HTTP 请求封装
function httpsRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const lib = options.protocol === 'https:' ? https : http;
    const req = lib.request(options, (res) => {
      let responseData = '';

      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        try {
          const parsedData = JSON.parse(responseData);
          if (res.statusCode === 200) {
            resolve(parsedData);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${parsedData.msg || 'Request failed'}`));
          }
        } catch (error) {
          resolve(responseData);
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

// 创建生成任务
async function createTask(prompt) {
  const options = {
    protocol: 'https:',
    hostname: BASE_URL,
    port: 443,
    path: CREATE_TASK_PATH,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    }
  };

  const requestData = {
    model: 'nano-banana-pro',
    input: {
      prompt: prompt,
      image_input: [],
      aspect_ratio: '1:1',
      resolution: '1K',
      output_format: 'jpg'  // 使用 jpg 格式，文件更小
    }
  };

  try {
    const response = await httpsRequest(options, requestData);
    return response.data.taskId;
  } catch (error) {
    console.error('创建任务失败:', error.message);
    throw error;
  }
}

// 查询任务状态
async function queryTask(taskId) {
  const options = {
    protocol: 'https:',
    hostname: BASE_URL,
    port: 443,
    path: `${QUERY_TASK_PATH}?taskId=${taskId}`,
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${API_KEY}`
    }
  };

  try {
    const response = await httpsRequest(options);
    return response.data;
  } catch (error) {
    console.error('查询任务失败:', error.message);
    throw error;
  }
}

// 等待任务完成
async function waitForTask(taskId, maxAttempts = 60, interval = 3000) {
  console.log(`等待任务完成... (Task ID: ${taskId})`);

  for (let i = 0; i < maxAttempts; i++) {
    const taskData = await queryTask(taskId);

    if (taskData.state === 'success') {
      console.log('任务完成！');
      const resultJson = JSON.parse(taskData.resultJson);
      return resultJson.resultUrls[0];
    } else if (taskData.state === 'fail') {
      throw new Error(`任务失败: ${taskData.failMsg || 'Unknown error'}`);
    }

    console.log(`任务状态: ${taskData.state}... (${i + 1}/${maxAttempts})`);
    await sleep(interval);
  }

  throw new Error('任务超时');
}

// 下载并转换为 PNG（从 JPG）
function downloadAndConvert(url, filepath) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith('https') ? https : http;

    proto.get(url, (response) => {
      if (response.statusCode === 200) {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          const buffer = Buffer.concat(chunks);

          // 简单保存为文件（JPG格式）
          // 微信小程序支持JPG格式的TabBar图标
          const jpgPath = filepath.replace('.png', '.jpg');

          fs.writeFile(jpgPath, buffer, (err) => {
            if (err) {
              reject(err);
            } else {
              resolve(jpgPath);
            }
          });
        });
      } else {
        reject(new Error(`下载失败: HTTP ${response.statusCode}`));
      }
    }).on('error', reject);
  });
}

// 延迟函数
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 生成单个图标
async function generateIcon(name, prompt, type = 'normal') {
  console.log(`\n生成图标: ${name} (${type})`);
  console.log(`提示词: ${prompt}`);

  try {
    // 1. 创建任务
    const taskId = await createTask(prompt);
    console.log(`任务创建成功: ${taskId}`);

    // 2. 等待任务完成
    const imageUrl = await waitForTask(taskId);
    console.log(`图片生成成功: ${imageUrl}`);

    // 3. 下载图片
    const suffix = type === 'active' ? '-active' : '';
    const filename = `${name}${suffix}.jpg`;
    const filepath = path.join(__dirname, 'images', filename);

    await downloadAndConvert(imageUrl, filepath);
    console.log(`图片已保存: ${filepath}`);

    // 检查文件大小
    const stats = fs.statSync(filepath);
    const sizeKB = (stats.size / 1024).toFixed(2);
    console.log(`文件大小: ${sizeKB} KB`);

    return filepath;
  } catch (error) {
    console.error(`生成图标 ${name} (${type}) 失败:`, error.message);
    throw error;
  }
}

// 主函数
async function main() {
  console.log('=================================');
  console.log('TabBar 图标生成器 (小尺寸版本)');
  console.log('使用 Nano Banana Pro API');
  console.log('目标: 每个图标 < 40KB');
  console.log('=================================\n');

  // 确保images目录存在
  const imagesDir = path.join(__dirname, 'images');
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
    console.log('创建 images 目录\n');
  }

  // 先删除旧的大文件
  const oldFiles = ['home.png', 'home-active.png', 'list.png', 'list-active.png', 'settings.png', 'settings-active.png'];
  oldFiles.forEach(f => {
    const fp = path.join(imagesDir, f);
    if (fs.existsSync(fp)) {
      fs.unlinkSync(fp);
      console.log(`删除旧文件: ${f}`);
    }
  });
  console.log();

  const results = [];

  // 生成所有图标
  for (const icon of iconPrompts) {
    try {
      // 生成普通图标
      const normalPath = await generateIcon(icon.name, icon.prompt, 'normal');
      results.push({ name: icon.name, path: normalPath, type: 'normal' });

      // 等待一下避免请求过快
      await sleep(2000);

      // 生成激活状态图标
      const activePath = await generateIcon(icon.name, icon.activePrompt, 'active');
      results.push({ name: icon.name, path: activePath, type: 'active' });

      // 每个图标之间等待
      await sleep(3000);
    } catch (error) {
      console.error(`处理 ${icon.name} 时出错:`, error.message);
    }
  }

  // 输出结果
  console.log('\n=================================');
  console.log('生成完成！');
  console.log('=================================\n');

  // 检查文件大小
  console.log('生成的图标文件:');
  let allValid = true;
  results.forEach(r => {
    const stats = fs.statSync(r.path);
    const sizeKB = (stats.size / 1024).toFixed(2);
    const valid = stats.size < 40 * 1024;
    const status = valid ? '✓' : '✗';
    console.log(`  ${status} ${r.name} (${r.type}): ${r.path} - ${sizeKB} KB`);
    if (!valid) allValid = false;
  });

  if (allValid) {
    console.log('\n✓ 所有图标符合微信小程序要求 (< 40KB)');
    console.log('\n注意：图标已保存为 JPG 格式，需要更新 app.json 配置：');
    console.log('  将 iconPath 从 "images/home.png" 改为 "images/home.jpg"');
  } else {
    console.log('\n⚠️  部分图标仍超过 40KB，可能需要进一步优化');
  }
}

// 运行主函数
main().catch(error => {
  console.error('发生错误:', error);
  process.exit(1);
});
