const token = process.env.AUTH_TOKEN;
if (!token) {
  console.error("Set AUTH_TOKEN in the environment before running this check.");
  process.exitCode = 1;
} else {

fetch('http://localhost:8081/api/products', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
})
.then(async res => {
  const text = await res.text();
  console.log('Status:', res.status, res.statusText);
  console.log('Headers:', Object.fromEntries(res.headers.entries()));
  console.log('Body:', text || '(empty)');
  if (text) {
    try {
      console.log('JSON:', JSON.stringify(JSON.parse(text), null, 2));
    } catch {
      console.log('(not JSON)');
    }
  }
})
.catch(err => console.error('Fetch error:', err.message));
}
