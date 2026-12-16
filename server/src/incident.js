import mongoose from 'mongoose';

export const SEVERITIES = ['low', 'medium', 'high', 'critical'];

// Allowed status changes. Anything not listed here is rejected.
export const TRANSITIONS = {
  open: ['acknowledged'],
  acknowledged: ['resolved'],
  resolved: ['open'],
};

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    service: { type: String, required: true, trim: true, maxlength: 60 },
    severity: { type: String, required: true, enum: SEVERITIES },
    status: { type: String, enum: Object.keys(TRANSITIONS), default: 'open' },
    resolvedAt: { type: Date, default: null },
    history: [{ _id: false, status: String, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

export const Incident = mongoose.model('Incident', schema);
