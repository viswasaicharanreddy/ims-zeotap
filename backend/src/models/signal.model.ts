import mongoose, { Schema, Document } from 'mongoose';
import { Signal, WorkItem, RCA } from './types';

// ─── Signal (Audit Log / Data Lake) ──────────────────────────────────────────
export interface SignalDocument extends Omit<Signal, 'id'>, Document {
  id: string;
}

const SignalSchema = new Schema<SignalDocument>(
  {
    id: { type: String, required: true, index: true },
    componentId: { type: String, required: true, index: true },
    componentType: { type: String, required: true },
    errorCode: { type: String, required: true },
    message: { type: String, required: true },
    severity: { type: String, required: true, enum: ['P0', 'P1', 'P2', 'P3'] },
    timestamp: { type: Date, required: true, index: true },
    workItemId: { type: String, index: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { collection: 'signals', timestamps: false }
);

// TTL index: auto-expire raw signals after 30 days
SignalSchema.index({ timestamp: 1 }, { expireAfterSeconds: 30 * 24 * 3600 });
// Compound index for efficient componentId+time queries
SignalSchema.index({ componentId: 1, timestamp: -1 });

export const SignalModel = mongoose.model<SignalDocument>('Signal', SignalSchema);
