import { configuration, loadWords } from './model/config.mjs';
import { openJournal } from './model/journal.mjs';
import { controller } from './controller.mjs';
import { formatMinutes } from './view/interval.mjs';
import { localReviewer } from './model/local.mjs';
import { endpoint } from './http.mjs';

process.umask(0o077);
const config = configuration(process.env);
const vocabulary = loadWords();
const journal = openJournal(config.filename);
const reviewer = config.localContext ? localReviewer() : null;
const handle = controller({ journal, vocabulary, reviewer, word: config.word, mode: config.mode, minutes: config.minutes });
const server = endpoint(config.skill, handle);
server.listen(8080, '0.0.0.0', () => {
  console.log('EchoRelay listening on :8080 · ' + config.mode + ' · ' + formatMinutes(config.minutes));
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => journal.close()));
}
