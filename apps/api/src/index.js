import express from 'express';
import { PrismaClient } from '@prisma/client';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const app = express();
const db = new PrismaClient();
const cities = ['Buenos Aires', 'Ciudad de México', 'Madrid', 'Santiago de Chile'];
const mcpCityNames = {
  'Ciudad de México': 'Ciudad de Mexico DF',
  'Santiago de Chile': 'Santiago',
};
const tools = ['getWeather', 'getCityTime', 'getWeatherRecommendation'];
const jar = process.env.WEATHER_MCP_JAR;

async function readCity(client, city) {
  const [weather, localTime, recommendation] = await Promise.all(tools.map(async name => {
    const result = await client.callTool({
      name, arguments: { city: mcpCityNames[city] ?? city },
    });
    const value = result.content?.filter(item => item.type === 'text').map(item => item.text).join('\n');
    if (result.isError || !value) throw new Error(`Respuesta MCP inválida para ${city} / ${name}: ${value}`);
    return value;
  }));
  const degrees = weather.match(/(-?\d+(?:[.,]\d+)?)\s*(?:grados|°)/i)?.[1];
  return { city, weather, localTime, recommendation, temperature: degrees === undefined ? null : Number(degrees.replace(',', '.')) };
}

app.get('/api/snapshots', async (_req, res) => {
  const history = await Promise.all(cities.map(city => db.snapshot.findMany({
    where: { city }, orderBy: [{ capturedAt: 'desc' }, { id: 'desc' }], take: 30,
  })));
  res.json({ cities, history: history.flat() });
});

let pending;
async function capture() {
  const client = new Client({ name: 'observatorio-local', version: '1.0.0' });
  client.onerror = error => console.error('weatherLocalSpring:', error.message);
  const transport = new StdioClientTransport({
    command: process.env.WEATHER_MCP_COMMAND || 'java',
    args: ['-jar', jar, '--server.port=0'],
    stderr: 'inherit',
  });
  try {
    await client.connect(transport, { timeout: 60_000 });
    const rows = await Promise.all(cities.map(city => readCity(client, city)));
    const capturedAt = new Date();
    return await db.$transaction(rows.map(row => db.snapshot.create({ data: { ...row, capturedAt } })));
  } finally {
    await transport.close();
  }
}

app.post('/api/refresh', async (_req, res) => {
  if (!jar) return res.status(503).json({ error: 'Configura WEATHER_MCP_JAR en apps/api/.env.' });
  try {
    pending ??= capture().finally(() => { pending = undefined; });
    res.json(await pending);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: 'No fue posible completar la consulta a weatherLocalSpring.' });
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'No fue posible acceder al historial de SQLite.' });
});

app.listen(3001, '127.0.0.1', () => console.log('API disponible en http://127.0.0.1:3001'));
