const http = require('http');

http.get('http://localhost:8765/api/data', (res) => {
  let raw = '';
  res.on('data', chunk => raw += chunk);
  res.on('end', () => {
    const data = JSON.parse(raw);
    console.log('API Source:', data.source);
    console.log('Total Wishes from Supabase:', data.data?.friendsWishes?.length);
    console.log('Latest Wish:', data.data?.friendsWishes?.[0]);
  });
});
