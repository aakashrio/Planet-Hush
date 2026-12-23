// Tiny Chrome DevTools client: enough to drive a page in Chrome or in the app.
export async function connect(port, find = (t) => t.type === 'page') {
  let target;
  for (let i = 0; i < 160 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(find); } catch { /* not ready */ }
    if (!target) await new Promise((r) => setTimeout(r, 250));
  }
  if (!target) throw new Error(`No page on port ${port}`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0; const waiting = new Map(); const errors = []; const events = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    events.get(m.method)?.(m.params);
    const w = waiting.get(m.id); if (!w) return;
    waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result);
  };
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  const run = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return { send, run, errors, on: (name, f) => events.set(name, f), close: () => ws.close() };
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
