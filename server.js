// server.js
const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');

const app = express();
const PORT = process.env.PORT || 3000;

// 启用 JSON 解析（虽然本例用不到）
app.use(express.json());

// 定义 /api/balance 路由
app.get('/api/balance', async (req, res) => {
  const { mid } = req.query;

  // 参数校验
  if (!mid || typeof mid !== 'string' || !/^\d+$/.test(mid)) {
    return res.status(400).json({ error: 'Invalid or missing mid (must be digits)' });
  }

  try {
    const url = `http://www.wap.cnyiot.com/nat/pay.aspx?mid=${mid}`;
    
    // 设置超时防止卡死（Render 免费实例有资源限制）
    const response = await axios.get(url, { timeout: 8000 });

    const $ = cheerio.load(response.data);
    const pageText = $('body').text(); // 提取全文

    // 使用正则匹配“剩余电量:XX.XXkWh”
    const match = pageText.match(/剩余电量:\s*([\d.]+)kWh/);
    const balance = match ? match[1] : null;

    if (balance === null) {
      return res.status(404).json({ error: 'Balance not found on page' });
    }

    res.json({ mid, balance });
  } catch (error) {
    console.error('Error fetching balance:', error.message);
    res.status(500).json({ 
      error: 'Failed to fetch or parse balance',
      details: error.message 
    });
  }
});

// 健康检查路由（Render 推荐）
app.get('/', (req, res) => {
  res.send('Power Balance API is running!');
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});