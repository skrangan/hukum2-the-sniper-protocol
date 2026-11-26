export interface DialogueBeat {
  speaker: string;
  roleTitle: string;
  portraitKey: 'tiger' | 'viji' | 'vimal' | 'moorthy' | 'mathew' | 'narasimha' | 'poster';
  tanglish: string;
  english: string;
}

export interface SequenceConfig {
  id: number;
  seqLabel: string;
  title: string;
  location: string;
  atmosphere: 'ghats_dusk' | 'river_dawn' | 'goa_resort' | 'runway_climax';
  storyline: string;
  objectiveSummary: string;
  tacticalTip: string;
  allyName?: string;
  allyDescription?: string;
  parTimeMs: number;
  enemyCount: number;
  bossName?: string;
  sabotageLabel?: string;
  stealthViji: boolean;
  beats: {
    intro: DialogueBeat;
    twist: DialogueBeat;
    hukum: DialogueBeat;
    victory: DialogueBeat;
    epilogue?: DialogueBeat;
    busted?: DialogueBeat;
  };
}

export const JAILER_SEQUENCES: SequenceConfig[] = [
  {
    id: 1,
    seqLabel: 'SEQUENCE 01',
    title: 'Western Ghats Foothills: The Ghost of Varman',
    location: 'Rural Market Square & Clocktower, Western Ghats — Golden Dusk',
    atmosphere: 'ghats_dusk',
    storyline:
      "Months after Varman's death, retired Tihar Jailer Muthuvel 'Tiger' Pandian lives quietly near the Western Ghats foothills with Viji. Varman's ruthless associate Dileep dispatches four armed scouts into the market town to confirm if the quiet elder is the Ghost behind Varman's fall.",
    objectiveSummary:
      'Use rooftops [SPACE], crouch stealth [C] inside tall bushes, and Tiger Instinct [V] to take down all 4 scouts + interrogate the clocktower lookout without raising alarm.',
    tacticalTip:
      'Climb onto the market rooftops [SPACE] above patrolling scouts for instant AIR ASSASSINATIONS [E], or hide in tall bushes and whistle [Q] to lure them behind Viji’s blind spot.',
    sabotageLabel: 'Village Clocktower Signal',
    parTimeMs: 75000,
    enemyCount: 5,
    stealthViji: true,
    beats: {
      intro: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • RETIRED TIHAR JAILER',
        portraitKey: 'tiger',
        tanglish: 'Viji market-la irukka... Dileep anuppuna 4 scouts-ah rooftop-la irundhu silent-ah mudikanum.',
        english: "Viji is right across the market... Climb the rooftops [SPACE], use Tiger Instinct [V], and take down Dileep's scouts without being seen."
      },
      twist: {
        speaker: 'VIMAL',
        roleTitle: 'VIMAL • TAXI LOOKOUT',
        portraitKey: 'vimal',
        tanglish: 'Thalaiva! Lookout-ah interrogate panniyachu — Dileep namma river highway outpost-la wait panraan!',
        english: "Boss! The lookout cracked — Dileep is running the cartel's riverside smuggling outpost ahead!"
      },
      hukum: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • HUKUM OVERDRIVE',
        portraitKey: 'tiger',
        tanglish: 'Amaithiya irukkurathu bayam illa... Athu en style. HUKUM!',
        english: "My silence isn't fear... It's my signature. HUKUM!"
      },
      victory: {
        speaker: 'VIJI',
        roleTitle: 'VIJI PANDIAN • UNSUSPECTING',
        portraitKey: 'viji',
        tanglish: 'Ennanga, market-la romba amaidhiya irukku? Kaaikari vaangiyacha, veetuku polama?',
        english: 'Why is the street suddenly so quiet? Got all the groceries — shall we head home?'
      },
      busted: {
        speaker: 'VIJI',
        roleTitle: 'VIJI PANDIAN • COVER BLOWN',
        portraitKey: 'viji',
        tanglish: 'Ennanga panreenga nadu market-la?! Intha vayasula ethukku intha sandai ellam?!',
        english: 'What on earth are you doing fighting in the middle of the square?!'
      }
    }
  },
  {
    id: 2,
    seqLabel: 'SEQUENCE 02',
    title: "Riverside Outpost: Undercover & Dileep's Fall",
    location: 'Attappadi River Checkpoint & Wooden Bridge — Misty Dawn',
    atmosphere: 'river_dawn',
    storyline:
      "Going undercover as a humble driver alongside clueless politician Moorthi and taxi driver Vimal, Tiger tracks Dileep to a fortified riverside smuggling checkpoint. Haunted by visions of dead Varman, Dileep commands 5 convoy guards from the upper bridge deck.",
    objectiveSummary:
      'Infiltrate the checkpoint, eliminate 5 convoy guards (melee [Click], counter-parry [F], or sabotage [E] fuel drums), and assassinate Boss Dileep on the bridge.',
    tacticalTip:
      'When Dileep or a guard flashes GOLD/RED for a heavy swing, hit [F] to Counter-Parry! Climb the watchtower stairs/crates for an Air Assassination [E] onto Dileep.',
    sabotageLabel: 'Convoy Fuel Valve',
    parTimeMs: 90000,
    enemyCount: 6,
    bossName: 'DILEEP (Varman Enforcer)',
    stealthViji: false,
    beats: {
      intro: {
        speaker: 'VIMAL',
        roleTitle: 'VIMAL • PREMIER PADMINI DRIVER',
        portraitKey: 'vimal',
        tanglish: 'Thalaiva! Moorthy Sir phone pesa ooditaaru! Dileep bridge mela 5 convoy guards-oda nikkuraan!',
        english: 'Boss! Moorthy ran off making fake VIP calls! Dileep is guarding the upper wooden bridge with 5 cartel fighters!'
      },
      twist: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • UNDERCOVER DRIVER',
        portraitKey: 'tiger',
        tanglish: 'Dileep... Varman sethathula irundhu nee thoongala pole. Innaiku un kanakku mudiyuthu.',
        english: "Dileep... you haven't slept since Varman fell. Today your ledger closes."
      },
      hukum: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • HUKUM OVERDRIVE',
        portraitKey: 'tiger',
        tanglish: 'Driver-ah vandhaen... Ipdi mudippaen-nu Dileep ethirpaakkala. HUKUM!',
        english: "Arrived as a humble driver... Dileep never saw this verdict coming. HUKUM!"
      },
      victory: {
        speaker: 'MOORTHY',
        roleTitle: 'MOORTHY SIR • CLUELESS BLUFF',
        portraitKey: 'moorthy',
        tanglish: 'Paathiya! En phone call power-la Dileep gang mothama kaali! Adutha Goa trip polam vaanga!',
        english: 'See that?! My VIP phone call wiped Dileep’s outpost! Now they’re talking about a Goa resort syndicate!'
      }
    }
  },
  {
    id: 3,
    seqLabel: 'SEQUENCE 03',
    title: 'Goa Coastal Resort: The Kalpak Empire',
    location: 'Portuguese Arched Resort Courtyard, Goa — Crimson Twilight',
    atmosphere: 'goa_resort',
    storyline:
      "Dileep was only the outer pawn. The real smuggling empire belongs to Goa's Kalpak family — volatile Bodhi Kalpak, cold strategist Kantha Kalpak, and patriarch Chakri. Inside their two-story resort villa, Narasimha joins his sworn brother Tiger after his own family is threatened.",
    objectiveSummary:
      'Climb balconies to take down counter-snipers, smash the 2 Goa Idol Ledger Terminals [E], summon Narasimha [3], and clear Bodhi’s elite resort squad.',
    tacticalTip:
      'Press [V] for Tiger Instinct to spot rooftop counter-snipers (green lasers!) and glowing cyan climb crates. Press [3] to unleash Narasimha’s courtyard storm!',
    allyName: 'Narasimha [3]',
    allyDescription: 'Sworn brother Narasimha tears through the courtyard with a golden shockwave.',
    sabotageLabel: 'Syndicate Server Terminal',
    parTimeMs: 105000,
    enemyCount: 8,
    stealthViji: false,
    beats: {
      intro: {
        speaker: 'NARASIMHA',
        roleTitle: 'NARASIMHA • SHIVA RAJKUMAR',
        portraitKey: 'narasimha',
        tanglish: 'Muthuvel Anna! Kalpak family en kudumbatha thottaanga... Naan Goa resort gate-la ready-ah irukkaen [3]!',
        english: 'Brother Muthuvel! The Kalpaks targeted my family... Call me into this courtyard [3] and nobody walks out!'
      },
      twist: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • INFILTRATION',
        portraitKey: 'tiger',
        tanglish: 'Balcony-la green sniper lasers irukku, mela Kantha Kalpak paathutu irukkaa... Clean-ah rooftop route edu.',
        english: 'Counter-snipers are locked onto the balconies while Kantha watches from above... Take the rooftops!'
      },
      hukum: {
        speaker: 'NARASIMHA',
        roleTitle: 'NARASIMHA • UNLEASHED',
        portraitKey: 'narasimha',
        tanglish: 'Puli padhungurathu paayurathukku thaan! Naanum Anna-vum nikkumbodhu Kalpak empire close!',
        english: 'The Tiger crouches only to strike harder! Together we shatter the Kalpak Empire!'
      },
      victory: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • GOA FALLS',
        portraitKey: 'tiger',
        tanglish: 'Goa resort ledger kaila vandhuchu. Bodhi-yum Chakri-yum Dabolim private airstrip vazhiya thappikka paakuraanga.',
        english: "We have Goa's ledgers. Bodhi and Chakri Kalpak are scrambling for an escape jet at Dabolim Airstrip."
      }
    }
  },
  {
    id: 4,
    seqLabel: 'SEQUENCE 04',
    title: 'Dabolim Airstrip Climax: Checkmate & "Good Morning"',
    location: 'Private Runway, Hangar Catwalks & Escape Jet — Sunset Climax',
    atmosphere: 'runway_climax',
    storyline:
      "Showdown on the Dabolim sunset tarmac. As Bodhi and patriarch Chakri Kalpak prepare to flee aboard their private jet, Mathew and Roddy seal the perimeter. Disable the jet's two landing-gear clamps, defeat Bodhi Kalpak in a fierce duel, and corner Chakri — unaware Kantha has one final move left.",
    objectiveSummary:
      'Sabotage the 2 Escape Jet Wheel Clamps [E] (triggers Mathew!), clear guards, and defeat Final Boss Bodhi Kalpak.',
    tacticalTip:
      'Sneak or sprint to the Escape Jet’s glowing Wheel Clamps [E] to ground the aircraft! Summon Mathew [3], time Counter-Parries [F] vs Bodhi, and drop HUKUM [R] when charged!',
    allyName: 'Mathew [3]',
    allyDescription: "Mathew's tactical intercept disables fleeing cartel armor & clears runway threats.",
    bossName: 'BODHI KALPAK (S.J. Suryah)',
    sabotageLabel: 'Jet Wheel Clamp',
    parTimeMs: 120000,
    enemyCount: 7,
    stealthViji: false,
    beats: {
      intro: {
        speaker: 'MATHEW',
        roleTitle: 'MATHEW • KOCHI KINGPIN ALLY',
        portraitKey: 'mathew',
        tanglish: 'Tiger! Nammude car ready-ah irukku [3]. Andha flight landing gear locks-ah sabotage pannu [E] — Bodhi thappikka koodathu!',
        english: 'Tiger! My vehicle is primed [3]. Sabotage those two jet wheel clamps [E] so Bodhi and Chakri stay grounded!'
      },
      twist: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • CHECKMATE',
        portraitKey: 'tiger',
        tanglish: 'Jet ground aachu Chakri Kalpak... Unga empire inga mudinjathu. Ippo Bodhi, vaada nerukku ner!',
        english: 'Your jet is grounded, Chakri Kalpak... Your empire ends on this tarmac. Now Bodhi — step forward!'
      },
      hukum: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • TIGER KA HUKUM',
        portraitKey: 'tiger',
        tanglish: 'HUKUM! Tihar-la irundhu Goa varaikkum ore oru Tiger dhaan!',
        english: 'HUKUM! From Tihar Prison to Goa, there is only one Tiger!'
      },
      victory: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • CHAKRI CHECKMATED',
        portraitKey: 'tiger',
        tanglish: 'Bodhi mudinjathu... Chakri Kalpak checkmate. Aana Kantha enga ponaa?',
        english: 'Bodhi is down... Chakri Kalpak is checkmated. Wait — where did Kantha vanish to?'
      },
      epilogue: {
        speaker: 'KANTHA KALPAK',
        roleTitle: 'VIDYA BALAN • INCOMING ENCRYPTED MESSAGE (JAILER 3 TEASER)',
        portraitKey: 'viji',
        tanglish: '"Good Morning, Jailer Muthuvel Pandian... Game mudinjathu-nu nenachingala? Ippo thaan aarambam."',
        english: '"Good Morning, Tiger Muthuvel Pandian... Thought the empire fell with my brother and father? Now it belongs to me."'
      }
    }
  }
];
