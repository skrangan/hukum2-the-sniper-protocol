export type PortraitKey =
  | 'tiger'
  | 'viji'
  | 'vimal'
  | 'moorthy'
  | 'mathew'
  | 'narasimha'
  | 'poster'
  | 'dileep'
  | 'bodhi'
  | 'kantha';

export type TigerOutfit = 'shack_white' | 'veshti_market' | 'jailer_jacket';

export type SequenceAtmosphere =
  | 'shack_storm'
  | 'market_dusk'
  | 'river_bridge'
  | 'goa_villa'
  | 'runway_climax';

export interface DialogueBeat {
  speaker: string;
  roleTitle: string;
  portraitKey: PortraitKey;
  tanglish: string;
  english: string;
}

export interface SequenceConfig {
  id: number;
  seqLabel: string;
  title: string;
  location: string;
  atmosphere: SequenceAtmosphere;
  outfit: TigerOutfit;
  storyline: string;
  objectiveSummary: string;
  tacticalTip: string;
  cinemaBanner: {
    supertitle: string;
    headline: string;
    quote: string;
  };
  allyName?: string;
  allyDescription?: string;
  parTimeMs: number;
  enemyCount: number;
  bossName?: string;
  bossPortraitKey?: PortraitKey;
  sabotageLabel?: string;
  stealthViji: boolean;
  hasMarketChain?: boolean;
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
    seqLabel: 'ACT 01',
    title: 'The Seaside Shack Massacre',
    location: 'Stormy Coastal Beach Shack & Palm Grove — Midnight Lightning',
    atmosphere: 'shack_storm',
    outfit: 'shack_white',
    storyline:
      "Inside a lightning-lit seaside shack, retired Jailer Muthuvel 'Tiger' Pandian emerges in a crimson-spattered white linen shirt with aviator shades, a lit cigar, and an Aruval machete as Captain Raju's syndicate goons kick down the doors to verify the rumors about Varman's killer.",
    objectiveSummary:
      'Chain 3-hit Aruval combos [Click], toss your Cigar [Q] into explosive fuel barrels, smash Captain Raju’s radio crate [E], unleash Specs Flip HUKUM [R], and execute Boss Captain Raju.',
    tacticalTip:
      'Toss your lit Cigar [Q] next to red fuel barrels for a fiery shockwave, or vault onto the corrugated shack roof [SPACE] and plunge down with an Air Machete Drop [E]!',
    cinemaBanner: {
      supertitle: 'ACT 01 // NELSON TEASER SET-PIECE',
      headline: 'TIGER RETURNS TO THE SHACK',
      quote: '"Narasimha-va? Mathew-ah? Illa... Muthuvel Pandian."'
    },
    sabotageLabel: 'Syndicate Radio Crate',
    parTimeMs: 80000,
    enemyCount: 6,
    bossName: 'CAPTAIN RAJU (Syndicate Scout)',
    bossPortraitKey: 'dileep',
    stealthViji: false,
    beats: {
      intro: {
        speaker: 'TIGER',
        roleTitle: 'SUPERSTAR RAJINIKANTH • MUTHUVEL PANDIAN',
        portraitKey: 'tiger',
        tanglish: 'Tea kudikka vandhaen... Raju boys kathava udachaanga. Innaiku aruval pesum!',
        english: "I only came to finish my tea... Captain Raju's boys kicked the door in. Tonight the machete speaks!"
      },
      twist: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • TRACKING THE EMPIRE',
        portraitKey: 'tiger',
        tanglish: 'Radio signal Goa Kalpak empire-oda link aagudhu... Muthalla veetuku poyi Viji kitta pesanum.',
        english: "Their radio traces straight to Goa's Kalpak Syndicate... First I need to get home to Viji before she suspects anything."
      },
      hukum: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • 360° SPECTACLE FLIP',
        portraitKey: 'tiger',
        tanglish: 'Idhu saadhaarakaran kadhai illa... Tiger-oda HUKUM!',
        english: "This isn't an ordinary showdown... This is TIGER KA HUKUM!"
      },
      victory: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • CLEAN SWEEP',
        portraitKey: 'tiger',
        tanglish: 'Shack kaali. Naalai kaalaila Viji kooda Mylapore market shopping poganum.',
        english: 'Shack cleared. Tomorrow morning I have grocery duty at Mylapore Bazaar with Viji.'
      }
    }
  },
  {
    id: 2,
    seqLabel: 'ACT 02',
    title: 'Mylapore Bazaar: Family Cover (Tiger & Viji)',
    location: 'Temple Mandapam Square, Vimal Taxi & Fireworks Market — Dusk',
    atmosphere: 'market_dusk',
    outfit: 'veshti_market',
    storyline:
      "Dressed in a crisp silk Veshti with white jasmine groceries in hand, Tiger walks through Mylapore Market while Viji Pandian browses right beside him. Dileep's 5 market scouts lurk near Vimal's Premier Padmini taxi — eliminate them silently WITHOUT letting Viji see open violence!",
    objectiveSummary:
      'Keep Viji’s suspicion below 100%, take down 5 cartel scouts from shop awnings [SPACE] / foliage [C], and kick the Pollachi Coconut [E] to launch the Auto-Rickshaw into the Diwali Fireworks Cart!',
    tacticalTip:
      'Step near the glowing Pollachi Coconut [E] by the auto-rickshaw to trigger the classic Jailer chain reaction! Stay out of Viji’s golden cone when striking!',
    cinemaBanner: {
      supertitle: 'ACT 02 // FAMILY SECRECY STEALTH',
      headline: 'VESHTI SWAGGER IN MYLAPORE BAZAAR',
      quote: '"Veetla Retired Jailer... Street-la Tiger."'
    },
    sabotageLabel: 'Pollachi Coconut Chain Trap',
    parTimeMs: 75000,
    enemyCount: 5,
    stealthViji: true,
    hasMarketChain: true,
    beats: {
      intro: {
        speaker: 'VIJI',
        roleTitle: 'VIJI PANDIAN • WATCHING THE SQUARE',
        portraitKey: 'viji',
        tanglish: 'Ennanga! Kaila coconut-um koodaiyum vachukittu Vimal taxi pakkam enna panreenga? Vambu pannatheenga!',
        english: "Hey! What are you eyeing near Vimal's taxi with a coconut in your hand? Promise me — zero street trouble today!"
      },
      twist: {
        speaker: 'VIMAL',
        roleTitle: 'VIMAL • PREMIER PADMINI DRIVER',
        portraitKey: 'vimal',
        tanglish: 'Aiyayyo Thalaiva! Oru coconut-la Auto-Rickshaw + Fireworks cart mothama vedichu pochu! Moorthy Sir bridge-ku vara solraaru!',
        english: 'Whoa Boss! One coconut kick set off the Auto-Rickshaw and Fireworks Cart! Moorthy Sir says to bring the car to Attappadi Bridge!'
      },
      hukum: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • VESHTI OVERDRIVE',
        portraitKey: 'tiger',
        tanglish: 'Viji paakkaatha nerathula... rendu nodiyil kanakku mudippaen. HUKUM!',
        english: 'Before Viji even turns her head... settled in two seconds. HUKUM!'
      },
      victory: {
        speaker: 'VIJI',
        roleTitle: 'VIJI PANDIAN • OBLIVIOUS',
        portraitKey: 'viji',
        tanglish: 'Nalla pattaasu satham kekkudhu... Sari vaanga, Vimal car-la veetuku polam.',
        english: "Must be temple festival firecrackers... Come on, let's hop into Vimal's cab."
      },
      busted: {
        speaker: 'VIJI',
        roleTitle: 'VIJI PANDIAN • COVER BLOWN',
        portraitKey: 'viji',
        tanglish: 'Ennanga panreenga nadu market-la?! Intha vayasula ethukku intha sandai ellam?!',
        english: 'What are you doing fighting in the middle of Mylapore Market?!'
      }
    }
  },
  {
    id: 3,
    seqLabel: 'ACT 03',
    title: "Attappadi Bridge: Undercover & Dileep's End",
    location: 'Rain-Soaked Suspension Bridge, 6 Cartel SUVs & Bridge Span — Night',
    atmosphere: 'river_bridge',
    outfit: 'jailer_jacket',
    storyline:
      "Going undercover as a humble driver alongside panicking politician Moorthy Sir and taxi driver Vimal, Tiger walks straight into Dileep's suspension bridge blockade. Haunted by Varman's ghost, Dileep orders 5 cartel fighters to finish the old man on the bridge.",
    objectiveSummary:
      'Sabotage the Cartel SUV Fuel Valve [E], defend Vimal & Moorthy by parrying [F] or slicing 5 bridge enforcers, and defeat Boss Dileep.',
    tacticalTip:
      'Watch Moorthy ducking beside Vimal’s cab! Press [F] when Dileep flashes RED to Counter-Parry his heavy strike, or climb the bridge watch-crate [SPACE] for an Air Assassination [E].',
    cinemaBanner: {
      supertitle: 'ACT 03 // UNDERCOVER CONFRONTATION',
      headline: 'BLOOD ON ATTAPPADI BRIDGE',
      quote: '"Driver-ah vandhaen... Inga judge-ah nippaen."'
    },
    sabotageLabel: 'Cartel SUV Fuel Valve',
    parTimeMs: 90000,
    enemyCount: 6,
    bossName: 'DILEEP (Cartel Enforcer)',
    bossPortraitKey: 'dileep',
    stealthViji: false,
    beats: {
      intro: {
        speaker: 'MOORTHY',
        roleTitle: 'MOORTHY SIR • CLUELESS POLITICIAN',
        portraitKey: 'moorthy',
        tanglish: 'Driver-ey! Oru phone call potta podhum... Aana ippo 6 black SUVs nammala suthi nikkudhe Vimal!!',
        english: 'Driver! One VIP call from me handles anything... wait, why are six cartel SUVs blocking the entire bridge, Vimal?!'
      },
      twist: {
        speaker: 'DILEEP',
        roleTitle: 'DILEEP • VARMAN ENFORCER',
        portraitKey: 'dileep',
        tanglish: 'Nee verum driver illa... Varman-ah mudicha andha Jailer thana nee?! Innaiku intha bridge-la un kadhai mudiyum!',
        english: "You're no ordinary driver... You're the Jailer who ended Varman! Tonight this bridge becomes your grave!"
      },
      hukum: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • BRIDGE VERDICT',
        portraitKey: 'tiger',
        tanglish: 'Varman chapter mudinju pochu Dileep... Ippo Goa Kalpak empire-ku ticket pottukitten. HUKUM!',
        english: "Varman's chapter is closed, Dileep... Now I'm stamping Goa Kalpak's ticket. HUKUM!"
      },
      victory: {
        speaker: 'DILEEP',
        roleTitle: 'DILEEP • DEFEATED',
        portraitKey: 'dileep',
        tanglish: 'Goa... Kalpak Villa-la Kantha-vum Bodhi-yum un kudumbatha target pannittaanga...',
        english: 'In Goa... Bodhi and Kantha Kalpak already put a hit out on your allies...'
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
    storyline:
      "Inside the Kalpak family's lavish Portuguese heritage villa, cold strategist Kantha Kalpak watches from the upper north balcony while green-laser counter-snipers guard two Idol Smuggling Vaults. Sworn brother Narasimha arrives at the villa gates ready to unleash mayhem.",
    objectiveSummary:
      'Eliminate balcony counter-snipers, smash both Idol Vault Terminals [E], press [3] to trigger Narasimha’s Hero Entry Cutscene, and clear Bodhi’s elite villa squad.',
    tacticalTip:
      'Hit [3] to summon Shiva Rajkumar (Narasimha)! He storms through the courtyard gates with a golden shockwave that clears surrounding goons and restores +30% HP.',
    cinemaBanner: {
      supertitle: 'ACT 04 // SHIVA RAJKUMAR CAMEO ENTRY [3]',
      headline: 'THE KALPAK CITADEL, GOA',
      quote: '"Narasimha vanthaachu... Gate-ah moodunga!"'
    },
    allyName: 'Narasimha [3]',
    allyDescription: 'Sworn brother Narasimha storms the villa gates with dual pistols & a golden shockwave.',
    sabotageLabel: 'Kalpak Vault Terminal',
    parTimeMs: 105000,
    enemyCount: 8,
    stealthViji: false,
    beats: {
      intro: {
        speaker: 'NARASIMHA',
        roleTitle: 'NARASIMHA • MYSURU BROTHERHOOD [PRESS 3]',
        portraitKey: 'narasimha',
        tanglish: 'Muthuvel Anna! Kantha Kalpak namma kudumbatha thottaanga... Naan main gate-la nikkuraen [3] — ulla vaa!',
        english: 'Brother Muthuvel! The Kalpaks crossed the line... Hit [3] anytime to unleash me into this courtyard!'
      },
      twist: {
        speaker: 'KANTHA KALPAK',
        roleTitle: 'KANTHA KALPAK • OBSERVING FROM BALCONY',
        portraitKey: 'kantha',
        tanglish: 'Nalla vilaiyaadureenga Jailer... Bodhi, private jet-ah Dabolim airstrip-la ready pannu!',
        english: 'Impressive performance, Jailer... Bodhi, prepare the Dabolim escape jet immediately!'
      },
      hukum: {
        speaker: 'NARASIMHA',
        roleTitle: 'NARASIMHA • DUAL PISTOL STORM',
        portraitKey: 'narasimha',
        tanglish: 'Puli padhungurathu paayurathukku thaan! Kalpak villa innaiku saambal!',
        english: 'The Tiger crouches only to pounce! Today the Kalpak Villa turns to ash!'
      },
      victory: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • LEDGERS SEIZED',
        portraitKey: 'tiger',
        tanglish: 'Idol vaults open aayiduchu! Bodhi-yum Chakri Kalpak-um Dabolim runway-la flight pidikka oduraanga — vaanga!',
        english: 'The Idol Vaults are smashed! Bodhi and patriarch Chakri Kalpak are sprinting for their jet at Dabolim Runway!'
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
    storyline:
      "Sunset climax on the Dabolim private tarmac. Patriarch Chakri Kalpak stands at the boarding stairs of his escape jet while unhinged son Bodhi Kalpak (S.J. Suryah) commands runway snipers. Call Mathew (Mohanlal) in his vintage black sedan [3], ground the jet, and settle the score!",
    objectiveSummary:
      'Sabotage both Escape Jet Wheel Clamps [E], press [3] for Mathew’s Vintage Sedan Intercept, defeat Final Boss Bodhi Kalpak, and checkmate Chakri Kalpak.',
    tacticalTip:
      'Press [3] to watch Mathew’s black sedan drift onto the runway! Then hit the 2 glowing Jet Wheel Clamps [E] to ground Chakri’s escape flight before squaring off against Bodhi.',
    cinemaBanner: {
      supertitle: 'ACT 05 // MOHANLAL CAMEO + GRAND FINALE [3]',
      headline: 'CHECKMATE AT DABOLIM AIRSTRIP',
      quote: '"Nammude vintage Mercedes ivide ethi, Tiger!"'
    },
    allyName: 'Mathew [3]',
    allyDescription: 'Mathew drifts onto the tarmac in his black sedan with sniper cover & cigar-drop mayhem.',
    bossName: 'BODHI KALPAK (S.J. Suryah)',
    bossPortraitKey: 'bodhi',
    sabotageLabel: 'Jet Wheel Clamp',
    parTimeMs: 120000,
    enemyCount: 7,
    stealthViji: false,
    beats: {
      intro: {
        speaker: 'MATHEW',
        roleTitle: 'MATHEW • KOCHI DON [PRESS 3]',
        portraitKey: 'mathew',
        tanglish: 'Tiger! Nammude vintage car tarmac-la ready [3]. Aa private jet-nte wheel clamps udachu [E] — Bodhi parakkakoodathu!',
        english: 'Tiger! My vintage sedan is primed on the runway [3]. Smash those two jet wheel clamps [E] so Bodhi never leaves the ground!'
      },
      twist: {
        speaker: 'BODHI KALPAK',
        roleTitle: 'BODHI KALPAK • SYNDICATE HEIR',
        portraitKey: 'bodhi',
        tanglish: 'EN FLIGHT-AH LOCK PANNITIYAA THAATHA?! Nee Tiger-na... Innaiku un kathaiku climax naan eludharaen!',
        english: 'YOU GROUNDED MY ESCAPE JET?! You think you’re the Tiger?! Then I’ll write your climax right on this tarmac!'
      },
      hukum: {
        speaker: 'TIGER',
        roleTitle: 'SUPERSTAR RAJINIKANTH • TIGER KA HUKUM',
        portraitKey: 'tiger',
        tanglish: 'Tihar-la irundhu Dabolim varaikkum... ore oru Tiger dhaan. HUKUM!',
        english: 'From Tihar Prison to Dabolim Runway... there is only one Tiger. HUKUM!'
      },
      victory: {
        speaker: 'TIGER',
        roleTitle: 'MUTHUVEL PANDIAN • CHAKRI CHECKMATED',
        portraitKey: 'tiger',
        tanglish: 'Bodhi mudinjathu... Chakri Kalpak checkmate! Aana balcony-la irundha Kantha enga ponaa?',
        english: 'Bodhi is down... Chakri Kalpak is checkmated! Wait — where did Kantha vanish to?'
      },
      epilogue: {
        speaker: 'KANTHA KALPAK',
        roleTitle: 'KANTHA KALPAK • INCOMING CALL (JAILER 3 TEASER)',
        portraitKey: 'kantha',
        tanglish: '"Good Morning, Jailer Muthuvel Pandian... Appa-vum thambi-yum mudinju poitaanga-nu nenachingala? Aattam ippo thaan aarambam."',
        english: '"Good Morning, Jailer Muthuvel Pandian... Thought the Kalpak Empire fell with my father and brother? The real chess match begins now."'
      }
    }
  }
];
