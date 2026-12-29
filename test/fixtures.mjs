import { controller } from '../src/controller.mjs';
import { openJournal } from '../src/model/journal.mjs';
import { loadWords } from '../src/model/config.mjs';

export const skill = 'amzn1.ask.skill.11111111-2222-4333-8444-555555555555';
export const origin = Date.parse('2026-01-03T22:30:00Z');
export const hours = n => n * 3600000;

export function rig(t, options = {}) {
  const { mode = 'passive', minutes = 480, display = true, db = ':memory:' } = options;
  let clock = origin;
  let sequence = 0;
  let journal;
  let handle;
  function setup() {
    journal = openJournal(db);
    handle = controller({ journal, vocabulary: loadWords(), mode, minutes, word: options.word, reviewer: options.reviewer, now: () => clock });
  }
  setup();
  t.after(() => journal.close());
  function message(kind = 'launch', attrs = {}) {
    const { device = 'echo-alpha', uid = 'user-alpha', session = 'session-alpha',
      token, fresh = kind === 'launch', slots = {}, reason = 'USER_INITIATED' } = attrs;
    const user = { userId: uid };
    const application = { applicationId: skill };
    const request = { timestamp: new Date(clock).toISOString(), locale: 'it-IT', requestId: 'message-' + ++sequence };
    if (kind === 'launch') request.type = 'LaunchRequest';
    else if (kind === 'end') Object.assign(request, { type: 'SessionEndedRequest', reason });
    else Object.assign(request, { type: 'IntentRequest', intent: { name: kind, slots } });
    return { version: '1.0', request, session: { user, application, sessionId: session, new: fresh },
      context: { System: { user, application, device: { deviceId: device,
        supportedInterfaces: display ? { 'Alexa.Presentation.APL': { runtime: { maxVersion: '1.9' } } } : {} } },
        ...(token ? { 'Alexa.Presentation.APL': { token } } : {}) },
    };
  }
  return {
    message, send: (kind, attrs) => handle(message(kind, attrs)).response,
    submit: envelope => handle(envelope).response,
    dispatch: async (envelope, options) => (await handle(envelope, options)).response,
    advance: ms => { clock += ms; },
    report: id => journal.list(clock, id),
    note: (id, screen, invocation, spoken) => journal.observe(id, screen, invocation, spoken, clock),
    restart: () => { journal.close(); setup(); },
  };
}
