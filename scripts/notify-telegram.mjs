// Message Telegram envoyé à la fin de la mise à jour quotidienne de l'Assemblée.
//
// Aucune dépendance : le script doit marcher même quand `npm ci` a échoué. Identifiants lus dans
// l'environnement (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID), jamais écrits dans le dépôt ni affichés.
// Rien de nouveau = aucun message. `--dry-run` affiche le message sans l'envoyer.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const SITE = 'https://politheque.revaamp.com';
const INDEX = 'src/assemblee/data/scrutins-index.json';
const MAX_LISTED = 5;
const MAX_TITLE = 140;

const shorten = (text) => {
  const clean = text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.$/, '')
    // Formule longue et répétée, qui masquerait les auteurs de la motion.
    .replace(
      /^la motion de censure déposée en application de .*? de la Constitution par /,
      'motion de censure de '
    );
  const capital = clean.charAt(0).toUpperCase() + clean.slice(1);
  return capital.length <= MAX_TITLE ? capital : `${capital.slice(0, MAX_TITLE - 1).trimEnd()}…`;
};

const count = (n, one, many) => `${n} ${n > 1 ? many : one}`;

const voteLine = (s) => {
  const { pour, contre, requis } = s.synthese;
  // Motion de censure : seuls les votes « pour » sont recensés, face à la majorité requise.
  const score =
    s.categorie === 'censure' ? `${pour} pour, ${requis} requis` : `${pour} pour, ${contre} contre`;
  return [
    `• ${shorten(s.titre)}`,
    `  ${s.adopte ? 'Adoption' : 'Rejet'} (${score})`,
    `  ${SITE}/assemblee/scrutins/${s.numero}`,
  ].join('\n');
};

/** Cause de l'échec en une phrase, et ce qu'il faut faire. */
export const explainFailure = ({ outcomes, log }) => {
  const failed = (step) => outcomes[step] === 'failure';
  if (failed('extraction')) {
    if (log.includes('téléchargement impossible')) {
      return "Le serveur de l'Assemblée n'a pas répondu, même après plusieurs essais. Rien à faire : nouvel essai demain.";
    }
    if (log.includes('garde-fou : régression')) {
      return "Les données de l'Assemblée sont incohérentes aujourd'hui. Rien à faire, sauf si cela dure plus de 3 jours.";
    }
    if (log.includes('la liste fermée ne reconnaît pas')) {
      return "Un vote important a un titre que nos règles ne reconnaissent pas. À regarder si cela se répète demain : l'Assemblée corrige parfois le titre.";
    }
    return "L'extraction des données a échoué pour une raison inconnue. À regarder.";
  }
  if (failed('tests')) {
    if (log.includes('exactly its official number of members')) {
      return 'Les effectifs des groupes ne collent pas avec la source. Rien à faire, sauf si cela dure plus de 3 jours.';
    }
    return 'Un test du site a échoué. À regarder.';
  }
  if (failed('push')) {
    return 'La publication a échoué, souvent parce que le site a été modifié au même moment. Relancer la tâche.';
  }
  return "La tâche s'est arrêtée avant la fin (installation, délai dépassé ou annulation). À regarder si cela se répète.";
};

/** Texte à envoyer, ou null s'il n'y a rien à dire. */
export const buildMessage = ({ status, outcomes, log, before, after, runUrl }) => {
  const parts = [];
  if (status !== 'success') {
    parts.push(
      `⚠️ Polithèque : mise à jour de l'Assemblée non publiée\n${explainFailure({ outcomes, log })}\nLe site garde les données précédentes.\n${runUrl}`
    );
  } else if (outcomes.push === 'success') {
    const known = new Set(before.map((s) => s.numero));
    const added = after.filter((s) => !known.has(s.numero));
    if (added.length) {
      const rest = added.length - MAX_LISTED;
      parts.push(
        [
          `🏛️ Polithèque : ${count(added.length, 'nouveau vote', 'nouveaux votes')}, ${after.length} au total`,
          ...added.slice(0, MAX_LISTED).map(voteLine),
          ...(rest > 0 ? [`… et ${count(rest, 'autre', 'autres')} : ${SITE}/assemblee`] : []),
          'En ligne dans quelques minutes.',
        ].join('\n\n')
      );
    } else {
      parts.push(
        "🏛️ Polithèque : données de l'Assemblée mises à jour, sans nouveau vote (députés, groupes ou votes corrigés)."
      );
    }
  }
  // Rappel volontairement générique : ni nom, ni parti.
  if (outcomes.deadlines === 'failure') {
    parts.push(
      '📅 Polithèque : au moins une échéance de procédure est dépassée de plus de 10 jours, la fiche est à actualiser.'
    );
  }
  return parts.length ? parts.join('\n\n') : null;
};

const send = async (text, { token, chatId }) => {
  let response;
  try {
    response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: text.slice(0, 4096),
        link_preview_options: { is_disabled: true },
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    // Jamais l'erreur brute : elle pourrait contenir l'adresse, donc le jeton.
    throw new Error(`Telegram injoignable (${error?.name ?? 'erreur'})`);
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(`Telegram a refusé le message (${response.status} ${body.description ?? ''})`);
  }
};

const readLog = (file) => (file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');

const main = async () => {
  const env = process.env;
  const outcomes = {
    extraction: env.OUTCOME_EXTRACTION,
    tests: env.OUTCOME_TESTS,
    push: env.OUTCOME_PUSH,
    deadlines: env.OUTCOME_DEADLINES,
  };
  const published = env.JOB_STATUS === 'success' && outcomes.push === 'success';
  const text = buildMessage({
    status: env.JOB_STATUS,
    outcomes,
    log: readLog(env.LOG_EXTRACTION) + readLog(env.LOG_TESTS),
    before: published
      ? JSON.parse(
          execFileSync('git', ['show', `${env.BASE_SHA}:${INDEX}`], {
            encoding: 'utf8',
            maxBuffer: 64 * 1024 * 1024,
          })
        ).scrutins
      : [],
    after: published ? JSON.parse(fs.readFileSync(INDEX, 'utf8')).scrutins : [],
    runUrl: env.RUN_URL,
  });
  if (!text) return console.log('Rien de nouveau : aucun message.');
  if (process.argv.includes('--dry-run')) return console.log(text);
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
    return console.log('Telegram non configuré : aucun message envoyé.');
  }
  await send(text, { token: env.TELEGRAM_BOT_TOKEN, chatId: env.TELEGRAM_CHAT_ID });
  console.log('Message Telegram envoyé.');
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
