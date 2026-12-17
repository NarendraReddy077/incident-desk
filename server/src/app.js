import express from 'express';
import cors from 'cors';
import { Incident, TRANSITIONS } from './incident.js';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '10kb' }));

const fail = (status, message) => Object.assign(new Error(message), { status });
// Express 4 does not catch rejected promises, so forward them to the error handler.
const wrap = (handler) => (req, res, next) => handler(req, res).catch(next);

app.get('/api/incidents', wrap(async (req, res) => {
  const filter = {};
  const { status } = req.query;
  if (status) {
    if (!Object.hasOwn(TRANSITIONS, status)) throw fail(400, 'Unknown status filter');
    filter.status = status;
  }
  res.json(await Incident.find(filter).sort({ createdAt: -1 }).limit(100));
}));

app.get('/api/stats', wrap(async (req, res) => {
  const [byStatus, [resolved]] = await Promise.all([
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { status: 'resolved' } },
      { $group: { _id: null, ms: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
    ]),
  ]);
  const counts = { open: 0, acknowledged: 0, resolved: 0 };
  byStatus.forEach(({ _id, count }) => { counts[_id] = count; });
  res.json({ counts, meanMinutesToResolve: resolved ? Math.round(resolved.ms / 60000) : null });
}));

app.post('/api/incidents', wrap(async (req, res) => {
  // Pick fields explicitly so clients cannot set status or timestamps.
  const { title, service, severity } = req.body ?? {};
  const incident = await Incident.create({ title, service, severity, history: [{ status: 'open' }] });
  res.status(201).json(incident);
}));

app.patch('/api/incidents/:id/status', wrap(async (req, res) => {
  const { status } = req.body ?? {};
  const current = await Incident.findById(req.params.id);
  if (!current) throw fail(404, 'Incident not found');
  if (!TRANSITIONS[current.status]?.includes(status)) {
    throw fail(409, `Cannot move from ${current.status} to ${status}`);
  }
  // Matching on the old status stops two users from applying the same change twice.
  const updated = await Incident.findOneAndUpdate(
    { _id: current._id, status: current.status },
    {
      $set: { status, resolvedAt: status === 'resolved' ? new Date() : null },
      $push: { history: { status, at: new Date() } },
    },
    { new: true }
  );
  if (!updated) throw fail(409, 'Incident changed, please refresh');
  res.json(updated);
}));

app.delete('/api/incidents/:id', wrap(async (req, res) => {
  if (!(await Incident.findByIdAndDelete(req.params.id))) throw fail(404, 'Incident not found');
  res.status(204).end();
}));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid value or id' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});
