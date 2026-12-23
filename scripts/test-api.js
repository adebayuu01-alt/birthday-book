const http = require('http');

async function testApi() {
  console.log('Sending test wish to http://localhost:8765/api/wishes...');
  const postData = JSON.stringify({
    name: 'Cloud Tester',
    relation: 'Sahabat Online',
    sticker: '🌸',
    message: 'Selamat! Database Supabase PostgreSQL terhubung dan aktif!'
  });

  const req = http.request({
    hostname: 'localhost',
    port: 8765,
    path: '/api/wishes',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  }, (res) => {
    let raw = '';
    res.on('data', chunk => raw += chunk);
    res.on('end', () => {
      console.log('Response Status:', res.statusCode);
      console.log('Response Body:', raw);
    });
  });

  req.on('error', (e) => console.error('Request error:', e));
  req.write(postData);
  req.end();
}

testApi();
