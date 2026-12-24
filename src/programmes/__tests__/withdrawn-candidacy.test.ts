import { describe, expect, it } from 'vitest';

import { PARTIES } from '@/src/programmes/data/parties';
import {
  buildCandidateList,
  buildWithdrawnList,
  candidacyLine,
} from '@/src/programmes/models/candidates.service';

const ELECTION = 'presidentielle-2027';
const retired = PARTIES.map((party) => ({
  ...party,
  candidacies: {
    [ELECTION]: { ...party.candidacies[ELECTION], status: 'retire' as const },
  },
})).slice(0, 1);

describe('Feature: candidature de parti retirée', () => {
  it('should leave the list and join the withdrawn candidacies', () => {
    expect(buildCandidateList(retired, [], ELECTION)).toEqual([]);
    expect(buildWithdrawnList(retired, [], ELECTION).map((w) => w.id)).toEqual([retired[0].id]);
  });

  it('should say the withdrawal in the parties list', () => {
    expect(candidacyLine({ status: 'retire', candidateName: 'Camille Test' })).toBe(
      'Candidature retirée : Camille Test'
    );
  });
});
