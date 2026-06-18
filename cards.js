/* ============================================================================
   cards.js — Tarot dataset and configuration tables
   ----------------------------------------------------------------------------
   This file is pure DATA. It defines, with no DOM dependencies:

     - WORDS    : language word-maps (rank/suit names in EN / ES / FR)
     - CARDS    : the full 78-card deck (22 Major + 56 Minor Arcana)
     - DECKS    : the three decks and their deck-specific naming + reading style
     - SPREADS  : the three spreads and the meaning of each position
     - TRADITIONS: the four interpretive schools

   Everything is attached to a single global `window.TAROT` object so that
   app.js can consume it without any module/bundler step (works on file://).

   Card naming is intentionally DATA-DRIVEN: a Minor card stores only its
   structural identity (suit + rank) and its keywords. The *display* name for a
   given deck is derived at runtime (see app.js -> deckCardName) by combining
   the deck's rank words, suit words and connector. This keeps the dataset small
   and makes the Marseille (French) / Thoth (esoteric titles) variants trivial.
   ============================================================================ */
(function () {
  'use strict';

  /* ---- Word maps used to build Minor Arcana names per language/deck ------- */
  const WORDS = {
    // English ordinal/court words (Rider-Waite-Smith default)
    rankEN: {
      1: 'Ace', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six',
      7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten',
      page: 'Page', knight: 'Knight', queen: 'Queen', king: 'King'
    },
    // Spanish (always shown as the secondary/bilingual name)
    rankES: {
      1: 'As', 2: 'Dos', 3: 'Tres', 4: 'Cuatro', 5: 'Cinco', 6: 'Seis',
      7: 'Siete', 8: 'Ocho', 9: 'Nueve', 10: 'Diez',
      page: 'Sota', knight: 'Caballero', queen: 'Reina', king: 'Rey'
    },
    // French (Tarot de Marseille)
    rankFR: {
      1: 'As', 2: 'Deux', 3: 'Trois', 4: 'Quatre', 5: 'Cinq', 6: 'Six',
      7: 'Sept', 8: 'Huit', 9: 'Neuf', 10: 'Dix',
      page: 'Valet', knight: 'Cavalier', queen: 'Reine', king: 'Roi'
    },
    // Thoth remaps the court ranks: King->Knight, Knight->Prince, Page->Princess
    rankThoth: {
      1: 'Ace', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six',
      7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten',
      page: 'Princess', knight: 'Prince', queen: 'Queen', king: 'Knight'
    },
    suitEN: { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pentacles' },
    suitES: { wands: 'Bastos', cups: 'Copas', swords: 'Espadas', pentacles: 'Oros' },
    suitFR: { wands: 'Bâtons', cups: 'Coupes', swords: 'Épées', pentacles: 'Deniers' },
    suitThoth: { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Disks' },
    element: { wands: 'Fire', cups: 'Water', swords: 'Air', pentacles: 'Earth' }
  };

  /* ====================================================================== */
  /*  MAJOR ARCANA — 22 cards                                                */
  /*  `astro` holds the Golden Dawn astrological attribution, fed into the   */
  /*  prompt for the Astrological reading style.                             */
  /* ====================================================================== */
  const MAJORS = [
    { n: 0,  name: 'The Fool',            es: 'El Loco',                 astro: 'Air / Uranus',
      up: ['new beginnings', 'innocence', 'spontaneity', 'leap of faith'],
      rev: ['recklessness', 'naivety', 'fear of the unknown', 'hesitation'] },
    { n: 1,  name: 'The Magician',        es: 'El Mago',                 astro: 'Mercury',
      up: ['manifestation', 'willpower', 'skill', 'resourcefulness'],
      rev: ['manipulation', 'untapped talent', 'self-deception', 'scattered energy'] },
    { n: 2,  name: 'The High Priestess',  es: 'La Sacerdotisa',          astro: 'The Moon',
      up: ['intuition', 'mystery', 'the subconscious', 'inner voice'],
      rev: ['secrets withheld', 'blocked intuition', 'disconnection', 'surface knowledge'] },
    { n: 3,  name: 'The Empress',         es: 'La Emperatriz',           astro: 'Venus',
      up: ['abundance', 'fertility', 'nurturing', 'nature'],
      rev: ['dependence', 'creative block', 'emptiness', 'neglect'] },
    { n: 4,  name: 'The Emperor',         es: 'El Emperador',            astro: 'Aries',
      up: ['authority', 'structure', 'stability', 'protection'],
      rev: ['tyranny', 'rigidity', 'loss of control', 'domination'] },
    { n: 5,  name: 'The Hierophant',      es: 'El Hierofante',           astro: 'Taurus',
      up: ['tradition', 'spiritual wisdom', 'guidance', 'belonging'],
      rev: ['rebellion', 'unconventionality', 'breaking dogma', 'freedom'] },
    { n: 6,  name: 'The Lovers',          es: 'Los Enamorados',          astro: 'Gemini',
      up: ['love', 'union', 'aligned values', 'meaningful choice'],
      rev: ['disharmony', 'imbalance', 'misalignment', 'broken trust'] },
    { n: 7,  name: 'The Chariot',         es: 'El Carro',                astro: 'Cancer',
      up: ['willpower', 'victory', 'determination', 'control'],
      rev: ['lack of direction', 'aggression', 'scattered force', 'defeat'] },
    { n: 8,  name: 'Strength',            es: 'La Fuerza',               astro: 'Leo',
      up: ['inner strength', 'courage', 'compassion', 'patience'],
      rev: ['self-doubt', 'raw emotion', 'insecurity', 'low energy'] },
    { n: 9,  name: 'The Hermit',          es: 'El Ermitaño',             astro: 'Virgo',
      up: ['introspection', 'solitude', 'inner guidance', 'search for truth'],
      rev: ['isolation', 'loneliness', 'withdrawal', 'lost direction'] },
    { n: 10, name: 'Wheel of Fortune',    es: 'La Rueda de la Fortuna',  astro: 'Jupiter',
      up: ['cycles', 'destiny', 'a turning point', 'good fortune'],
      rev: ['bad luck', 'resistance to change', 'upheaval', 'broken cycles'] },
    { n: 11, name: 'Justice',             es: 'La Justicia',             astro: 'Libra',
      up: ['fairness', 'truth', 'cause and effect', 'accountability'],
      rev: ['injustice', 'dishonesty', 'avoiding consequences', 'imbalance'] },
    { n: 12, name: 'The Hanged Man',      es: 'El Colgado',              astro: 'Water / Neptune',
      up: ['surrender', 'new perspective', 'pause', 'letting go'],
      rev: ['stalling', 'resistance', 'indecision', 'needless sacrifice'] },
    { n: 13, name: 'Death',               es: 'La Muerte',               astro: 'Scorpio',
      up: ['endings', 'transformation', 'transition', 'release'],
      rev: ['resistance to change', 'stagnation', 'clinging', 'slow decay'] },
    { n: 14, name: 'Temperance',          es: 'La Templanza',            astro: 'Sagittarius',
      up: ['balance', 'moderation', 'patience', 'synthesis'],
      rev: ['excess', 'imbalance', 'discord', 'impatience'] },
    { n: 15, name: 'The Devil',           es: 'El Diablo',               astro: 'Capricorn',
      up: ['bondage', 'attachment', 'materialism', 'the shadow'],
      rev: ['liberation', 'breaking free', 'reclaiming power', 'facing fear'] },
    { n: 16, name: 'The Tower',           es: 'La Torre',                astro: 'Mars',
      up: ['sudden upheaval', 'revelation', 'collapse', 'awakening'],
      rev: ['averted disaster', 'fear of change', 'delaying the inevitable', 'inner turmoil'] },
    { n: 17, name: 'The Star',            es: 'La Estrella',             astro: 'Aquarius',
      up: ['hope', 'faith', 'renewal', 'inspiration'],
      rev: ['despair', 'disconnection', 'loss of faith', 'discouragement'] },
    { n: 18, name: 'The Moon',            es: 'La Luna',                 astro: 'Pisces',
      up: ['illusion', 'intuition', 'dreams', 'the unconscious'],
      rev: ['confusion lifting', 'releasing fear', 'clarity', 'hidden truth revealed'] },
    { n: 19, name: 'The Sun',             es: 'El Sol',                  astro: 'The Sun',
      up: ['joy', 'success', 'vitality', 'clarity'],
      rev: ['temporary gloom', 'blocked joy', 'over-optimism', 'delayed success'] },
    { n: 20, name: 'Judgement',           es: 'El Juicio',               astro: 'Fire / Pluto',
      up: ['rebirth', 'reckoning', 'awakening', 'absolution'],
      rev: ['self-doubt', 'refusal of the call', 'stagnation', 'harsh self-judgement'] },
    { n: 21, name: 'The World',           es: 'El Mundo',                astro: 'Saturn',
      up: ['completion', 'fulfilment', 'wholeness', 'accomplishment'],
      rev: ['incompletion', 'loose ends', 'delay', 'lack of closure'] }
  ];

  /* ====================================================================== */
  /*  MINOR ARCANA — 56 cards                                                */
  /*  Only keywords are stored per card; names are derived from WORDS.       */
  /* ====================================================================== */
  const MINOR_KEYWORDS = {
    /* --- Wands (Fire) ---------------------------------------------------- */
    'wands-1':     { up: ['inspiration', 'new opportunity', 'creative spark'],   rev: ['delays', 'lack of direction', 'missed spark'] },
    'wands-2':     { up: ['planning', 'future vision', 'bold decision'],         rev: ['fear of the unknown', 'poor planning', 'playing it safe'] },
    'wands-3':     { up: ['expansion', 'foresight', 'momentum'],                 rev: ['delays', 'obstacles', 'short-sightedness'] },
    'wands-4':     { up: ['celebration', 'harmony', 'homecoming'],               rev: ['instability', 'conflict at home', 'cancelled plans'] },
    'wands-5':     { up: ['competition', 'friction', 'rivalry'],                 rev: ['avoiding conflict', 'resolution', 'inner tension'] },
    'wands-6':     { up: ['victory', 'recognition', 'public success'],           rev: ['egotism', 'fall from grace', 'lack of recognition'] },
    'wands-7':     { up: ['defence', 'perseverance', 'standing your ground'],    rev: ['overwhelm', 'giving up', 'yielding'] },
    'wands-8':     { up: ['swift movement', 'momentum', 'news arriving'],        rev: ['delays', 'frustration', 'scattered energy'] },
    'wands-9':     { up: ['resilience', 'persistence', 'last stand'],            rev: ['exhaustion', 'defensiveness', 'paranoia'] },
    'wands-10':    { up: ['burden', 'responsibility', 'overload'],               rev: ['release', 'delegation', 'burnout'] },
    'wands-page':  { up: ['enthusiasm', 'exploration', 'free spirit'],           rev: ['aimlessness', 'immaturity', 'setbacks'] },
    'wands-knight':{ up: ['energy', 'passion', 'adventure'],                     rev: ['recklessness', 'haste', 'frustration'] },
    'wands-queen': { up: ['confidence', 'warmth', 'determination'],              rev: ['insecurity', 'jealousy', 'demanding nature'] },
    'wands-king':  { up: ['vision', 'leadership', 'bold charisma'],              rev: ['impulsiveness', 'domineering', 'ruthlessness'] },
    /* --- Cups (Water) ---------------------------------------------------- */
    'cups-1':      { up: ['new love', 'emotional opening', 'compassion'],        rev: ['emotional loss', 'blocked feelings', 'emptiness'] },
    'cups-2':      { up: ['partnership', 'mutual attraction', 'connection'],     rev: ['imbalance', 'broken bond', 'tension'] },
    'cups-3':      { up: ['friendship', 'celebration', 'community'],             rev: ['overindulgence', 'gossip', 'isolation'] },
    'cups-4':      { up: ['apathy', 'contemplation', 'discontent'],              rev: ['renewed interest', 'acceptance', 'new opportunity'] },
    'cups-5':      { up: ['loss', 'grief', 'regret'],                            rev: ['acceptance', 'moving on', 'finding peace'] },
    'cups-6':      { up: ['nostalgia', 'innocence', 'reunion'],                  rev: ['living in the past', 'stuck', 'moving forward'] },
    'cups-7':      { up: ['choices', 'fantasy', 'wishful thinking'],             rev: ['clarity', 'decision', 'sobering up'] },
    'cups-8':      { up: ['walking away', 'seeking meaning', 'departure'],       rev: ['avoidance', 'fear of change', 'drifting'] },
    'cups-9':      { up: ['contentment', 'satisfaction', 'wishes fulfilled'],    rev: ['dissatisfaction', 'indulgence', 'smugness'] },
    'cups-10':     { up: ['harmony', 'family joy', 'emotional fulfilment'],      rev: ['broken home', 'disconnection', 'conflict'] },
    'cups-page':   { up: ['creativity', 'intuition', 'new feelings'],            rev: ['emotional immaturity', 'escapism', 'moodiness'] },
    'cups-knight': { up: ['romance', 'charm', 'following the heart'],            rev: ['moodiness', 'unrealistic ideals', 'jealousy'] },
    'cups-queen':  { up: ['compassion', 'empathy', 'emotional security'],        rev: ['insecurity', 'over-sensitivity', 'codependency'] },
    'cups-king':   { up: ['emotional balance', 'diplomacy', 'calm control'],     rev: ['emotional manipulation', 'volatility', 'moodiness'] },
    /* --- Swords (Air) ---------------------------------------------------- */
    'swords-1':     { up: ['clarity', 'breakthrough', 'truth'],                  rev: ['confusion', 'miscommunication', 'harsh words'] },
    'swords-2':     { up: ['stalemate', 'difficult choice', 'uneasy truce'],     rev: ['indecision lifting', 'overload', 'finally choosing'] },
    'swords-3':     { up: ['heartbreak', 'sorrow', 'painful truth'],             rev: ['healing', 'recovery', 'forgiveness'] },
    'swords-4':     { up: ['rest', 'recovery', 'contemplation'],                 rev: ['restlessness', 'burnout', 'stagnation'] },
    'swords-5':     { up: ['conflict', 'hollow victory', 'tension'],             rev: ['reconciliation', 'moving on', 'making amends'] },
    'swords-6':     { up: ['transition', 'moving on', 'safe passage'],           rev: ['resistance to change', 'baggage', 'unfinished business'] },
    'swords-7':     { up: ['strategy', 'stealth', 'cunning'],                    rev: ['confession', 'conscience', 'coming clean'] },
    'swords-8':     { up: ['feeling trapped', 'self-imposed limits', 'victim mindset'], rev: ['liberation', 'new perspective', 'release'] },
    'swords-9':     { up: ['anxiety', 'worry', 'nightmares'],                    rev: ['hope', 'releasing worry', 'recovery'] },
    'swords-10':    { up: ['painful ending', 'rock bottom', 'betrayal'],         rev: ['recovery', 'regeneration', 'the worst is over'] },
    'swords-page':  { up: ['curiosity', 'vigilance', 'restless ideas'],          rev: ['deception', 'haste', 'scattered thoughts'] },
    'swords-knight':{ up: ['ambition', 'drive', 'directness'],                   rev: ['impulsiveness', 'recklessness', 'aggression'] },
    'swords-queen': { up: ['clear judgement', 'independence', 'honesty'],        rev: ['coldness', 'bitterness', 'cruelty'] },
    'swords-king':  { up: ['intellect', 'authority', 'ethical truth'],           rev: ['manipulation', 'tyranny', 'misuse of power'] },
    /* --- Pentacles (Earth) ---------------------------------------------- */
    'pentacles-1':     { up: ['opportunity', 'prosperity', 'new venture'],       rev: ['missed opportunity', 'scarcity', 'poor planning'] },
    'pentacles-2':     { up: ['balance', 'adaptability', 'juggling priorities'], rev: ['imbalance', 'overwhelm', 'disorganisation'] },
    'pentacles-3':     { up: ['teamwork', 'collaboration', 'craft'],             rev: ['lack of teamwork', 'disorganisation', 'mediocrity'] },
    'pentacles-4':     { up: ['security', 'saving', 'control'],                  rev: ['greed', 'clinging', 'letting go'] },
    'pentacles-5':     { up: ['hardship', 'insecurity', 'isolation'],            rev: ['recovery', 'support arriving', 'turning a corner'] },
    'pentacles-6':     { up: ['generosity', 'giving and receiving', 'sharing'],  rev: ['strings attached', 'inequality', 'debt'] },
    'pentacles-7':     { up: ['patience', 'long-term view', 'investment'],       rev: ['impatience', 'lack of reward', 'wasted effort'] },
    'pentacles-8':     { up: ['diligence', 'mastery', 'dedication'],             rev: ['perfectionism', 'lack of focus', 'uninspired work'] },
    'pentacles-9':     { up: ['abundance', 'self-sufficiency', 'independence'],  rev: ['over-investment in work', 'setbacks', 'dependence'] },
    'pentacles-10':    { up: ['wealth', 'legacy', 'lasting success'],            rev: ['financial loss', 'instability', 'broken traditions'] },
    'pentacles-page':  { up: ['ambition', 'study', 'new venture'],               rev: ['procrastination', 'lack of progress', 'missed chance'] },
    'pentacles-knight':{ up: ['reliability', 'hard work', 'routine'],            rev: ['stagnation', 'boredom', 'inertia'] },
    'pentacles-queen': { up: ['nurturing', 'practicality', 'grounded security'], rev: ['work–home imbalance', 'self-neglect', 'smothering'] },
    'pentacles-king':  { up: ['wealth', 'discipline', 'steady leadership'],      rev: ['greed', 'materialism', 'stubbornness'] }
  };

  /* Thoth esoteric (Golden Dawn) titles for the small cards, keyed suit-rank */
  const THOTH_TITLES = {
    'wands-1': 'Root of Fire', 'wands-2': 'Dominion', 'wands-3': 'Virtue', 'wands-4': 'Completion',
    'wands-5': 'Strife', 'wands-6': 'Victory', 'wands-7': 'Valour', 'wands-8': 'Swiftness',
    'wands-9': 'Strength', 'wands-10': 'Oppression',
    'cups-1': 'Root of Water', 'cups-2': 'Love', 'cups-3': 'Abundance', 'cups-4': 'Luxury',
    'cups-5': 'Disappointment', 'cups-6': 'Pleasure', 'cups-7': 'Debauch', 'cups-8': 'Indolence',
    'cups-9': 'Happiness', 'cups-10': 'Satiety',
    'swords-1': 'Root of Air', 'swords-2': 'Peace', 'swords-3': 'Sorrow', 'swords-4': 'Truce',
    'swords-5': 'Defeat', 'swords-6': 'Science', 'swords-7': 'Futility', 'swords-8': 'Interference',
    'swords-9': 'Cruelty', 'swords-10': 'Ruin',
    'pentacles-1': 'Root of Earth', 'pentacles-2': 'Change', 'pentacles-3': 'Works', 'pentacles-4': 'Power',
    'pentacles-5': 'Worry', 'pentacles-6': 'Success', 'pentacles-7': 'Failure', 'pentacles-8': 'Prudence',
    'pentacles-9': 'Gain', 'pentacles-10': 'Wealth'
  };

  /* ---- Assemble the 78-card deck ----------------------------------------- */
  const SUIT_ORDER = ['wands', 'cups', 'swords', 'pentacles'];
  const RANK_ORDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 'page', 'knight', 'queen', 'king'];

  const CARDS = [];

  // Major Arcana
  MAJORS.forEach(function (m) {
    CARDS.push({
      id: 'major-' + m.n,
      arcana: 'major',
      number: m.n,
      suit: null,
      rank: null,
      name: m.name,    // base English name (RWS)
      es: m.es,        // Spanish name
      astro: m.astro,
      up: m.up,
      rev: m.rev
    });
  });

  // Minor Arcana
  SUIT_ORDER.forEach(function (suit) {
    RANK_ORDER.forEach(function (rank) {
      const id = suit + '-' + rank;
      const kw = MINOR_KEYWORDS[id];
      CARDS.push({
        id: id,
        arcana: 'minor',
        number: null,
        suit: suit,
        rank: rank,
        // base English / Spanish names derived from the word maps
        name: WORDS.rankEN[rank] + ' of ' + WORDS.suitEN[suit],
        es: WORDS.rankES[rank] + ' de ' + WORDS.suitES[suit],
        element: WORDS.element[suit],
        up: kw.up,
        rev: kw.rev
      });
    });
  });

  /* ====================================================================== */
  /*  DECKS — each deck supplies:                                            */
  /*    - blurb     : short UI description (Spanish)                         */
  /*    - style     : the deck-specific instruction injected into the prompt */
  /*    - ranks/suits/connector : how Minor names are rendered for this deck */
  /*    - majors    : per-id name overrides for the Major Arcana             */
  /*    - titles    : (Thoth only) esoteric small-card titles                */
  /* ====================================================================== */
  const DECKS = {
    rws: {
      label: 'Rider-Waite-Smith',
      blurb: 'La baraja más popular: ricamente ilustrada y simbólica.',
      style: 'the Rider-Waite-Smith tradition, rich in pictorial symbolism and narrative scenes, ' +
             'with the esoteric correspondences of the Hermetic Order of the Golden Dawn. ' +
             'Read the imagery, gestures and symbols depicted on each card.',
      ranks: WORDS.rankEN,
      suits: WORDS.suitEN,
      connector: 'of',
      majors: {} // uses base English names
    },
    marseille: {
      label: 'Tarot de Marseille',
      blurb: 'Tradición francesa: austera, geométrica y esotérica.',
      style: 'the Tarot de Marseille, the classical French tradition. The pip cards bear no narrative ' +
             'illustration, so read them through numerology, the element of the suit, and their dialogue ' +
             'with the Major Arcana ("atouts"). Favour a sober, structural and esoteric reading.',
      ranks: WORDS.rankFR,
      suits: WORDS.suitFR,
      connector: 'de',
      majors: {
        'major-0': 'Le Mat', 'major-1': 'Le Bateleur', 'major-2': 'La Papesse',
        'major-3': "L'Impératrice", 'major-4': "L'Empereur", 'major-5': 'Le Pape',
        'major-6': "L'Amoureux", 'major-7': 'Le Chariot', 'major-8': 'La Force',
        'major-9': "L'Ermite", 'major-10': 'La Roue de Fortune', 'major-11': 'La Justice',
        'major-12': 'Le Pendu', 'major-13': 'La Mort', 'major-14': 'Tempérance',
        'major-15': 'Le Diable', 'major-16': 'La Maison Dieu', 'major-17': "L'Étoile",
        'major-18': 'La Lune', 'major-19': 'Le Soleil', 'major-20': 'Le Jugement',
        'major-21': 'Le Monde'
      },
      // Marseille historically swaps VIII/XI: Justice = 8, Force = 11.
      numberOverrides: { 'major-8': 11, 'major-11': 8 }
    },
    thoth: {
      label: 'Thoth',
      blurb: 'La baraja de Crowley: cabalística, astrológica y hermética.',
      style: 'the Thoth Tarot of Aleister Crowley and Lady Frieda Harris, steeped in Qabalah and the ' +
             'Tree of Life, astrology, and the Hermetic tradition of Thelema. Use the esoteric card ' +
             'titles, the decanic and planetary attributions, and the qabalistic correspondences.',
      ranks: WORDS.rankThoth, // court ranks remapped (Knight/Prince/Princess)
      suits: WORDS.suitThoth, // Pentacles -> Disks
      connector: 'of',
      titles: THOTH_TITLES,
      majors: {
        'major-1': 'The Magus', 'major-2': 'The Priestess', 'major-8': 'Lust',
        'major-10': 'Fortune', 'major-11': 'Adjustment', 'major-14': 'Art',
        'major-20': 'The Aeon', 'major-21': 'The Universe'
        // remaining majors keep their RWS names
      },
      // Thoth keeps the traditional numbering: Adjustment (Justice/Libra) = VIII,
      // Lust (Strength/Leo) = XI — so the Leo card (major-8) shows as XI, etc.
      numberOverrides: { 'major-8': 11, 'major-11': 8 }
    }
  };

  /* ====================================================================== */
  /*  SPREADS — count + the positional meaning of every slot                */
  /* ====================================================================== */
  // Each position carries grid coords { r, c } (1-based) so app.js can place it
  // in the spread's true geometry; `cross: true` marks a card laid across another
  // (rotated 90°). `grid` gives the board's column/row count.
  const SPREADS = {
    one: {
      label: 'Una Carta',
      blurb: 'Mensaje del día o pregunta simple.',
      count: 1,
      grid: { cols: 1, rows: 1 },
      positions: [
        { en: 'The Message', es: 'El Mensaje', r: 1, c: 1, meaning: 'The single core insight or guidance for the querent.' }
      ]
    },
    three: {
      label: 'Tres Cartas',
      blurb: 'Pasado · Presente · Futuro.',
      count: 3,
      grid: { cols: 3, rows: 1 },
      positions: [
        { en: 'Past',    es: 'Pasado',   r: 1, c: 1, meaning: 'The roots and influences leading up to now.' },
        { en: 'Present', es: 'Presente', r: 1, c: 2, meaning: 'The heart of the current situation.' },
        { en: 'Future',  es: 'Futuro',   r: 1, c: 3, meaning: 'The likely direction or emerging outcome.' }
      ]
    },
    celtic: {
      // cols 1-3 = the cross, col 4 = the staff (read bottom→top).
      label: 'Cruz Celta',
      blurb: 'Tirada completa de 10 cartas.',
      count: 10,
      grid: { cols: 4, rows: 5 },
      positions: [
        { en: 'The Present',      es: 'El Presente',          r: 2, c: 2,             meaning: 'The heart of the matter; the present situation.' },
        { en: 'The Challenge',    es: 'El Desafío',           r: 2, c: 2, cross: true, meaning: 'The immediate obstacle or force crossing the querent.' },
        { en: 'The Foundation',   es: 'El Fundamento',        r: 3, c: 2,             meaning: 'The distant past or root cause beneath the situation.' },
        { en: 'The Recent Past',  es: 'El Pasado Reciente',   r: 2, c: 1,             meaning: 'Events recently passed, now receding.' },
        { en: 'The Crown',        es: 'La Corona',            r: 1, c: 2,             meaning: 'Conscious goals, aspirations, the best possible outcome.' },
        { en: 'The Near Future',  es: 'El Futuro Próximo',    r: 2, c: 3,             meaning: 'What is approaching in the near future.' },
        { en: 'The Self',         es: 'El Consultante',       r: 5, c: 4,             meaning: "The querent's own attitude and role." },
        { en: 'Environment',      es: 'El Entorno',           r: 4, c: 4,             meaning: 'External influences, other people, surroundings.' },
        { en: 'Hopes & Fears',    es: 'Esperanzas y Temores', r: 3, c: 4,             meaning: "The querent's hopes and fears about the matter." },
        { en: 'The Outcome',      es: 'El Resultado',         r: 2, c: 4,             meaning: 'The culmination; the likely final outcome.' }
      ]
    },
    priestess: {
      // Between the two pillars (Boaz/Jachin), under the veil — 7 cards.
      label: 'Secreto de la Sacerdotisa',
      blurb: 'Entre los pilares: lo oculto bajo el velo (7 cartas).',
      count: 7,
      grid: { cols: 3, rows: 4 },
      positions: [
        { en: 'The Veil',                es: 'El Velo',            r: 1, c: 2, meaning: 'The visible surface of the matter; what is shown.' },
        { en: 'Pillar of Severity (Boaz)', es: 'Pilar Boaz',       r: 2, c: 1, meaning: 'What limits, restrains or gives structure.' },
        { en: 'The Seeker',              es: 'La Sacerdotisa',     r: 2, c: 2, meaning: 'The querent seated between the pillars; their intuition.' },
        { en: 'Pillar of Mercy (Jachin)', es: 'Pilar Jachin',      r: 2, c: 3, meaning: 'What supports, opens or expands.' },
        { en: 'The Hidden Fear',         es: 'El Temor Oculto',    r: 3, c: 1, meaning: 'What is feared beneath the veil.' },
        { en: 'The Inner Gift',          es: 'El Don Interior',    r: 3, c: 3, meaning: 'The intuitive resource available to the querent.' },
        { en: 'The Secret',              es: 'El Secreto',         r: 4, c: 2, meaning: 'The hidden truth the reading reveals.' }
      ]
    }
  };

  /* ====================================================================== */
  /*  TRADITIONS — interpretive lens injected into the system prompt        */
  /* ====================================================================== */
  const TRADITIONS = {
    traditional: {
      label: 'Tradicional / Esotérico',
      prompt: 'classical symbolism, archetypes and hermetic correspondences drawn from the Western esoteric tradition'
    },
    jungian: {
      label: 'Psicológico / Junguiano',
      prompt: 'Jungian depth psychology — the archetypes of the collective unconscious, the process of individuation, and the integration of the shadow'
    },
    practical: {
      label: 'Práctico / Cotidiano',
      prompt: 'practical, down-to-earth guidance focused on real-life situations, concrete advice and actionable next steps'
    },
    astrological: {
      label: 'Astrológico',
      prompt: 'astrological correspondences — linking each card to its ruling planets, zodiac signs, elements and houses (use the Golden Dawn attributions, e.g. The Emperor = Aries, The Empress = Venus, and the decanic attributions of the minor cards)'
    }
  };

  /* ---- Expose everything on a single global ------------------------------ */
  window.TAROT = {
    WORDS: WORDS,
    CARDS: CARDS,
    DECKS: DECKS,
    SPREADS: SPREADS,
    TRADITIONS: TRADITIONS
  };
})();
