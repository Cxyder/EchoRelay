// An observation is a human claim about the instant before speaking.
// Neither a render directive nor a matching token proves continuous visibility.
export function summarize(trial) {
  const events = trial.events;
  const first = events.find(e => !['launch', 'end', 'relaunch'].includes(e.kind));
  const interrupted = events.some(e => e.kind === 'relaunch' && (!first || e.at <= first.at));
  const delay = first ? first.at - trial.started : null;
  const ended = events.some(e => e.kind === 'end' && (!first || e.at <= first.at));
  const note = trial.note;
  const barriers = [];
  if (!trial.display) barriers.push('no-apl');
  if (!first) barriers.push('no-delivery');
  if (first && first.kind !== trial.prompt) barriers.push('first-request-not-probe');
  if (first && !first.same) barriers.push('different-session');
  if (first && first.document === 'different') barriers.push('different-document');
  if (ended) barriers.push('session-ended');
  if (interrupted) barriers.push('relaunch');
  if (first && delay < trial.minutes * 60_000) barriers.push('early');
  if (!note) barriers.push('missing-observation');
  else {
    if (note.screen !== 'visible') barriers.push('screen-not-confirmed');
    if (note.invocation !== 'bare') barriers.push('bare-phrase-not-confirmed');
    if (first && note.observedAt < first.at) barriers.push('observation-before-event');
    if (note.spoken !== trial.code) barriers.push('spoken-code-not-confirmed');
  }
  return {
    id: trial.id, startUtc: new Date(trial.started).toISOString(),
    mode: trial.mode, targetMinutes: trial.minutes, targetSeconds: trial.minutes * 60,
    aplRequested: Boolean(trial.display),
    prompt: trial.prompt, wordComparison: first?.comparison ?? null,
    wordResolution: first?.kind === 'context' ? null : first?.resolution ?? null,
    contextResult: first?.kind === 'context' ? first.resolution : null,
    firstRequest: first?.kind ?? null, delaySeconds: first ? Math.floor(delay / 1000) : null,
    sameSession: first ? Boolean(first.same) : null, document: first?.document ?? 'unknown',
    endBeforeRequest: ended, observation: note, barriers,
    outcome: !barriers.length ? 'corroborated-at-checkpoint' : 'unconfirmed',
    events: events.map(({ at, ...event }) => ({ ...event, elapsedSeconds: Math.floor((at - trial.started) / 1000) })),
  };
}
