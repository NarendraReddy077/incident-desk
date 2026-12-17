import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';

let db;
before(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await db.stop();
});

const valid = { title: 'API latency spike', service: 'payments', severity: 'high' };

test('rejects invalid input', async () => {
  const res = await request(app).post('/api/incidents').send({ title: 'x' });
  assert.equal(res.status, 400);
});

test('runs the incident lifecycle and updates stats', async () => {
  const { body } = await request(app).post('/api/incidents').send({ ...valid, status: 'resolved' }).expect(201);
  assert.equal(body.status, 'open');
  const url = `/api/incidents/${body._id}/status`;
  await request(app).patch(url).send({ status: 'resolved' }).expect(409);
  await request(app).patch(url).send({ status: 'acknowledged' }).expect(200);
  const done = await request(app).patch(url).send({ status: 'resolved' }).expect(200);
  assert.equal(done.body.history.length, 3);
  const stats = await request(app).get('/api/stats').expect(200);
  assert.equal(stats.body.counts.resolved, 1);
});

test('handles bad and missing ids', async () => {
  await request(app).delete('/api/incidents/abc').expect(400);
  await request(app).delete(`/api/incidents/${new mongoose.Types.ObjectId()}`).expect(404);
});

test('reopening clears resolvedAt and adds one history entry', async () => {
  const { body } = await request(app).post('/api/incidents').send(valid).expect(201);
  const url = `/api/incidents/${body._id}/status`;
  await request(app).patch(url).send({ status: 'acknowledged' }).expect(200);
  await request(app).patch(url).send({ status: 'resolved' }).expect(200);
  const res = await request(app).patch(url).send({ status: 'open' }).expect(200);
  assert.equal(res.body.resolvedAt, null);
  assert.equal(res.body.history.length, 4);
});

test('rejects bad ids and bad status values on PATCH', async () => {
  const patch = (id, body) => request(app).patch(`/api/incidents/${id}/status`).send(body);
  await patch('abc', { status: 'acknowledged' }).expect(400);
  await patch(new mongoose.Types.ObjectId(), { status: 'acknowledged' }).expect(404);
  const { body } = await request(app).post('/api/incidents').send(valid).expect(201);
  for (const payload of [{}, { status: null }, { status: 'closed' }]) {
    await patch(body._id, payload).expect(409);
  }
});