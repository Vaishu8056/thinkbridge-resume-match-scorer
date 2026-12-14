import dotenv from 'dotenv';
dotenv.config();

const key = process.env.AZURE_AI_KEY;
const base = process.env.AZURE_AI_ENDPOINT;

const tests = [
  {
    name: 'GET /models (api-key)',
    url: `${base}/models`,
    method: 'GET',
    headers: { 'api-key': key }
  },
  {
    name: 'POST /responses (api-key)',
    url: `${base}/responses`,
    headers: { 'Content-Type': 'application/json', 'api-key': key },
    body: { input: 'Say OK' }
  },
  {
    name: 'POST /chat/completions?api-version=2024-10-21 (api-key)',
    url: `${base}/chat/completions?api-version=2024-10-21`,
    headers: { 'Content-Type': 'application/json', 'api-key': key },
    body: { model: 'gpt-4o', messages: [{ role: 'user', content: 'Say OK' }] }
  }
];

async function run() {
  for (const t of tests) {
    console.log(`\n--- ${t.name} ---`);
    try {
      const res = await fetch(t.url, {
        method: t.method || 'POST',
        headers: t.headers,
        ...(t.body ? { body: JSON.stringify(t.body) } : {})
      });
      console.log(`Status: ${res.status}`);
      console.log(`Body: ${(await res.text()).slice(0, 400)}`);
    } catch (e) {
      console.log(`Error: ${e.message}`);
    }
  }
}

run();
