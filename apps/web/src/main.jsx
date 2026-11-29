import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const number = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });
const degrees = value => value == null ? '—' : number.format(value) + ' °C';
const date = value => new Date(value).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' });
const colors = ['#6847eb', '#188eae', '#aa529b', '#167f65'];

async function request(path, options) {
  const response = await fetch('/api/' + path, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'La API no está disponible.');
  }
  return response.json();
}

function TemperatureChart({ rows }) {
  const values = rows.flatMap(row => row.temperature == null ? [] : [row.temperature]);
  if (!values.length) return <p className="empty">Las temperaturas aparecerán después de actualizar.</p>;
  const min = Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const zero = -min / (max - min) * 100;
  return <div className="bars">{rows.map((row, index) => {
    const value = row.temperature;
    const size = value == null ? 0 : Math.abs(value) / (max - min) * 100;
    return <div className="bar-row" key={row.city}>
      <span>{row.city}</span>
      <div className="track" aria-hidden="true"><i style={{ left: zero + '%'}}/><b style={{ left: (value < 0 ? zero - size : zero) + '%', width: size + '%', background: colors[index] }}/></div>
      <strong>{degrees(value)}</strong>
    </div>;
  })}</div>;
}

function History({ rows, city, setCity, cities }) {
  const selected = rows.filter(row => row.city === city);
  const points = selected.filter(row => row.temperature != null).reverse();
  const min = Math.min(...points.map(row => row.temperature));
  const span = Math.max(1, Math.max(...points.map(row => row.temperature)) - min);
  const coordinates = points.map((row, index) => [12 + index / Math.max(1, points.length - 1) * 376, 90 - (row.temperature - min) / span * 75]);
  return <section className="panel">
    <div className="section-title"><h2>Evolución</h2><select aria-label="Ciudad del historial" value={city} onChange={e => setCity(e.target.value)}>{cities.map(name => <option key={name}>{name}</option>)}</select></div>
    {points.length > 1 && <svg viewBox="0 0 400 105" role="img" aria-label={'Evolución de la temperatura en ' + city}>
      <polyline points={coordinates.map(point => point.join(',')).join(' ')} fill="none" stroke="#6847eb" strokeWidth="2"/>
      {coordinates.map(([x,y], i) => <circle key={points[i].id} cx={x} cy={y} r="3" fill="#6847eb"><title>{date(points[i].capturedAt)} · {degrees(points[i].temperature)}</title></circle>)}
    </svg>}
    {points.length < 2 && <p className="empty">Se necesitan dos capturas con temperatura para mostrar la evolución.</p>}
    {selected.length > 0 && <div className="scroll history"><table><thead><tr><th>Captura</th><th>Temperatura</th></tr></thead><tbody>{selected.map(row => <tr key={row.id}><td>{date(row.capturedAt)}</td><td>{degrees(row.temperature)}</td></tr>)}</tbody></table></div>}
  </section>;
}

function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('weather-theme') === 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('weather-theme', dark ? 'dark' : 'light');
  }, [dark]);
  const [data, setData] = useState({ cities: [], history: [] });
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  async function load(refresh = false) {
    setBusy(true);
    setError('');
    try {
      if (refresh) await request('refresh', { method: 'POST' });
      setData(await request('snapshots'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => { load(); }, []);
  const latest = data.cities.map(name => data.history.find(row => row.city === name) ?? { city: name });
  const lastCapture = latest.map(row => row.capturedAt).filter(Boolean).sort().at(-1);

  return <><header className="mast"><div className="wrap"><span className="brand"><span aria-hidden="true">☀</span> Observatorio local</span><div className="mast-actions"><span className="source">weatherLocalSpring</span><button type="button" className="theme-switch" role="switch" aria-checked={dark} aria-label="Modo oscuro" onClick={() => setDark(value => !value)}><span className="switch-track" aria-hidden="true"/><span aria-hidden="true">{dark ? 'Oscuro' : 'Claro'}</span></button></div></div></header>
    <main className="wrap">
      <div className="hero"><div><h1>Clima por ciudad</h1><p>{lastCapture ? 'Última captura · ' + date(lastCapture) : 'Consulta el clima, la hora local y qué ropa llevar.'}</p></div><button disabled={busy} onClick={() => load(true)}>{busy ? 'Cargando…' : '↻ Actualizar datos'}</button></div>
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="cards">{latest.map((row, i) => <article className="card" key={row.city} style={{ '--accent': colors[i] }}>
        <h2><i/>{row.city}</h2><strong>{degrees(row.temperature)}</strong><p>{row.localTime?.replace(/^Hora local en .*?:\s*/i, '') || 'Sin captura'}</p>
      </article>)}</div>
      <div className="grid"><section className="panel"><h2>Comparación de temperaturas</h2><TemperatureChart rows={latest}/></section>
      <History rows={data.history} cities={data.cities} city={city || data.cities[0] || ''} setCity={setCity}/></div>
      <section className="panel"><h2>Detalle por ciudad</h2><div className="scroll"><table><thead><tr><th>Ciudad</th><th>Clima</th><th>Hora local</th><th>Recomendación de ropa</th></tr></thead>
      <tbody>{latest.map(row => <tr key={row.city}><th scope="row">{row.city}</th><td>{row.weather || '—'}</td><td>{row.localTime || '—'}</td><td>{row.recommendation || '—'}</td></tr>)}</tbody></table></div></section>
    </main></>;
}

createRoot(document.getElementById('root')).render(<App/>);
