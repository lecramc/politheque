import type { CorrectionEntry } from '@/src/programmes/models/corrections/corrections.model';
import type { LegalDossier } from '@/src/programmes/models/legal/legal.model';

// Modèle de données du comparateur de programmes.
// Règle éditoriale : aucune affirmation sans source vérifiable et datée.

export type ThemeId =
  | 'economie'
  | 'travail'
  | 'immigration'
  | 'securite'
  | 'ecologie'
  | 'sante'
  | 'education'
  | 'europe'
  | 'institutions';

export type AxisId = 'economique' | 'societal' | 'europe';

/** Nature de la source : un programme officiel pèse plus qu'une déclaration. */
export type SourceKind =
  | 'programme' // document programmatique officiel du parti / candidat
  | 'declaration' // interview, discours, tribune du candidat ou d'un porte-parole
  | 'vote' // vote des députés du groupe à l'Assemblée (scrutin public)
  | 'proposition-de-loi' // texte déposé par le groupe
  | 'presse' // article de presse rapportant la position (à défaut de source primaire)
  | 'statistique' // données publiques (INSEE, Cour des comptes, etc.)
  | 'justice' // décision de justice, communiqué du parquet (Légifrance, Cour de cassation…)
  // Ajoutés pour les étiquettes (classement des partis) : ni presse ni source officielle.
  | 'politiste' // analyse d'un politiste ou d'un analyste d'un institut (Fondation Jean-Jaurès, Cevipof…)
  | 'encyclopedie'; // ouvrage de référence (Larousse, Universalis)

export const SOURCE_KINDS: readonly SourceKind[] = [
  'programme',
  'declaration',
  'vote',
  'proposition-de-loi',
  'presse',
  'statistique',
  'justice',
  'politiste',
  'encyclopedie',
];

export interface Source {
  title: string;
  url: string;
  /** ISO 8601 (AAAA-MM-JJ ou AAAA-MM). */
  date: string;
  kind: SourceKind;
}

export interface Measure {
  text: string;
  sources: Source[];
}

export interface PartyThemeProgramme {
  /** 2-3 phrases neutres, sans adjectif évaluatif. */
  summary: string;
  measures: Measure[];
}

/** -2 : fortement contre … +2 : fortement pour. null : position inconnue ou non tranchée. */
export type Stance = -2 | -1 | 0 | 1 | 2;

export interface PartyStance {
  stance: Stance | null;
  /** Une phrase factuelle qui justifie la position. */
  justification: string;
  sources: Source[];
}

/** Texte sourcé ; l'histoire et les idéaux exigent au moins 2 sources indépendantes. */
export interface SourcedText {
  text: string;
  sources: Source[];
}

/** Élément d'une liste repliable : titre court rédigé (≤ 60 caractères, sans affirmation), texte intégral sourcé. */
export interface TitledSourcedText extends SourcedText {
  title: string;
}

export interface HistoryEvent {
  /** ISO 8601 (AAAA, AAAA-MM ou AAAA-MM-JJ). */
  date: string;
  event: string;
  sources: Source[];
}

/** Fondateur ou figure marquante : qui, quel rôle, d'où il venait politiquement. */
export interface PartyFigure {
  name: string;
  /** Ex. « Fondateur et premier président (1972-2011) ». */
  role: string;
  /** Parcours et bord politique d'origine, factuel. */
  background: string;
  sources: Source[];
}

export interface PartyHistory {
  /** Ex. « 2016 (fondé sous le nom En marche) ». */
  founded: string;
  /** Origines et filiation, 3-4 phrases neutres. */
  origins: SourcedText;
  /** Valeurs et références revendiquées par le parti lui-même, puis telles que décrites par des chercheurs. */
  ideals: TitledSourcedText[];
  timeline: HistoryEvent[];
  /** Pourquoi le parti a été créé : contexte et objectifs déclarés. */
  whyCreated?: SourcedText;
  /** Fondateurs et figures marquantes. */
  figures?: PartyFigure[];
  /** Courants de pensée, références intellectuelles et doctrinales. */
  thought?: TitledSourcedText[];
}

/** Candidature d'un parti à une élection donnée, avec le programme présenté pour ce scrutin. */
export type CandidacyStatus =
  | 'declare'
  | 'investi'
  | 'designe'
  | 'annonce'
  | 'pressenti'
  | 'retire';

/** État du programme présidentiel : liste fermée, affichée en une ligne sous « Ce qu'il propose ». */
export type ProgrammeState = 'publie' | 'partiel' | 'non-publie';

/** Pour un candidat hors des dix partis : `inconnu` quand ni site ni information fiable n'existent. */
export type CandidateProgrammeState = ProgrammeState | 'inconnu';

/** `thème.index` : désigne `candidacies[élection].themes[thème].measures[index]`. */
export type MeasureRef = `${ThemeId}.${number}`;

/**
 * Idée clé d'un parti (choix éditorial encadré, charte règle 11). Pas de champ `sources` : elles
 * sont dérivées des mesures référencées et des positions des questions liées (jamais de source nouvelle).
 */
export interface KeyIdea {
  /** Unique dans la fiche. */
  id: string;
  /** 60 caractères au plus, verbe à l'infinitif, termes connotés du parti entre guillemets. */
  title: string;
  /** Une phrase de 200 caractères au plus : ce qui change concrètement. */
  text: string;
  /** Au moins une ; la première donne le thème de l'idée. */
  measureRefs: MeasureRef[];
  /** Ids de questions pour lesquelles le parti a une position (0 à 2). */
  relatedQuestionIds: string[];
}

export type LeaderRole = 'présidé par' | 'dirigé par' | 'coordonné par';

export interface Candidacy {
  /** « Marine Le Pen » seul, pour les listes. */
  candidateName: string;
  status: CandidacyStatus;
  /** Libellé court et uniforme (« Candidat déclaré »). */
  statusLabel: string;
  /** Détail daté et sourcé du statut (dates, désignation, procédures) : affiché en feuille. */
  candidate: string;
  /** Date (ISO, AAAA-MM-JJ ou AAAA-MM) de l'annonce, de l'investiture ou de la désignation qui fonde le statut. */
  candidateDate?: string;
  /** Une phrase factuelle sur le statut (qui, quoi, quand, comment), même gabarit que `candidats-2027.json`. */
  candidateSummary?: string;
  /** Au moins deux sources indépendantes du statut de candidature. */
  candidateSources?: Source[];
  programmeStatus: string;
  /** Liste fermée ; `programmeStatus` reste le détail. */
  programmeState: ProgrammeState;
  /** 30 caractères au plus, pour « partiel » (ex. « 96 mesures »). */
  programmeStateDetail?: string;
  /**
   * Publication du programme 2027, phrase pour le lecteur et sources. Exemples :
   * « Programme 2027 pas encore publié ; date de publication non annoncée (vérifié le 10 novembre 2026). »
   * « Publié en partie : 96 mesures sur le site de campagne, date de publication non indiquée. »
   * « Publié en partie, en ligne au plus tard en octobre 2026 (d'après les archives d'Internet). »
   * Règle éditoriale : l'onglet Programme ne montre que des mesures tirées d'un document officiel
   * de campagne 2027 ; `non-publie` ⇒ aucune mesure.
   */
  programmePublication?: { text: string; date: string | null; sources: Source[] };
  /** Site de campagne, ou à défaut du mouvement ou du parti (URL vérifiée, https). */
  officialSite?: string;
  /** Programme officiel 2027 en ligne ; seulement si `programmeState` n'est pas `non-publie`. */
  programmeUrl?: string;
  /** Fiche nominative du candidat sur le site de la HATVP, si elle existe. */
  hatvp?: string;
  themes: Record<ThemeId, PartyThemeProgramme>;
}

/**
 * Origine de la couleur d'un parti : celle de son groupe à l'Assemblée nationale (page officielle
 * datée) ou, sans groupe, une couleur propre au parti.
 */
export interface PartyColorSource {
  /** Abréviation du groupe dont la couleur est reprise ; `null` : aucun groupe à l'Assemblée. */
  groupe: string | null;
  text: string;
  /** Page officielle datée ; `null` pour une couleur propre au parti. */
  source: { title: string; url: string; date: string } | null;
}

/** Fiche permanente d'un parti : identité, histoire, positions. Indépendante d'un scrutin. */
export interface Party {
  id: string;
  name: string;
  shortName: string;
  /** Couleur d'identification (pastille), pas de connotation : celle du groupe à l'Assemblée. */
  color: string;
  /** D'où vient la couleur (testé par l'intégrité des données). */
  colorSource: PartyColorSource;
  /** Famille politique telle que décrite par la science politique / presse de référence. */
  family: string;
  description: string;
  /** Année de fondation ; `history.founded` reste le détail. */
  foundedYear: number;
  leader: { name: string; role: LeaderRole };
  /** De 2 à 4 idées recoupées, triées dans l'ordre des thèmes du site (même règle pour tous les partis). */
  keyIdeas: KeyIdea[];
  /** Date à laquelle les données de ce parti ont été vérifiées pour la dernière fois. */
  lastVerified: string;
  /** Absent tant que la passe « histoire et recoupement » n'a pas été faite. */
  history?: PartyHistory;
  /** Ce que le parti défend, prouvé par programme, votes et déclarations. */
  stances: Record<string, PartyStance>;
  /** Clé : id de l'élection (ex. « presidentielle-2027 »). */
  candidacies: Record<string, Candidacy>;
}

export type ElectionType =
  | 'presidentielle'
  | 'legislatives'
  | 'europeennes'
  | 'municipales'
  | 'senatoriales'
  | 'regionales'
  | 'departementales';

export interface DatedStep {
  label: string;
  /** ISO 8601. */
  date: string;
  sources: Source[];
}

export interface Election {
  id: string;
  type: ElectionType;
  title: string;
  status: 'a-venir' | 'en-cours' | 'passee';
  /** Mise en avant sur l'accueil (actualité). */
  featured: boolean;
  summary: string;
  summarySources: Source[];
  rounds: DatedStep[];
  keyDates: DatedStep[];
  /** Sections du guide « Comprendre » utiles pour ce scrutin. */
  guideSectionIds: string[];
  candidaciesNote: string;
  /** Date réelle de dernière vérification (ISO AAAA-MM-JJ) ; absente tant qu'aucune revue n'est datée. */
  lastVerified?: string;
}

export interface KeyFigure {
  label: string;
  value: string;
  source: Source;
}

export interface Theme {
  id: ThemeId;
  title: string;
  icon: string;
  /** Les enjeux : de quoi parle-t-on, pourquoi c'est débattu. */
  /** Deux phrases de 25 mots au plus ; le détail est dans `contextMore` (« En savoir plus »). */
  context: string;
  contextMore: string;
  keyFigures: KeyFigure[];
  /** Grandes options en débat, présentées sans hiérarchie. */
  debates: { question: string; options: string[] }[];
  /** Date réelle de dernière vérification (ISO) ; absente tant qu'aucune revue n'est datée. */
  lastVerified?: string;
}

export interface Question {
  id: string;
  theme: ThemeId;
  statement: string;
  /** 80 caractères au plus, rédigé comme l'affirmation : « Pour / Contre » garde le même sens. */
  shortLabel: string;
  /** Explication neutre pour qui ne connaît pas le sujet. */
  help: string;
  /** null : la question compte pour la proximité avec les partis, pas pour les axes. */
  axis: AxisId | null;
  /** +1 si « être d'accord » tire l'axe vers son pôle positif, -1 sinon. */
  direction: 1 | -1;
}

export interface Axis {
  id: AxisId;
  label: string;
  negativePole: string;
  positivePole: string;
}

export interface GuideBlock {
  heading: string;
  /** Texte visible. Une ligne « - … » dans un paragraphe est une puce. */
  paragraphs: string[];
  /** Détail derrière « En savoir plus » : articles, délais, exceptions. */
  more?: string[];
  sources: Source[];
}

/** Section pédagogique « Comprendre la politique française ». */
export interface GuideSection {
  id: string;
  title: string;
  icon: string;
  summary: string;
  blocks: GuideBlock[];
  /** Date réelle de dernière vérification (ISO) ; absente tant qu'aucune revue n'est datée. */
  lastVerified?: string;
}

/** Date déduite d'une règle (jamais annoncée telle quelle) : toujours présentée avec sa règle. */
export interface CalculatedDate {
  label: string;
  /** ISO 8601 (AAAA-MM-JJ). */
  date: string;
  /** Règle et texte source qui produisent la date. */
  rule: string;
  /** Heure limite éventuelle (HH:MM). */
  time?: string;
}

/** Terme du lexique de la politique française. */
export interface LexiconEntry {
  /** Identifiant stable, aussi ancre de la page (`/comprendre/lexique#<id>`). */
  id: string;
  term: string;
  /** Définition courte, visible. */
  definition: string;
  more: string[];
  /** Identifiants de leçons du guide, ou `voter-2027` (page « Comment voter »). */
  related: string[];
  sources: Source[];
  lastVerified: string;
}

/** Question de la FAQ sur la présidentielle 2027. */
export interface FaqEntry {
  id: string;
  question: string;
  /** Réponse courte, visible (60 mots au plus). */
  answer: string;
  more?: string[];
  calculated?: CalculatedDate[];
  related: string[];
  sources: Source[];
  lastVerified: string;
}

export interface VoterSection {
  id: string;
  title: string;
  /** Une ligne « - … » devient une puce. */
  paragraphs: string[];
  more?: string[];
  calculated?: CalculatedDate[];
  sources: Source[];
}

/** Page « Comment voter » d'une élection : la page de référence (inscription, procuration, pièce d'identité…). */
export interface VoterGuide {
  id: string;
  title: string;
  summary: string;
  summarySources: Source[];
  electionId: string;
  lastVerified: string;
  sections: VoterSection[];
}

/** Statut d'une candidature hors des dix partis suivis par le site. */
export type DeclaredCandidateStatus = 'declare' | 'intention' | 'investi' | 'designe';

/** Candidat déclaré publiquement et attesté par au moins deux sources (hors fiches de partis). */
export interface DeclaredCandidate {
  id: string;
  name: string;
  status: DeclaredCandidateStatus;
  /** Libellé uniforme (« Candidature déclarée »). */
  statusLabel: string;
  /** Date du statut (ISO AAAA-MM-JJ, ou AAAA-MM si seul le mois est établi) ; `null` si elle n'est pas retrouvée. */
  date: string | null;
  /** Parti, mouvement ou « Sans étiquette ». */
  affiliation: string;
  /** Fonction, telle que décrite par les sources ; chaîne vide si aucune source n'en donne. */
  role: string;
  summary: string;
  sources: Source[];
  /** Site de campagne, ou à défaut du mouvement ou du parti (URL vérifiée, https) ; absent si aucun. */
  officialSite?: string;
  /** État du programme 2027 officiel ; le lien n'existe que s'il est publié (en tout ou partie). */
  programme: { state: CandidateProgrammeState; url?: string };
  /** Fiche nominative sur le site de la HATVP ; absente si aucune fiche en ligne. */
  hatvp?: string;
}

export interface WithdrawnCandidate {
  id: string;
  name: string;
  /** Date du retrait (ISO AAAA-MM-JJ, ou AAAA-MM). */
  date: string;
  summary: string;
  sources: Source[];
}

/** Candidats déclarés d'une élection, hors partis suivis (fichier `elections/candidats-2027.json`). */
export interface ElectionCandidates {
  electionId: string;
  lastVerified: string;
  candidates: DeclaredCandidate[];
  withdrawn: WithdrawnCandidate[];
}

/** Classement d'un parti par le ministère de l'Intérieur (circulaire du 2 février 2026). */
export interface MinistryLabel {
  /** Bloc de clivage : « Extrême gauche », « Gauche », « Divers », « Centre », « Droite », « Extrême droite ». */
  bloc: string;
  /** Code et libellé de la nuance (« FI — La France insoumise (candidats) ; LFI (listes) »). */
  nuance: string;
  /** Pourquoi ce bloc : nuance propre, parti nommé dans une nuance générique, attribution constatée sur ses listes… */
  note: string;
  /** Sources officielles ; les décisions du Conseil d'État sont de type `justice`. */
  sources: Source[];
}

/** Étiquette employée par la presse de référence et les politistes. */
export interface PressLabel {
  /** Premier segment de `Party.family` pour les dix partis à fiche. */
  label: string;
  /** Qui l'emploie, avec les désaccords. */
  note: string;
  /** Noms des politistes ou analystes qui l'emploient ; vide si seule la presse (et des encyclopédies) la reprend. */
  scholars: string[];
  sources: Source[];
}

/** Ce que le parti dit de ces étiquettes ou de lui-même. */
export interface PartyStatement {
  text: string;
  sources: Source[];
}

/** Les deux classements d'un parti, même gabarit pour tous. `null` : aucun classement établi (raison donnée). */
export interface PartyEtiquettes {
  id: string;
  name: string;
  ministry: MinistryLabel | null;
  ministryNullReason: string | null;
  press: PressLabel | null;
  pressNullReason: string | null;
  party?: PartyStatement;
}

export interface EtiquettesFile {
  /** Date de vérification (ISO AAAA-MM-JJ). */
  verifiedOn: string;
  /** Texte qui fonde le classement du ministère. */
  circular: { title: string; nor: string; date: string; url: string };
  parties: PartyEtiquettes[];
}

/** Parti présentant un candidat à la présidentielle 2027, sans fiche détaillée : carte courte sur la page Partis. */
export interface OtherParty {
  id: string;
  name: string;
  /** Absent quand aucune source n'établit un sigle. */
  shortName?: string;
  /** Absent quand aucune source n'établit l'année. */
  foundedYear?: number;
  /** Absent quand la direction n'est pas établie. */
  leader?: { name: string; role: string };
  /** Identifiant dans `candidats-2027.json`. */
  candidateId: string;
  /** 1-2 phrases factuelles. */
  description: string;
  sources: Source[];
}

export interface OtherParties {
  electionId: string;
  lastVerified: string;
  parties: OtherParty[];
}

export interface Catalog {
  parties: Party[];
  elections: Election[];
  themes: Theme[];
  questions: Question[];
  axes: Axis[];
  guide: GuideSection[];
  /** Lexique, du premier au dernier terme dans l'ordre du fichier (l'ordre alphabétique est calculé). */
  lexicon: LexiconEntry[];
  /** Questions fréquentes sur la présidentielle 2027. */
  faq: FaqEntry[];
  /** Page « Comment voter » de la présidentielle 2027. */
  voter: VoterGuide;
  /** Autres candidats déclarés à la présidentielle 2027 (page « Les candidats »). */
  candidates: ElectionCandidates;
  /** Journal public des corrections, du plus récent au plus ancien. */
  corrections: CorrectionEntry[];
  /** Étiquettes (ministère de l'Intérieur, presse et politistes) des dix partis et des autres partis à candidat. */
  etiquettes: EtiquettesFile;
  /** Autres partis présentant un candidat à la présidentielle 2027 (cartes courtes, page Partis). */
  otherParties: OtherParties;
  /** Procédures judiciaires : un dossier par parti, ou aucun (tous ou aucun). */
  legal: LegalDossier[];
}
