const http = require('http');
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'public', 'assets', 'photos', 'couple-1.png');
const fileData = fs.readFileSync(filePath);
const boundary = '----WebKitFormBoundaryTest123';

const head = `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="couple-1.png"\r\nContent-Type: image/png\r\n\r\n`;
const tail = `\r\n--${boundary}--\r\n`;
const body = Buffer.concat([Buffer.from(head), fileData, Buffer.from(tail)]);

const req = http.request({
  hostname: 'localhost',
  port: 8765,
  path: '/api/upload',
  method: 'POST',
  headers: {
    'Content-Type': `multipart/form-data; boundary=${boundary}`,
    'Content-Length': body.length
  }
}, (res) => {
  let responseData = '';
  res.on('data', chunk => responseData += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response:', responseData);
  });
});

req.on('error', err => console.error('Upload test error:', err));
req.write(body);
req.end();
