import { useState } from 'react';

const EMPTY = { title: '', service: '', severity: 'medium' };

export default function IncidentForm({ onCreate }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    if (await onCreate(form)) setForm(EMPTY);
    setSaving(false);
  }

  return (
    <form onSubmit={submit}>
      <input name="title" aria-label="Title" placeholder="What is broken?" value={form.title} onChange={update} required minLength={5} maxLength={120} />
      <input name="service" aria-label="Service" placeholder="Service name" value={form.service} onChange={update} required maxLength={60} />
      <select name="severity" aria-label="Severity" value={form.severity} onChange={update}>
        {['low', 'medium', 'high', 'critical'].map((s) => <option key={s}>{s}</option>)}
      </select>
      <button disabled={saving}>{saving ? 'Saving…' : 'Report incident'}</button>
    </form>
  );
}
