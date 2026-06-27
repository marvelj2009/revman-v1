import React, { useEffect, useState } from 'react';
import { api } from './api.js';

const C = {
  green: '#4C9A2A', deep: '#2E5E1E', slate: '#1F2933',
  surface: '#F5F7F4', danger: '#C62828', border: '#dfe6df',
};

const styles = {
  app: { fontFamily: 'Inter, system-ui, sans-serif', color: C.slate, background: C.surface, minHeight: '100vh' },
  header: { background: C.deep, color: '#fff', padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  main: { maxWidth: 980, margin: '24px auto', padding: '0 16px', display: 'grid', gap: 20 },
  card: { background: '#fff', border: `1px solid ${C.border}`, borderRadius: 10, padding: 20 },
  kpis: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 },
  kpi: { background: '#fff', border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 },
  kpiVal: { fontSize: 26, fontWeight: 700, color: C.deep, fontVariantNumeric: 'tabular-nums' },
  input: { width: '100%', padding: 9, border: `1px solid ${C.border}`, borderRadius: 6, marginTop: 4, boxSizing: 'border-box' },
  btn: { background: C.green, color: '#fff', border: 0, padding: '10px 16px', borderRadius: 6, cursor: 'pointer', fontWeight: 600 },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  th: { textAlign: 'left', padding: '8px 10px', borderBottom: `2px solid ${C.border}`, fontSize: 13, color: '#5b6b5b' },
  td: { padding: '8px 10px', borderBottom: `1px solid ${C.border}`, fontVariantNumeric: 'tabular-nums' },
  err: { color: C.danger, fontSize: 14 },
};

function Login({ onLogin }) {
  const [email, setEmail] = useState('finance@onma.gov.gh');
  return (
    <div style={{ ...styles.app, display: 'grid', placeItems: 'center' }}>
      <div style={{ ...styles.card, width: 340 }}>
        <h2 style={{ color: C.deep, marginTop: 0 }}>IOAMRS Admin</h2>
        <label>Email<input style={styles.input} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Password<input style={styles.input} type="password" defaultValue="demo" /></label>
        <p style={{ fontSize: 12, color: '#777' }}>Demo login — production uses OAuth2 + MFA (see SRS FR-IAM-3).</p>
        <button style={{ ...styles.btn, width: '100%' }} onClick={() => onLogin(email)}>Sign in</button>
      </div>
    </div>
  );
}

function Dashboard({ user, onLogout }) {
  const [structures, setStructures] = useState([]);
  const [form, setForm] = useState({ type: 'billboard', zoneClass: 'A', widthM: 6, heightM: 3 });
  const [lastBill, setLastBill] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.listStructures().then((r) => setStructures(r.data)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const register = async () => {
    setError('');
    try {
      const r = await api.registerStructure({
        ...form, widthM: Number(form.widthM), heightM: Number(form.heightM), advertiserId: 'adv-demo',
      });
      setLastBill(r.bill);
      load();
    } catch (e) { setError(e.message); }
  };

  return (
    <div style={styles.app}>
      <div style={styles.header}>
        <strong>IOAMRS · Okwaikwei North Municipal Assembly</strong>
        <span>{user} · <a style={{ color: '#cde' }} href="#" onClick={onLogout}>logout</a></span>
      </div>
      <div style={styles.main}>
        <div style={styles.kpis}>
          <div style={styles.kpi}><div>Registered structures</div><div style={styles.kpiVal}>{structures.length}</div></div>
          <div style={styles.kpi}><div>Active permits</div><div style={styles.kpiVal}>{structures.filter((s) => s.status === 'active').length}</div></div>
          <div style={styles.kpi}><div>Last bill</div><div style={styles.kpiVal}>{lastBill ? `GHS ${lastBill.amountGhs}` : '—'}</div></div>
        </div>

        <div style={styles.card}>
          <h3 style={{ marginTop: 0, color: C.deep }}>Register advertising structure</h3>
          <div style={styles.row}>
            <label>Type
              <select style={styles.input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="billboard">Billboard</option>
                <option value="banner">Banner</option>
                <option value="signboard">Signboard</option>
              </select>
            </label>
            <label>Zone class<input style={styles.input} value={form.zoneClass} onChange={(e) => setForm({ ...form, zoneClass: e.target.value })} /></label>
            <label>Width (m)<input style={styles.input} type="number" value={form.widthM} onChange={(e) => setForm({ ...form, widthM: e.target.value })} /></label>
            <label>Height (m)<input style={styles.input} type="number" value={form.heightM} onChange={(e) => setForm({ ...form, heightM: e.target.value })} /></label>
          </div>
          <p style={{ fontSize: 13, color: '#5b6b5b' }}>The fee engine auto-generates the bill on registration (FR-BILL-2).</p>
          <button style={styles.btn} onClick={register}>Register & generate bill</button>
          {error && <p style={styles.err}>{error}</p>}
        </div>

        <div style={styles.card}>
          <h3 style={{ marginTop: 0, color: C.deep }}>Structures</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={styles.th}>Type</th><th style={styles.th}>Zone</th><th style={styles.th}>Size</th><th style={styles.th}>Status</th></tr></thead>
            <tbody>
              {structures.map((s) => (
                <tr key={s.id}>
                  <td style={styles.td}>{s.type}</td>
                  <td style={styles.td}>{s.zoneClass || '—'}</td>
                  <td style={styles.td}>{s.widthM && s.heightM ? `${s.widthM}×${s.heightM} m` : '—'}</td>
                  <td style={styles.td}>{s.status}</td>
                </tr>
              ))}
              {structures.length === 0 && <tr><td style={styles.td} colSpan={4}>No structures yet — register one above.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  return user ? <Dashboard user={user} onLogout={() => setUser(null)} /> : <Login onLogin={setUser} />;
}
