export const DEFAULT_QA_ITEMS = [
  {
    id: 'builtin-engine-running',
    question: 'How do I keep the car engine running when exiting?',
    answer:
      'While stopped, double-tap [Triangle] on PS5. Jason or Lucia will step out leaving the engine, headlights, and radio running for a fast getaway.\n\n(A single tap of [Triangle] turns the engine and electronics completely off.)',
    tags: ['car', 'engine', 'running', 'exit', 'getaway', 'vehicle'],
    builtin: true,
  },
  {
    id: 'builtin-trunk-clothes',
    question: 'How do I leave or change clothes in the car trunk?',
    answer:
      '1. Stand behind your personal vehicle and press [Triangle] to open the trunk (or pop it remotely from the Vehicle Controls menu).\n2. With the trunk open, hold [L1] to manage stored outfits (up to 5 custom outfits), masks, hats, and extra weapons/ammo.',
    tags: ['trunk', 'clothes', 'outfit', 'wardrobe', 'stash', 'gear', 'weapons'],
    builtin: true,
  },
  {
    id: 'builtin-vehicle-menu',
    question: 'How do I open the Vehicle Controls menu (trunk, windows, lights)?',
    answer:
      'From inside the car:\n1. Hold [Left D-Pad] to open the radio wheel.\n2. Flick [Right Stick Up] to switch to Vehicle Controls.\n3. Highlight Trunk (or Tailgate on pickups) and press [X] to pop it remotely.',
    tags: ['vehicle', 'menu', 'trunk', 'tailgate', 'windows', 'lights', 'radio'],
    builtin: true,
  },
  {
    id: 'builtin-fuel',
    question: 'How does fuel / running out of gas work?',
    answer:
      'Vehicles can run out of gas, and stolen or parked cars spawn with randomized fuel levels. Check your fuel on the dashboard gauge or via the WAiNK app on your in-game phone, and pull into a gas station to refuel.',
    tags: ['fuel', 'gas', 'station', 'waink', 'car'],
    builtin: true,
  },
  {
    id: 'builtin-trunk-capacity',
    question: 'Why can’t I store bags or gear in some cars?',
    answer:
      'Trunk capacity depends on the vehicle class. Trucks and vans can hold up to 8 loot/stash bags, while sports cars and motorcycles have heavily limited or zero storage.',
    tags: ['trunk', 'bag', 'loot', 'capacity', 'sports car', 'truck', 'van'],
    builtin: true,
  },
  {
    id: 'builtin-manual-save',
    question: 'Can I replay missions or chapters later?',
    answer:
      'No—GTA VI has no built-in mission replay or chapter select. Use your 15 manual save slots and keep a dedicated save at the start and end of every chapter.',
    tags: ['save', 'replay', 'chapter', 'missable', 'slots'],
    builtin: true,
  },
];

export const CHAPTERS = [
  {
    id: 1,
    title: 'Just Like Paradise',
    setting: 'Leonida Keys',
    prepChecklist: [
      {
        id: 'c1-save',
        text: 'Create a dedicated manual save early in Chapter 1 (15 slots total; no chapter select exists).',
      },
      {
        id: 'c1-money',
        text: 'Move excess liquid cash into Family Savings via the BuckMe app before advancing deep into the chapter.',
      },
      {
        id: 'c1-favors',
        text: 'Finish local neighborhood favors & early errands around Key Lento—they expire permanently once Chapter 1 ends.',
      },
      {
        id: 'c1-sales',
        text: 'Sell accumulated contraband packages to the better-paying local buyer before mid-chapter missions close that option.',
      },
      {
        id: 'c1-house',
        text: 'Complete house repairs, optional relationship activities, and grab magazines/collectibles around the starter house.',
      },
    ],
    spoilerDetails: {
      pointOfNoReturn: 'Starting "Tourist Trap" locks you into a mandatory sequence ("Home Sweet Home" → "Discharge Time") and closes Chapter 1.',
      specificMissables:
        '• Complete Shirley’s favors (Three Sheets Liquor rum + neighbor’s scooter).\n• Sell narcotics to Donnie (not Brian) before "Swamped", and loot Donnie’s H&L .38 Revolver from his trunk during "Don Gone".\n• Buy Lucia’s necklace and do the balcony meditation before "Tourist Trap".',
    },
  },
  {
    id: 2,
    title: 'Paradise Lost',
    setting: 'Port Gellhorn',
    prepChecklist: [
      {
        id: 'c2-save',
        text: 'Make a fresh manual save right as Chapter 2 begins and another before the chapter-ending checkout mission.',
      },
      {
        id: 'c2-motel',
        text: 'Scavenge your safehouse area thoroughly for unique magazines and collectible cards before leaving Port Gellhorn.',
      },
      {
        id: 'c2-gear',
        text: 'Check inside your safehouse room for missable firearms (check the bed) and explore local side events like the Mud Club & Yard Sale.',
      },
    ],
    spoilerDetails: {
      pointOfNoReturn: 'The mission "Checking Out" permanently transitions you out of the Starlet Motel era.',
      specificMissables:
        '• Grab the "Help Me Help You Help Me" and "Wizard Wang" magazines + Vicki & Bryson Powers collectible cards around Starlet Motel.\n• Pick up the unique shotgun on the motel bed.\n• Visit the Thrillbillies at the Mud Club and the Port Gellhorn Yard Sale (Easter-egg hat reference).',
    },
  },
  {
    id: 3,
    title: 'Tits Ass Drug Money',
    setting: 'Vice City',
    prepChecklist: [
      {
        id: 'c3-save',
        text: 'Keep a manual save before launching the major chapter-finale heist so regional side-quests aren’t locked out.',
      },
      {
        id: 'c3-races',
        text: 'Complete the optional Vice City street race questline as soon as it opens.',
      },
      {
        id: 'c3-garages',
        text: 'Explore the Del Rio Boulevard area for hidden garage vehicles and unique custom side-weapons before your safehouse status changes.',
      },
    ],
    spoilerDetails: {
      pointOfNoReturn: 'Launching "The Cartel Heist" closes Chapter 3 and cuts off certain regional side activities.',
      specificMissables:
        '• Complete Yago’s street race questline.\n• Secure hidden garage vehicles (like the Pfister Growler) around Del Rio Boulevard.\n• Collect Monty’s 1992 Pistol and Gil’s Kalinga .50.',
    },
  },
  {
    id: 4,
    title: 'Vice City, Baby',
    setting: 'Vice City',
    prepChecklist: [
      {
        id: 'c4-save',
        text: 'Save manually at chapter start and again before any late-chapter choice sequence.',
      },
      {
        id: 'c4-hourglass',
        text: 'Prioritize side-missions marked with an hourglass icon—they are time-sensitive and expire if you rush the main story.',
      },
      {
        id: 'c4-calls',
        text: 'Pay attention during mid-chapter phone call dialogue choices—they affect minor rewards later.',
      },
    ],
    spoilerDetails: {
      pointOfNoReturn: 'The Chapter 4 Ending Choice sequence transitions you irreversibly into the final chapter.',
      specificMissables:
        '• Clear all hourglass-marked side missions before advancing the main plot.\n• Watch dialogue options during "This is a Free Call From..." mid-chapter calls.',
    },
  },
  {
    id: 5,
    title: 'Top of the World, Ma!',
    setting: 'Vice City',
    prepChecklist: [
      {
        id: 'c5-save',
        text: 'Create a dedicated manual backup save BEFORE starting the final string of missions so you can see alternate outcomes.',
      },
      {
        id: 'c5-clean',
        text: 'Finish any remaining chapter-specific side jobs and gear pickups before triggering the endgame sequence.',
      },
      {
        id: 'c5-post',
        text: 'After credits, free-roam drops you into a pre-finale state for ambient cleanup—only chapter-locked items remain closed off.',
      },
    ],
    spoilerDetails: {
      pointOfNoReturn: 'Starting "Protective Custody" and the final choice sequence leads directly into the finale and credits.',
      specificMissables:
        '• Keep a manual save prior to "Protective Custody" to test alternate ending choices without replaying the entire 60+ hour campaign.',
    },
  },
];
