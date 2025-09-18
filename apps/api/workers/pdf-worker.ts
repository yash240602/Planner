#!/usr/bin/env node
import { createPDFWorker } from '../src/queues/pdf-queue';

console.log('🔄 PDF Worker started...');

const worker = createPDFWorker();

worker.on('completed', (job) => {
  console.log(`✅ PDF job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  console.error(`❌ PDF job ${job?.id} failed:`, err);
});

process.on('SIGTERM', async () => {
  console.log('📴 PDF Worker shutting down...');
  await worker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('📴 PDF Worker shutting down...');
  await worker.close();
  process.exit(0);
});