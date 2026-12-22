import { buildMessage, explainFailure } from '@/scripts/notify-telegram.mjs';

const vote = (numero: number, extra: object = {}) => ({
  numero,
  titre: "l'ensemble du projet de loi X (première lecture).",
  categorie: 'texte',
  adopte: true,
  synthese: { pour: 300, contre: 200, requis: 251 },
  ...extra,
});

const input = (extra: object = {}) => ({
  status: 'success',
  outcomes: { extraction: 'success', tests: 'success', push: 'skipped', deadlines: 'success' },
  log: '',
  before: [vote(1)],
  after: [vote(1)],
  runUrl: 'https://example.test/run',
  ...extra,
});

const pushed = { extraction: 'success', tests: 'success', push: 'success', deadlines: 'success' };

describe('Feature: message Telegram de la mise à jour quotidienne', () => {
  it('should stay silent when nothing was published', () => {
    expect(buildMessage(input())).toBeNull();
  });

  it('should list only the new votes, with their result and link', () => {
    const text = buildMessage(input({ outcomes: pushed, after: [vote(2), vote(1)] }));
    expect(text).toContain('1 nouveau vote, 2 au total');
    expect(text).toContain('Adoption (300 pour, 200 contre)');
    expect(text).toContain('/assemblee/scrutins/2');
    expect(text).not.toContain('/assemblee/scrutins/1');
  });

  it('should compare a censure motion with the required majority, not with votes against', () => {
    const motion = vote(2, {
      titre:
        "la motion de censure déposée en application de l'article 49, alinéa 3, de la Constitution par M. A et 60 députés.",
      categorie: 'censure',
      adopte: false,
      synthese: { pour: 142, contre: 0, requis: 288 },
    });
    const text = buildMessage(input({ outcomes: pushed, after: [motion, vote(1)] }));
    expect(text).toContain('Motion de censure de M. A et 60 députés');
    expect(text).toContain('Rejet (142 pour, 288 requis)');
  });

  it('should list at most five votes and count the others', () => {
    const after = [8, 7, 6, 5, 4, 3, 2, 1].map((n) => vote(n));
    expect(buildMessage(input({ outcomes: pushed, after }))).toContain('… et 2 autres');
  });

  it('should say when data changed without any new vote', () => {
    expect(buildMessage(input({ outcomes: pushed }))).toContain('sans nouveau vote');
  });

  it('should report a failure, even a cancelled or timed out run', () => {
    for (const status of ['failure', 'cancelled']) {
      expect(buildMessage(input({ status, outcomes: {} }))).toContain('non publiée');
    }
  });

  it.each([
    ['extraction', 'assemblee : téléchargement impossible après 4 essais', "n'a pas répondu"],
    ['extraction', 'assemblee : garde-fou : régression par rapport', 'incohérentes'],
    ['extraction', 'que la liste fermée ne reconnaît pas :', 'titre'],
    ['extraction', 'autre', 'raison inconnue'],
    ['tests', '× should attach to every group exactly its official number of members', 'effectifs'],
    ['tests', 'autre', 'Un test du site'],
    ['push', '', 'Relancer'],
  ])('should explain a failed %s (%s)', (step, log, expected) => {
    expect(explainFailure({ outcomes: { [step]: 'failure' }, log })).toContain(expected);
  });

  it('should remind an overdue deadline without any link to a person or a party', () => {
    const text = buildMessage(
      input({ outcomes: { ...pushed, push: 'skipped', deadlines: 'failure' } })
    );
    expect(text).toContain('au moins une échéance');
    expect(text).not.toContain('http');
  });
});
