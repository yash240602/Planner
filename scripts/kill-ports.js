#!/usr/bin/env node
const { execSync } = require('node:child_process');

const ports = process.argv.slice(2);

for (const p of ports) {
  try {
    execSync(`lsof -ti :${p} | xargs -r kill -9`, { stdio: 'inherit' });
    console.log(`✅ Killed processes on port ${p}`);
  } catch (error) {
    console.log(`ℹ️  No processes found on port ${p}`);
  }
}