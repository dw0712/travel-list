// generate-icons.js - 使用 Nano Banana Pro API 生成 TabBar 图标

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

// API 配置
const API_KEY = '62144a488b8ab55ea445d561e64d0a55';
const BASE_URL = 'api.kie.ai';
const CREATE_TASK_PATH = '/api/v1/jobs/createTask';
const QUERY_TASK_PATH = '/api/v1/jobs/recordInfo';

// 图标配置 - 每个图标的提示词
const iconPrompts = [
  {
    name: 'home',
    prompt: 'Simple minimalist home icon, line art style, white background, clean design, mobile app icon, green color accent, vector style, isolated on white',
    activePrompt: 'Simple minimalist home icon, filled style, white background, clean design, mobile app icon, bright green color, solid filled, isolated on white'
  },
  {
    name: 'list',
    prompt: 'Simple minimalist checklist/list icon, line art style, white background, clean design, mobile app icon, green color accent, vector style, isolated on white',
    activePrompt: 'Simple minimalist checklist/list icon, filled style, white background, clean design, mobile app icon, bright green color, solid filled, isolated on white'
  },
  {
    name: 'settings',
    prompt: 'Simple minimalist gear/settings icon, line art style, white background, clean design, mobile app icon, green color accent, vector style, isolated on white',
    activePrompt: 'Simple minimalist gear/settings icon, filled style, white background, clean design, mobile app icon, bright green color, solid filled, isolated on white'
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
      output_format: 'png'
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

// 下载图片
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(filepath);

    proto.get(url, (response) => {
      if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      } else {
        file.close();
        fs.unlink(filepath, () => {});
        reject(new Error(`下载失败: HTTP ${response.statusCode}`));
      }
    }).on('error', (err) => {
      file.close();
      fs.unlink(filepath, () => {});
      reject(err);
    });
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
    const filename = `${name}${suffix}.png`;
    const filepath = path.join(__dirname, 'images', filename);

    await downloadImage(imageUrl, filepath);
    console.log(`图片已保存: ${filepath}`);

    return filepath;
  } catch (error) {
    console.error(`生成图标 ${name} (${type}) 失败:`, error.message);
    throw error;
  }
}

// 主函数
async function main() {
  console.log('=================================');
  console.log('TabBar 图标生成器');
  console.log('使用 Nano Banana Pro API');
  console.log('=================================\n');

  // 确保images目录存在
  const imagesDir = path.join(__dirname, 'images');
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
    console.log('创建 images 目录\n');
  }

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
  console.log('生成的图标文件:');
  results.forEach(r => {
    console.log(`  - ${r.name} (${r.type}): ${r.path}`);
  });

  console.log('\n请检查 images 目录中的图标文件。');
  console.log('如果需要调整图标样式，可以修改 iconPrompts 数组中的 prompt。');
}

// 运行主函数
main().catch(error => {
  console.error('发生错误:', error);
  process.exit(1);
});
