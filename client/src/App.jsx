import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import IncidentForm from './IncidentForm.jsx';

const NEXT = { open: ['acknowledged', 'Acknowledge'], acknowledged: ['resolved', 'Resolve'], resolved: ['open', 'Reopen'] };

export default function App() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [list, summary] = await Promise.all([api.list(filter), api.stats()]);
    setItems(list);
    setStats(summary);
  }, [filter]);

  useEffect(() => {
    load().catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [load]);

  // Runs a change, reloads, and reports whether it succeeded.
  async function run(action) {
    try {
      setError('');
      await action();
      await load();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  }

  return (
    <main>
      <h1>IncidentDesk</h1>
      {stats && (
        <p>
          {stats.counts.open} open, {stats.counts.acknowledged} acknowledged, {stats.counts.resolved} resolved.
          Mean time to resolve: {stats.meanMinutesToResolve ?? '–'} min
        </p>
      )}
      <IncidentForm onCreate={(data) => run(() => api.create(data))} />
      {error && <p role="alert">{error}</p>}
      <label>
        Show{' '}
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">all</option>
          {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      {loading && <p>Loading…</p>}
      {!loading && !items.length && <p>No incidents here. Report one above.</p>}
      <ul>
        {items.map((item) => (
          <li key={item._id} className={item.severity}>
            <div>
              <strong>{item.title}</strong>
              <small>{item.service}, {item.severity}, {item.status}, {new Date(item.createdAt).toLocaleString()}</small>
              <section className="status-history" aria-label="Status history">
                <strong>Status history</strong>
                {item.history?.length ? (
                  <div className="status-history-entries">
                    {item.history.map((entry, index) => (
                      <div className="status-history-entry" key={`${entry.status}-${entry.at}-${index}`}>
                        <span>{entry.status}</span>
                        <time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time>
                      </div>
                    ))}
                  </div>
                ) : <small>No status history available.</small>}
              </section>
            </div>
            <button onClick={() => run(() => api.move(item._id, NEXT[item.status][0]))}>{NEXT[item.status][1]}</button>
            <button onClick={() => window.confirm('Delete this incident?') && run(() => api.remove(item._id))}>Delete</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
