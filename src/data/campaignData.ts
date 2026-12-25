export type ActId = 1 | 2 | 3 | 4 | 5;

export type CharacterId =
  | 'tiger'
  | 'viji'
  | 'vimal'
  | 'moorthy'
  | 'raju'
  | 'dileep'
  | 'narasimha'
  | 'kantha'
  | 'mathew'
  | 'bodhi'
  | 'chakri';

export type PortraitKey = CharacterId | 'poster';

export type TigerOutfit = 'shack_white' | 'veshti_market' | 'jailer_jacket';

export type SequenceAtmosphere =
  | 'shack_storm'
  | 'market_dusk'
  | 'river_bridge'
  | 'goa_villa'
  | 'runway_climax';

export type DialogueTrigger =
  | 'intro'
  | 'objectiveProgress'
  | 'twist'
  | 'bossTaunt'
  | 'hukum'
  | 'cameo'
  | 'victory'
  | 'busted'
  | 'epilogue';

export interface CharacterProfile {
  id: CharacterId;
  displayName: string;
  canonicalRole: string;
  gender: 'male' | 'female';
  portraitKey: PortraitKey;
  initials: string;
  accentHex: string;
  altText: string;
}

export const CHARACTER_REGISTRY: Record<CharacterId, CharacterProfile> = {
  tiger: {
    id: 'tiger',
    displayName: 'TIGER',
    canonicalRole: 'Muthuvel Pandian • Retired Jailer',
    gender: 'male',
    portraitKey: 'tiger',
    initials: 'TP',
    accentHex: '#facc15',
    altText: 'Tiger Muthuvel Pandian — Retired Tihar Jailer wearing aviator glasses'
  },
  viji: {
    id: 'viji',
    displayName: 'VIJI',
    canonicalRole: 'Viji Pandian • Family Cover',
    gender: 'female',
    portraitKey: 'viji',
    initials: 'VP',
    accentHex: '#fb7185',
    altText: 'Viji Pandian — Kanchipuram silk saree with jasmine flowers at Mylapore Market'
  },
  vimal: {
    id: 'vimal',
    displayName: 'VIMAL',
    canonicalRole: 'Vimal • Premier Padmini Taxi Driver',
    gender: 'male',
    portraitKey: 'vimal',
    initials: 'VM',
    accentHex: '#38bdf8',
    altText: 'Vimal — Panicking taxi driver behind the wheel of a Premier Padmini cab'
  },
  moorthy: {
    id: 'moorthy',
    displayName: 'MOORTHY',
    canonicalRole: 'Moorthy Sir • Undercover VIP Passenger',
    gender: 'male',
    portraitKey: 'moorthy',
    initials: 'MS',
    accentHex: '#fbbf24',
    altText: 'Moorthy Sir — Politician in white silk kurta and aviator sunglasses'
  },
  raju: {
    id: 'raju',
    displayName: 'CAPTAIN RAJU',
    canonicalRole: 'Captain Raju • Coastal Syndicate Scout',
    gender: 'male',
    portraitKey: 'raju',
    initials: 'CR',
    accentHex: '#f97316',
    altText: 'Captain Raju — Scarred coastal syndicate captain in a rain-drenched maroon vest'
  },
  dileep: {
    id: 'dileep',
    displayName: 'DILEEP',
    canonicalRole: 'Dileep • Varman Cartel Enforcer',
    gender: 'male',
    portraitKey: 'dileep',
    initials: 'DL',
    accentHex: '#ef4444',
    altText: 'Dileep — Scarred cartel enforcer in black silk shirt on a rain-soaked bridge'
  },
  narasimha: {
    id: 'narasimha',
    displayName: 'NARASIMHA',
    canonicalRole: 'Narasimha • Mysuru Brotherhood Ally',
    gender: 'male',
    portraitKey: 'narasimha',
    initials: 'NR',
    accentHex: '#38bdf8',
    altText: 'Narasimha — Sworn ally in a black leather jacket standing in city rain'
  },
  kantha: {
    id: 'kantha',
    displayName: 'KANTHA KALPAK',
    canonicalRole: 'Kantha Kalpak • Kalpak Syndicate Strategist',
    gender: 'female',
    portraitKey: 'kantha',
    initials: 'KK',
    accentHex: '#f43f5e',
    altText: 'Kantha Kalpak — Strategist in crimson and black gold-bordered saree on a Goan villa balcony'
  },
  mathew: {
    id: 'mathew',
    displayName: 'MATHEW',
    canonicalRole: 'Mathew • Kochi Underworld Don',
    gender: 'male',
    portraitKey: 'mathew',
    initials: 'MT',
    accentHex: '#f59e0b',
    altText: 'Mathew — Kochi don in brown blazer and tinted aviators holding a lit cigar'
  },
  bodhi: {
    id: 'bodhi',
    displayName: 'BODHI KALPAK',
    canonicalRole: 'Bodhi Kalpak • Kalpak Syndicate Heir',
    gender: 'male',
    portraitKey: 'bodhi',
    initials: 'BK',
    accentHex: '#ef4444',
    altText: 'Bodhi Kalpak — Flamboyant syndicate heir in red-and-gold baroque shirt and crimson shades'
  },
  chakri: {
    id: 'chakri',
    displayName: 'CHAKRI KALPAK',
    canonicalRole: 'Chakri Kalpak • Kalpak Syndicate Patriarch',
    gender: 'male',
    portraitKey: 'chakri',
    initials: 'CK',
    accentHex: '#a855f7',
    altText: 'Chakri Kalpak — Kalpak syndicate patriarch awaiting his escape jet at Dabolim'
  }
};

export interface DialogueBeat {
  id: string;
  actId: ActId;
  sceneId: SequenceAtmosphere;
  trigger: DialogueTrigger;
  speakerId: CharacterId;
  speaker: string;
  roleTitle: string;
  portraitKey: PortraitKey;
  tanglish: string;
  english: string;
}

export interface SequenceConfig {
  id: ActId;
  seqLabel: string;
  title: string;
  location: string;
  atmosphere: SequenceAtmosphere;
  outfit: TigerOutfit;
  difficultyLabel: string;
  stakes: string;
  twistTease: string;
  rewardTitle: string;
  rewardBadge: string;
  storyline: string;
  objectiveSummary: string;
  tacticalTip: string;
  allowedSpeakers: CharacterId[];
  cinemaBanner: {
    supertitle: string;
    headline: string;
    quote: string;
    portraitKey: PortraitKey;
  };
  allyName?: string;
  allyDescription?: string;
  parTimeMs: number;
  enemyCount: number;
  bossName?: string;
  bossPortraitKey?: PortraitKey;
  antagonistPortraitKey: PortraitKey;
  sabotageLabel: string;
  stealthViji: boolean;
  hasMarketChain?: boolean;
  beats: {
    intro: DialogueBeat;
    objectiveProgress: DialogueBeat;
    twist: DialogueBeat;
    bossTaunt?: DialogueBeat;
    hukum: DialogueBeat;
    cameo?: DialogueBeat;
    victory: DialogueBeat;
    busted: DialogueBeat;
    epilogue?: DialogueBeat;
  };
}

export const JAILER_SEQUENCES: SequenceConfig[] = [
  {
    id: 1,
    seqLabel: 'ACT 01',
    title: 'The Seaside Shack Massacre',
    location: 'Stormy Coastal Beach Shack & Palm Grove — Midnight Lightning',
    atmosphere: 'shack_storm',
    outfit: 'shack_white',
    difficultyLabel: 'RECON • ONBOARDING',
    stakes: 'Syndicate scouts are tracing Tiger’s identity back to his family home in Chennai.',
    twistTease: 'Smashing Captain Raju’s coastal radio reveals who actually ordered the hit.',
    rewardTitle: 'Mylapore Veshti Cover & Coastal Intel',
    rewardBadge: 'SHACK SURVIVOR',
    storyline:
      "Inside a lightning-lit seaside shack, retired Jailer Muthuvel 'Tiger' Pandian emerges in a crimson-spattered white linen shirt with aviator shades, a lit cigar, and an Aruval machete as Captain Raju's syndicate scouts kick down the doors to confirm whether Varman's killer still lives.",
    objectiveSummary:
      'Smash Captain Raju’s Syndicate Radio Crate [E] on the north shack counter, clear 5 syndicate scouts (try Aruval combos [Click] & Cigar barrel blasts [Q]), and defeat Boss Captain Raju.',
    tacticalTip:
      'Follow the glowing golden beacon onto the north deck [SPACE] to smash the Radio Crate [E]. Toss your lit Cigar [Q] near red fuel barrels to detonate scouts and charge HUKUM [R] fast!',
    allowedSpeakers: ['tiger', 'raju'],
    cinemaBanner: {
      supertitle: 'ACT 01 // COASTAL SHACK SET-PIECE',
      headline: 'TIGER RETURNS TO THE SHACK',
      quote: '"Narasimha-va? Mathew-ah? Illa... Muthuvel Pandian."',
      portraitKey: 'tiger'
    },
    sabotageLabel: 'Syndicate Radio Crate',
    parTimeMs: 85000,
    enemyCount: 6,
    bossName: 'CAPTAIN RAJU (Coastal Scout)',
    bossPortraitKey: 'raju',
    antagonistPortraitKey: 'raju',
    stealthViji: false,
    beats: {
      intro: {
        id: 'act1_intro',
        actId: 1,
        sceneId: 'shack_storm',
        trigger: 'intro',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • SEASIDE SHACK',
        portraitKey: 'tiger',
        tanglish: 'Tea kudikka vandhaen... Raju boys kathava udachaanga. Innaiku intha beach shack-la aruval pesum!',
        english: "I only stopped for midnight tea... Captain Raju's scouts kicked the shack door in. Tonight the Aruval speaks!"
      },
      objectiveProgress: {
        id: 'act1_progress',
        actId: 1,
        sceneId: 'shack_storm',
        trigger: 'objectiveProgress',
        speakerId: 'raju',
        speaker: 'CAPTAIN RAJU',
        roleTitle: 'CAPTAIN RAJU • NORTH SHACK COUNTER',
        portraitKey: 'raju',
        tanglish: 'Dei! Roof snipers lock pannunga! Andha radio crate-ah thoda vidaadheenga — Goa-ku signal poganum!',
        english: "Roof snipers, lock on! Don't let that old man touch our radio crate — Goa needs confirmation!"
      },
      twist: {
        id: 'act1_twist',
        actId: 1,
        sceneId: 'shack_storm',
        trigger: 'twist',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • RADIO INTERCEPTED',
        portraitKey: 'tiger',
        tanglish: 'Radio-la oru per dhaan repeat aagudhu — Chakri Kalpak. Avan paiyan Bodhi en kudumbatha theduraan... Muthalla veetuku poyi Viji kooda Mylapore market poganum, cover odaiyaama.',
        english: "One name keeps repeating on their radio — Chakri Kalpak. His son Bodhi is hunting my family... First, home to Viji and the Mylapore market, cover intact."
      },
      bossTaunt: {
        id: 'act1_boss_taunt',
        actId: 1,
        sceneId: 'shack_storm',
        trigger: 'bossTaunt',
        speakerId: 'raju',
        speaker: 'CAPTAIN RAJU',
        roleTitle: 'CAPTAIN RAJU • CORNERED AT THE SHACK',
        portraitKey: 'raju',
        tanglish: 'Varman-ah mudicha Jailer nee dhaan-nu therinju pochu! Intha mazhaiyila unna vidamaatten!',
        english: "So the rumors were true — you really are the Jailer who ended Varman! You're not walking out of this storm!"
      },
      hukum: {
        id: 'act1_hukum',
        actId: 1,
        sceneId: 'shack_storm',
        trigger: 'hukum',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • 360° SPECTACLE FLIP',
        portraitKey: 'tiger',
        tanglish: 'Mazhai nikkalaam, aana intha shack-la en satham dhaan kadaisi satham!',
        english: "The storm may pass, but in this shack my word is the last one standing!"
      },
      victory: {
        id: 'act1_victory',
        actId: 1,
        sceneId: 'shack_storm',
        trigger: 'victory',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • SHACK CLEARED',
        portraitKey: 'tiger',
        tanglish: 'Shack kaali, radio-vum mudinjathu. Naalai kaalaila Viji kooda Mylapore market shopping poganum.',
        english: 'Shack cleared and their coastal beacon is dead. Tomorrow morning: grocery duty at Mylapore Bazaar with Viji.'
      },
      busted: {
        id: 'act1_busted',
        actId: 1,
        sceneId: 'shack_storm',
        trigger: 'busted',
        speakerId: 'raju',
        speaker: 'CAPTAIN RAJU',
        roleTitle: 'CAPTAIN RAJU • SHACK OVERRUN',
        portraitKey: 'raju',
        tanglish: 'Goa-ku report anuppunga! Retired Tiger intha coastal shack-laye vizhundhuttaan!',
        english: 'Radio Goa — the retired Tiger fell right here in the beach shack!'
      }
    }
  },
  {
    id: 2,
    seqLabel: 'ACT 02',
    title: 'Mylapore Bazaar: Family Cover',
    location: 'Temple Mandapam Square, Vimal Taxi & Fireworks Market — Dusk',
    atmosphere: 'market_dusk',
    outfit: 'veshti_market',
    difficultyLabel: 'COVERT • FAMILY STEALTH',
    stakes: 'If Viji spots open gunplay in the bazaar, Tiger’s retired family cover collapses.',
    twistTease: 'One Pollachi Coconut kick turns the market into an "accidental" Diwali fireworks chain.',
    rewardTitle: 'Tihar Safari Jacket & Pollachi Chain Badge',
    rewardBadge: 'GHOST OF MYLAPORE',
    storyline:
      "Dressed in a crisp silk Veshti with jasmine groceries in hand, Tiger strolls through Mylapore Temple Square while Viji browses right beside him. Dileep's 5 cartel spotters are closing in around Vimal's Premier Padmini cab — eliminate them quietly without letting Viji catch a single fight!",
    objectiveSummary:
      'Keep Viji’s suspicion under 100%, kick the Pollachi Coconut Chain Trap [E] by the auto-rickshaw to blast the Diwali Fireworks Cart, and clear all 5 Mylapore bazaar scouts.',
    tacticalTip:
      'Stay outside Viji’s golden sight cone or hide in foliage [C] / climb striped shop awnings [SPACE]. Kick the glowing Pollachi Coconut [E] to launch the Auto-Rickshaw into the Fireworks Cart!',
    allowedSpeakers: ['tiger', 'viji', 'vimal'],
    cinemaBanner: {
      supertitle: 'ACT 02 // FAMILY SECRECY STEALTH',
      headline: 'VESHTI SWAGGER IN MYLAPORE BAZAAR',
      quote: '"Veetla Retired Jailer... Street-la Tiger."',
      portraitKey: 'tiger'
    },
    sabotageLabel: 'Pollachi Coconut Chain Trap',
    parTimeMs: 80000,
    enemyCount: 5,
    antagonistPortraitKey: 'viji',
    stealthViji: true,
    hasMarketChain: true,
    beats: {
      intro: {
        id: 'act2_intro',
        actId: 2,
        sceneId: 'market_dusk',
        trigger: 'intro',
        speakerId: 'viji',
        speaker: 'VIJI',
        roleTitle: 'VIJI PANDIAN • MYLAPORE TEMPLE SQUARE',
        portraitKey: 'viji',
        tanglish: 'Ennanga! Kaila coconut-um koodaiyum vachukittu Vimal taxi pakkam enna panreenga? Zero vambu today!',
        english: "Hey! What are you eyeing near Vimal's cab with a coconut in your hand? Promise me — zero street trouble today!"
      },
      objectiveProgress: {
        id: 'act2_progress',
        actId: 2,
        sceneId: 'market_dusk',
        trigger: 'objectiveProgress',
        speakerId: 'vimal',
        speaker: 'VIMAL',
        roleTitle: 'VIMAL • BY THE PREMIER PADMINI CAB',
        portraitKey: 'vimal',
        tanglish: 'Thalaiva! Awning mela rendu spotters! Viji Madam thirumbura munna andha Pollachi coconut-ah uthainga — apram Moorthy Sir unga cab-ku kaathiruppaaru!',
        english: "Boss! Two spotters on the shop awnings! Kick that Pollachi coconut before Viji Madam turns — Moorthy Sir is waiting on our cab next!"
      },
      twist: {
        id: 'act2_twist',
        actId: 2,
        sceneId: 'market_dusk',
        trigger: 'twist',
        speakerId: 'vimal',
        speaker: 'VIMAL',
        roleTitle: 'VIMAL • FIREWORKS CHAIN DETONATED',
        portraitKey: 'vimal',
        tanglish: 'Aiyayyo Thalaiva! Oru coconut-la Auto-Rickshaw + Fireworks cart mothama vedichu pochu! Moorthy Sir Attappadi Bridge-ku vara solraaru!',
        english: 'Whoa Boss! One coconut kick sent the Auto-Rickshaw straight into the Fireworks Cart! Moorthy Sir needs our cab at Attappadi Bridge!'
      },
      hukum: {
        id: 'act2_hukum',
        actId: 2,
        sceneId: 'market_dusk',
        trigger: 'hukum',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • VESHTI OVERDRIVE',
        portraitKey: 'tiger',
        tanglish: 'Viji kannu imai thirumburathukulla... market kanakku mudinjudhu, satham illaama.',
        english: 'Before Viji even blinks... the bazaar account is settled, without a sound.'
      },
      victory: {
        id: 'act2_victory',
        actId: 2,
        sceneId: 'market_dusk',
        trigger: 'victory',
        speakerId: 'viji',
        speaker: 'VIJI',
        roleTitle: 'VIJI PANDIAN • COVER INTACT',
        portraitKey: 'viji',
        tanglish: 'Nalla koil thiruvizha pattaasu satham kekkudhu... Sari vaanga, Vimal car-la veetuku polam.',
        english: "Lovely temple festival firecrackers tonight... Come on, let's hop into Vimal's cab."
      },
      busted: {
        id: 'act2_busted',
        actId: 2,
        sceneId: 'market_dusk',
        trigger: 'busted',
        speakerId: 'viji',
        speaker: 'VIJI',
        roleTitle: 'VIJI PANDIAN • FAMILY COVER BLOWN',
        portraitKey: 'viji',
        tanglish: 'Ennanga panreenga nadu Mylapore market-la?! Intha vayasula ethukku intha sandai ellam?!',
        english: 'What on earth are you doing fighting in the middle of Mylapore Market?!'
      }
    }
  },
  {
    id: 3,
    seqLabel: 'ACT 03',
    title: "Attappadi Bridge: Undercover & Dileep's End",
    location: 'Rain-Soaked Suspension Bridge, Cartel SUVs & Span — Night',
    atmosphere: 'river_bridge',
    outfit: 'jailer_jacket',
    difficultyLabel: 'AMBUSH • HEAVY PARRY',
    stakes: 'Dileep’s 6-SUV convoy has trapped Vimal and Moorthy Sir on a storm-lashed bridge.',
    twistTease: 'Blowing the SUV fuel valve forces Dileep to reveal the Kalpak Villa mastermind in Goa.',
    rewardTitle: 'Goa Villa Blueprint & Narasimha Hotline [3]',
    rewardBadge: 'BRIDGE JUDGE',
    storyline:
      "Posing as a humble driver for panicking politician Moorthy Sir alongside taxi driver Vimal, Tiger rolls straight into Dileep's suspension bridge blockade. Haunted by Varman's fall, Dileep sends 5 bridge enforcers forward to finish the old man in the rain.",
    objectiveSummary:
      'Sabotage the Cartel SUV Fuel Valve [E] to shatter the blockade, defend Vimal & Moorthy by parrying [F] or slicing 5 bridge enforcers, and defeat Boss Dileep.',
    tacticalTip:
      'Press [F] when Dileep flashes RED to Counter-Parry his heavy strike! Climb the steel bridge container [SPACE] to drop onto enforcers with an Air Machete Takedown [E].',
    allowedSpeakers: ['tiger', 'moorthy', 'vimal', 'dileep'],
    cinemaBanner: {
      supertitle: 'ACT 03 // UNDERCOVER CONFRONTATION',
      headline: 'BLOOD ON ATTAPPADI BRIDGE',
      quote: '"Driver-ah vandhaen... Inga judge-ah nippaen."',
      portraitKey: 'tiger'
    },
    sabotageLabel: 'Cartel SUV Fuel Valve',
    parTimeMs: 92000,
    enemyCount: 6,
    bossName: 'DILEEP (Cartel Enforcer)',
    bossPortraitKey: 'dileep',
    antagonistPortraitKey: 'dileep',
    stealthViji: false,
    beats: {
      intro: {
        id: 'act3_intro',
        actId: 3,
        sceneId: 'river_bridge',
        trigger: 'intro',
        speakerId: 'moorthy',
        speaker: 'MOORTHY',
        roleTitle: 'MOORTHY SIR • TRAPPED BY THE TAXI',
        portraitKey: 'moorthy',
        tanglish: 'Driver-ey! Oru VIP phone call potta podhum... Aana ippo 6 black SUVs Attappadi bridge-ah block pannitte nikkudhe Vimal!!',
        english: 'Driver! One VIP phone call from me handles anything... wait, why are six cartel SUVs sealing off Attappadi Bridge, Vimal?!'
      },
      objectiveProgress: {
        id: 'act3_progress',
        actId: 3,
        sceneId: 'river_bridge',
        trigger: 'objectiveProgress',
        speakerId: 'vimal',
        speaker: 'VIMAL',
        roleTitle: 'VIMAL • DUCKING BEHIND THE CAB',
        portraitKey: 'vimal',
        tanglish: 'Thalaiva! Left black SUV pakkam fuel valve leak aagudhu! Adha udacha blockade mothama gaali — Moorthy Sir-ah kaappaathunga!',
        english: 'Boss! The fuel valve on that left cartel SUV is exposed — blow it to break the blockade and keep Moorthy Sir alive!'
      },
      twist: {
        id: 'act3_twist',
        actId: 3,
        sceneId: 'river_bridge',
        trigger: 'twist',
        speakerId: 'dileep',
        speaker: 'DILEEP',
        roleTitle: 'DILEEP • VARMAN ENFORCER',
        portraitKey: 'dileep',
        tanglish: 'Nee verum driver illa... Varman-ah mudicha andha Jailer thana nee?! Innaiku intha bridge-la un kadhai mudiyum!',
        english: "You're no ordinary driver... You're the Jailer who ended Varman! Tonight Attappadi Bridge becomes your grave!"
      },
      bossTaunt: {
        id: 'act3_boss_taunt',
        actId: 3,
        sceneId: 'river_bridge',
        trigger: 'bossTaunt',
        speakerId: 'dileep',
        speaker: 'DILEEP',
        roleTitle: 'DILEEP • WOUNDED ON THE SPAN',
        portraitKey: 'dileep',
        tanglish: 'SUV poona enna?! Naan innum uyiroda irukkaen — paakkalaam un aruval-ah illa en blade-ah!',
        english: "So you blew my convoy — I'm still standing! Let's see whose blade owns this bridge!"
      },
      hukum: {
        id: 'act3_hukum',
        actId: 3,
        sceneId: 'river_bridge',
        trigger: 'hukum',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • BRIDGE VERDICT',
        portraitKey: 'tiger',
        tanglish: 'Varman chapter mudinju pochu, Dileep. Adutha page Goa — Bodhi-yum Chakri-yum enna ethirpaakkalaam.',
        english: "Varman's chapter is closed, Dileep. The next page is Goa — Bodhi and Chakri can expect me."
      },
      victory: {
        id: 'act3_victory',
        actId: 3,
        sceneId: 'river_bridge',
        trigger: 'victory',
        speakerId: 'dileep',
        speaker: 'DILEEP',
        roleTitle: 'DILEEP • DEFEATED ON THE BRIDGE',
        portraitKey: 'dileep',
        tanglish: 'Goa... Chakri order pottutaan. Kantha-vum Bodhi-yum un kudumbathaiyum Moorthy maari allies-aiyum kurivechuttaanga...',
        english: 'Goa... Chakri gave the order himself. Kantha and Bodhi have marked your family and allies like Moorthy...'
      },
      busted: {
        id: 'act3_busted',
        actId: 3,
        sceneId: 'river_bridge',
        trigger: 'busted',
        speakerId: 'dileep',
        speaker: 'DILEEP',
        roleTitle: 'DILEEP • BRIDGE BLOCKADE HELD',
        portraitKey: 'dileep',
        tanglish: 'Varman-ku pazhi vaangitten! Attappadi Bridge-la Tiger kadhai mudinjathu!',
        english: 'Varman is avenged! The Tiger never made it past Attappadi Bridge!'
      }
    }
  },
  {
    id: 4,
    seqLabel: 'ACT 04',
    title: "Goa Portuguese Villa: Narasimha's Storm",
    location: 'Floodlit Goan Villa Courtyard, Balcony & Pool — Crimson Twilight',
    atmosphere: 'goa_villa',
    outfit: 'jailer_jacket',
    difficultyLabel: 'ASSAULT • ALLY CAMEO',
    stakes: 'Kantha Kalpak is scrubbing the Idol Smuggling ledgers before her brother escapes Goa.',
    twistTease: 'Smashing both balcony Vault Terminals forces Kantha to signal Bodhi’s Dabolim escape jet.',
    rewardTitle: 'Kalpak Smuggling Ledgers & Mathew Sedan Call [3]',
    rewardBadge: 'CITADEL BREAKER',
    storyline:
      "Inside the Kalpak family's floodlit Portuguese heritage villa, cold strategist Kantha Kalpak watches from the north balcony while counter-snipers guard two Idol Smuggling Vaults. Sworn Mysuru brother Narasimha stands primed at the courtyard gates [3].",
    objectiveSummary:
      'Vault onto both villa balconies [SPACE] to smash the West & East Idol Vault Terminals [E], press [3] to summon Narasimha’s Hero Entry, and clear all 8 Kalpak elite guards.',
    tacticalTip:
      'Hit [3] to unleash Narasimha! He storms through the courtyard gates with a golden shockwave, eliminates nearby guards, and restores +30% Composure.',
    allowedSpeakers: ['tiger', 'narasimha', 'kantha'],
    cinemaBanner: {
      supertitle: 'ACT 04 // NARASIMHA CAMEO ENTRY',
      headline: 'THE KALPAK CITADEL, GOA',
      quote: '"Narasimha vanthaachu... Villa gate-ah moodunga!"',
      portraitKey: 'narasimha'
    },
    allyName: 'Narasimha [3]',
    allyDescription: 'Sworn brother Narasimha storms the villa gates with dual pistols & +30% Composure boost.',
    antagonistPortraitKey: 'kantha',
    sabotageLabel: 'Kalpak Vault Terminal',
    parTimeMs: 105000,
    enemyCount: 8,
    stealthViji: false,
    beats: {
      intro: {
        id: 'act4_intro',
        actId: 4,
        sceneId: 'goa_villa',
        trigger: 'intro',
        speakerId: 'narasimha',
        speaker: 'NARASIMHA',
        roleTitle: 'NARASIMHA • MYSURU BROTHERHOOD',
        portraitKey: 'narasimha',
        tanglish: 'Muthuvel Anna! Dileep kadaisi vaarthai Goa dhaan. Moorthy Sir safe, aana Chakri-yoda villa ulla Kantha ledger-ah azhikkuraa — naan main gate-la nikkuraen, koopdu!',
        english: 'Brother Muthuvel! Dileep\'s last word pointed to Goa. Moorthy Sir is safe, but Kantha is scrubbing Chakri\'s ledgers inside — I\'m at the main gate, call me in!'
      },
      objectiveProgress: {
        id: 'act4_progress',
        actId: 4,
        sceneId: 'goa_villa',
        trigger: 'objectiveProgress',
        speakerId: 'kantha',
        speaker: 'KANTHA KALPAK',
        roleTitle: 'KANTHA KALPAK • UPPER VILLA BALCONY',
        portraitKey: 'kantha',
        tanglish: 'Oru vault terminal udachittaa podhuma Jailer? Rendavathu ledger-ah thodurathukku munna en snipers unna mudippaanga.',
        english: 'One vault terminal down, Jailer? My balcony snipers will end this before you ever reach the second ledger.'
      },
      twist: {
        id: 'act4_twist',
        actId: 4,
        sceneId: 'goa_villa',
        trigger: 'twist',
        speakerId: 'kantha',
        speaker: 'KANTHA KALPAK',
        roleTitle: 'KANTHA KALPAK • BALCONY EVACUATION ORDER',
        portraitKey: 'kantha',
        tanglish: 'Rendu vault-um gaali... Nalla vilaiyaadureenga Jailer. Bodhi, private jet-ah Dabolim airstrip-la ready pannu!',
        english: 'Both vaults breached... Well played, Jailer. Bodhi, fuel the private jet at Dabolim Airstrip immediately!'
      },
      cameo: {
        id: 'act4_cameo',
        actId: 4,
        sceneId: 'goa_villa',
        trigger: 'cameo',
        speakerId: 'narasimha',
        speaker: 'NARASIMHA',
        roleTitle: 'NARASIMHA • COURTYARD STORM ENTRY',
        portraitKey: 'narasimha',
        tanglish: 'Puli padhungurathu paayurathukku thaan! Kalpak villa innaiku saambal!',
        english: 'The Tiger crouches only to pounce! Today the Kalpak Villa turns to ash!'
      },
      hukum: {
        id: 'act4_hukum',
        actId: 4,
        sceneId: 'goa_villa',
        trigger: 'hukum',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • GOA CITADEL HUKUM',
        portraitKey: 'tiger',
        tanglish: 'Kantha, balcony-la irundhu nalla paarunga... Unga kottai kathavu ippo en kaiyila!',
        english: 'Watch closely from your balcony, Kantha... your citadel gate answers to me now!'
      },
      victory: {
        id: 'act4_victory',
        actId: 4,
        sceneId: 'goa_villa',
        trigger: 'victory',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • LEDGERS SEIZED',
        portraitKey: 'tiger',
        tanglish: 'Vaults open! Kantha thappichuttaa, aana Bodhi-yum Chakri-yum Dabolim runway-ku oduraanga. Veetuku oru phone, apram flight-ah niruthanum!',
        english: 'Both vaults are smashed! Kantha slipped away, but Bodhi and Chakri are sprinting for Dabolim Runway. One call home — then ground that jet!'
      },
      busted: {
        id: 'act4_busted',
        actId: 4,
        sceneId: 'goa_villa',
        trigger: 'busted',
        speakerId: 'kantha',
        speaker: 'KANTHA KALPAK',
        roleTitle: 'KANTHA KALPAK • VILLA SECURED',
        portraitKey: 'kantha',
        tanglish: 'Courtyard-ah clean pannunga. Jailer Muthuvel Pandian Goa-la irundhu thirumba maattaaru.',
        english: 'Clear the courtyard. Jailer Muthuvel Pandian will not be leaving Goa tonight.'
      }
    }
  },
  {
    id: 5,
    seqLabel: 'ACT 05',
    title: "Dabolim Runway Climax: Mathew & 'Good Morning'",
    location: 'Private Airport Tarmac, Escape Jet & Hangar — Blazing Sunset',
    atmosphere: 'runway_climax',
    outfit: 'jailer_jacket',
    difficultyLabel: 'FINALE • BOSS SHOWDOWN',
    stakes: 'Patriarch Chakri and Bodhi Kalpak are seconds from airborne escape out of Goa.',
    twistTease: 'Grounding the jet triggers Bodhi’s final rage — and Kantha’s chilling post-battle call.',
    rewardTitle: 'Tiger Ka Hukum — Master Operative & Jailer 3 Teaser',
    rewardBadge: 'TIGER KA HUKUM',
    storyline:
      "Sunset climax on the Dabolim private tarmac. Patriarch Chakri Kalpak waits at the boarding stairs of his escape jet while unhinged heir Bodhi Kalpak commands runway snipers. Summon Kochi don Mathew in his vintage black sedan [3], ground the jet, and settle the score!",
    objectiveSummary:
      'Smash both Escape Jet Wheel Clamps [E] to ground the flight, press [3] for Mathew’s Vintage Sedan Intercept, clear runway snipers, and defeat Final Boss Bodhi Kalpak.',
    tacticalTip:
      'Press [3] to drift Mathew’s vintage black sedan onto the tarmac! Smash both glowing Jet Wheel Clamps [E] before facing Bodhi — each clamp charges +30% HUKUM and breaks his escape plan.',
    allowedSpeakers: ['tiger', 'mathew', 'bodhi', 'kantha', 'chakri'],
    cinemaBanner: {
      supertitle: 'ACT 05 // MATHEW INTERCEPT + GRAND FINALE',
      headline: 'CHECKMATE AT DABOLIM AIRSTRIP',
      quote: '"Nammude vintage sedan tarmac-la ethi, Tiger!"',
      portraitKey: 'mathew'
    },
    allyName: 'Mathew [3]',
    allyDescription: 'Mathew drifts onto the tarmac in his vintage black sedan with sniper cover & mayhem.',
    bossName: 'BODHI KALPAK (Syndicate Heir)',
    bossPortraitKey: 'bodhi',
    antagonistPortraitKey: 'bodhi',
    sabotageLabel: 'Jet Wheel Clamp',
    parTimeMs: 120000,
    enemyCount: 7,
    stealthViji: false,
    beats: {
      intro: {
        id: 'act5_intro',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'intro',
        speakerId: 'mathew',
        speaker: 'MATHEW',
        roleTitle: 'MATHEW • KOCHI DON',
        portraitKey: 'mathew',
        tanglish: 'Tiger! Narasimha villa-la irundhu message anuppinaan. Chakri jet stairs-la nikkuraan, Bodhi sniper vechirukkaan — rendu wheel clamp-um udachu, avanga parakkakoodathu!',
        english: 'Tiger! Narasimha sent word from the villa. Chakri waits at the jet stairs and Bodhi has snipers up — smash both wheel clamps so neither leaves this tarmac!'
      },
      objectiveProgress: {
        id: 'act5_progress',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'objectiveProgress',
        speakerId: 'bodhi',
        speaker: 'BODHI KALPAK',
        roleTitle: 'BODHI KALPAK • BY THE ESCAPE JET',
        portraitKey: 'bodhi',
        tanglish: 'DEI!! Oru wheel clamp udachittaanaa?! Runway snipers — avan innoru clamp-ah thoda munna sudunga da!',
        english: 'HEY!! He shattered one wheel clamp?! Runway snipers — drop him before he touches the second clamp!'
      },
      twist: {
        id: 'act5_twist',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'twist',
        speakerId: 'bodhi',
        speaker: 'BODHI KALPAK',
        roleTitle: 'BODHI KALPAK • JET GROUNDED',
        portraitKey: 'bodhi',
        tanglish: 'EN FLIGHT-AH LOCK PANNITIYAA THAATHA?! Nee Tiger-na... Innaiku un kathaiku climax naan eludharaen!',
        english: 'YOU GROUNDED MY ESCAPE JET?! You think you’re the Tiger?! Then I’ll write your climax right on this tarmac!'
      },
      bossTaunt: {
        id: 'act5_boss_taunt',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'bossTaunt',
        speakerId: 'bodhi',
        speaker: 'BODHI KALPAK',
        roleTitle: 'BODHI KALPAK • UNHINGED ON THE TARMAC',
        portraitKey: 'bodhi',
        tanglish: 'AHAHAHA! Kalpak empire oru flight-la mudiyathu Jailer! Un specs-ah udachu intha runway-la poduraen!',
        english: 'HAHAHA! The Kalpak empire does not end on one runway, Jailer! I will shatter those shades on this tarmac!'
      },
      cameo: {
        id: 'act5_cameo',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'cameo',
        speakerId: 'mathew',
        speaker: 'MATHEW',
        roleTitle: 'MATHEW • VINTAGE SEDAN INTERCEPT',
        portraitKey: 'mathew',
        tanglish: 'Runway clear aakkam, Tiger! Nammude boys sniper cover eduthu — Bodhi-kku escape illa!',
        english: 'Clearing the tarmac, Tiger! My crew has sniper cover locked — Bodhi is going nowhere!'
      },
      hukum: {
        id: 'act5_hukum',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'hukum',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • TIGER KA HUKUM',
        portraitKey: 'tiger',
        tanglish: 'Tihar-la irundhu Dabolim varaikkum... ore oru Tiger dhaan. HUKUM!',
        english: 'From Tihar Prison to Dabolim Runway... there is only one Tiger. HUKUM!'
      },
      victory: {
        id: 'act5_victory',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'victory',
        speakerId: 'tiger',
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • CHAKRI CHECKMATED',
        portraitKey: 'tiger',
        tanglish: 'Bodhi mudinjathu... Chakri Kalpak checkmate! Aana Goa balcony-la irundha Kantha enga ponaa?',
        english: 'Bodhi is down and Chakri Kalpak is checkmated! Wait — where did Kantha vanish to?'
      },
      busted: {
        id: 'act5_busted',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'busted',
        speakerId: 'bodhi',
        speaker: 'BODHI KALPAK',
        roleTitle: 'BODHI KALPAK • TAKEOFF CLEARED',
        portraitKey: 'bodhi',
        tanglish: 'Appa, jet-la erunga! Tiger-oda hukum Dabolim tarmac-laye mudinju pochu!',
        english: 'Father, board the jet! The Tiger’s decree ended right here on Dabolim Runway!'
      },
      epilogue: {
        id: 'act5_epilogue',
        actId: 5,
        sceneId: 'runway_climax',
        trigger: 'epilogue',
        speakerId: 'kantha',
        speaker: 'KANTHA KALPAK',
        roleTitle: 'KANTHA KALPAK • INCOMING CALL (JAILER 3 TEASER)',
        portraitKey: 'kantha',
        tanglish: '"Good Morning, Jailer Muthuvel Pandian... Appa-vum thambi-yum mudinju poitaanga-nu nenachingala? Aattam ippo thaan aarambam."',
        english: '"Good Morning, Jailer Muthuvel Pandian... Thought the Kalpak Empire fell with my father and brother? The real chess match begins now."'
      }
    }
  }
];
