import { createServer } from 'node:http';
import sdk from 'ask-sdk-express-adapter';
import { empty } from './view/reply.mjs';

const MAX_BYTES = 192 * 1024;
const supported = new Set(['LaunchRequest', 'IntentRequest', 'SessionEndedRequest']);

export function accepts(envelope, skill, now) {
  const request = envelope?.request;
  const system = envelope?.context?.System;
  const session = envelope?.session;
  const timestamp = Date.parse(request?.timestamp);
  if (!Number.isFinite(timestamp) || Math.abs(now - timestamp) > 150_000 ||
      !request?.requestId || system?.application?.applicationId !== skill) return false;
  if (!supported.has(request.type)) return true;
  return Boolean(session?.application?.applicationId === skill && session.sessionId &&
    system.device?.deviceId && system.user?.userId && session.user?.userId === system.user.userId);
}

function send(res, status, value) {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function bodyOf(req) {
  const parts = [];
  let length = 0;
  for await (const part of req) {
    length += part.length;
    if (length > MAX_BYTES) return null;
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8');
}

async function withinBudget(promise) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Verification took too long')), 5500);
    })]);
  } finally { clearTimeout(timer); }
}

export function endpoint(skill, handle) {
  const signature = new sdk.SkillRequestSignatureVerifier();
  const timestamp = new sdk.TimestampVerifier();
  const server = createServer(async (req, res) => {
    // Keep room for the network trip to/from Alexa. Verification uses the same budget.
    const deadline = performance.now() + 6300;
    res.setTimeout(8000, () => res.destroy());
    if (req.method === 'GET' && req.url === '/healthz') return send(res, 200, { ok: true });
    if (req.method !== 'POST' || req.url !== '/alexa') return send(res, 404, {});
    if (Number(req.headers['content-length']) > MAX_BYTES) return send(res, 413, {});
    let envelope;
    try {
      const raw = await bodyOf(req);
      if (raw === null) return send(res, 413, {});
      envelope = JSON.parse(raw);
      if (!accepts(envelope, skill, Date.now())) return send(res, 400, {});
      await timestamp.verify(raw);
      // The SDK validates the certificate chain and the signature over the unmodified body.
      await withinBudget(signature.verify(raw, req.headers));
    } catch {
      return send(res, 400, {});
    }
    try {
      const type = envelope.request.type;
      if (!supported.has(type)) {
        if (type === 'System.ExceptionEncountered' || type === 'Alexa.Presentation.APL.RuntimeError') {
          console.warn('Alexa reported a rendering or response error. Check the developer console.');
        }
        return send(res, 200, empty());
      }
      return send(res, 200, await handle(envelope, { deadline }));
    } catch {
      console.error('Unable to handle signed request. Check the data volume and configuration.');
      return send(res, 500, {});
    }
  });
  server.requestTimeout = 8000;
  server.headersTimeout = 7000;
  return server;
}
