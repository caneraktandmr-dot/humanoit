import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_WORKFLOWS,
  defaultParamsForWorkflow,
  enqueueAiJob,
  getAiWorkflow,
  listAiJobs,
  loadAi3dConfig,
  pingAi3dBackend,
  removeAiJob,
  saveAi3dConfig,
  submitAiJobToBackend,
  updateAiJobStatus,
} from '../../src/app/ai-3d-lab.js';

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

test('AI 3D Lab exposes all 8 Open3DStudio workflows with defaults', () => {
  assert.equal(AI_WORKFLOWS.length, 8);
  const wf = getAiWorkflow('mesh-uv-unwrapping');
  assert.equal(wf.id, 'mesh-uv-unwrapping');
  const params = defaultParamsForWorkflow('mesh-uv-unwrapping');
  assert.equal(params.atlasSize, '2048');
});

test('config and job queue persist cleanly in localStorage', () => {
  mem.clear();
  saveAi3dConfig({ endpoint: 'http://localhost:9000/', apiKey: 'test-key' });
  const cfg = loadAi3dConfig();
  assert.equal(cfg.endpoint, 'http://localhost:9000');

  const job = enqueueAiJob('auto-rigging', { skeletonType: 'humanoid' }, { characterName: 'Petite 01' });
  assert.equal(listAiJobs().length, 1);
  assert.equal(job.status, 'queued');

  updateAiJobStatus(job.id, 'submitted', 'ok');
  assert.equal(listAiJobs()[0].status, 'submitted');

  removeAiJob(job.id);
  assert.equal(listAiJobs().length, 0);
});

test('pingAi3dBackend and submitAiJobToBackend use configured endpoint', async () => {
  const ping = await pingAi3dBackend(
    { endpoint: 'http://localhost:7842' },
    async (url) => ({ ok: url.endsWith('/health'), status: 200 }),
  );
  assert.equal(ping.ok, true);

  let calledUrl = '';
  const job = enqueueAiJob('mesh-generation', { prompt: 'armored knight' }, { characterName: 'Hero' });
  const res = await submitAiJobToBackend(
    job,
    { endpoint: 'http://localhost:7842', apiKey: 'abc' },
    async (url, init) => {
      calledUrl = url;
      assert.equal(init.method, 'POST');
      assert.equal(init.headers.Authorization, 'Bearer abc');
      return { ok: true, status: 200, json: async () => ({ taskId: 't-1' }) };
    },
  );
  assert.equal(calledUrl, 'http://localhost:7842/api/v1/mesh-generation');
  assert.equal(res.taskId, 't-1');
});
