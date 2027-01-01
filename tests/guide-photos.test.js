// Jan, 31 Dec 2026: one real photo per guide family (EN/DE/FR), credited like the Limmat photo in the
// dating guide: figure.gh2-figure with a fixed-size lazy image and a figcaption.gh2-credit that links the
// Wikimedia Commons file page and the licence deed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
// getting married: 16:9 crop without the roof top, facade, entrance door and steps in frame (Jan, 31 Dec 2026)
const FAMILIES = {
  "married": {
    "asset": "getting-married-zivilstandsamt-basel.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Rittergasse_11_in_Basel_-_Zivilstandsamt_(2023).jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "getting-married-switzerland",
      "de/heiraten-schweiz",
      "fr/se-marier-suisse"
    ]
  },
  "first90": {
    "asset": "first-90-days-bahnhof-st-saphorin.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Bahnhof_St-Saphorin_mit_Re_460_086_(2018).jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "first-90-days-switzerland",
      "de/erste-90-tage-schweiz",
      "fr/premiers-90-jours-suisse"
    ]
  },
  "transport": {
    "asset": "public-transport-lavaux-zug.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:SBB_Re_460_028_Vevey_-_Chexbres.jpg",
    "author": "Kabelleger / David Gubler",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "public-transport",
      "de/public-transport",
      "fr/public-transport"
    ]
  },
  "groceries": {
    "asset": "groceries-markt-ascona.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Ascona_street_market.jpg",
    "author": "Ashleigh Nushawg",
    "licence": [
      "CC BY 2.0",
      "https://creativecommons.org/licenses/by/2.0/"
    ],
    "pages": [
      "groceries",
      "de/groceries",
      "fr/groceries"
    ]
  },
  // batch 1 of the fifty more photos (1 Jan 2027): one per family, licences checked by the operator on each file page
  "living": {
    "asset": "guide-opernhaus-zuerich.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Opernhaus_Z%C3%BCrich_2013.jpg",
    "author": "Thomas Wolf, www.foto-tw.de",
    "licence": [
      "CC BY-SA 3.0 DE",
      "https://creativecommons.org/licenses/by-sa/3.0/de/deed.en"
    ],
    "pages": [
      "living-in-switzerland",
      "de/leben-in-der-schweiz",
      "fr/vivre-en-suisse"
    ]
  },
  "broker": {
    "asset": "guide-bahnhofstrasse.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Bahnhofstrasse,_Zurich_(Ank_Kumar,_Infosys)_11.jpg",
    "author": "Ank Kumar",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "best-broker-expats-switzerland",
      "de/bester-broker-expats-schweiz",
      "fr/meilleur-courtier-expatries-suisse"
    ]
  },
  "mortgage": {
    "asset": "guide-appenzeller-haus.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Nageldach53.jpg",
    "author": "Zivilschutz Appenzell Ausserrhoden KGS",
    "wrap": true,
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "mortgage-switzerland",
      "de/hypothek-schweiz",
      "fr/hypotheque-suisse"
    ]
  },
  "legal": {
    "asset": "guide-bundesgericht.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:2012-10-20_Federal_Supreme_Court_of_Switzerland_in_Lausanne_2590.JPG",
    "author": "Norbert Aepli, Switzerland (User:Noebu)",
    "licence": [
      "CC BY 3.0",
      "https://creativecommons.org/licenses/by/3.0/"
    ],
    "pages": [
      "legal-help-switzerland",
      "de/rechtliche-hilfe-schweiz",
      "fr/aide-juridique-suisse"
    ]
  },
  "moving": {
    "asset": "guide-flughafen-zuerich.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Flughafen_Z%C3%BCrich_December_2018_03.jpg",
    "author": "Renek78",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "moving-to-switzerland",
      "de/umzug-schweiz",
      "fr/sinstaller-en-suisse"
    ]
  },
  "driving": {
    "asset": "guide-autobahn.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Autobahn_A1_A3_Baden_West.jpg",
    "author": "Arkelin",
    "licence": [
      "CC BY 4.0",
      "https://creativecommons.org/licenses/by/4.0/"
    ],
    "pages": [
      "driving-switzerland",
      "de/autofahren-schweiz",
      "fr/conduire-suisse"
    ]
  },
  "esim": {
    "asset": "guide-sim-karten.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Formats_de_cartes_SIM.jpg",
    "author": "Bidouille82",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "esim-switzerland",
      "de/esim-schweiz",
      "fr/esim-suisse"
    ]
  },
  "mobilePlan": {
    "asset": "guide-handy.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Girl_listening_to_music_with_a_smartphone.jpg",
    "author": "Jerónimo Roure",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "mobile-plan-switzerland",
      "de/mobilplan-schweiz",
      "fr/forfait-mobile-suisse"
    ]
  },
  "newcomer": {
    "asset": "guide-bern-altstadt.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Blick_vom_Rosengarten_auf_Nydeggkirche_%26_Altstadt_Bern_(2022).jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "newcomer-or-resident-guide",
      "de/neuankoemmling-oder-einwohner",
      "fr/nouveau-venu-ou-resident"
    ]
  },
  // batch 2 (1 Jan 2027)
  "holidays": {
    "asset": "guide-feuerwerk-zuerich.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Feuerwerk_in_Z%C3%BCrich,_Schweiz_(27471005063).jpg",
    "author": "Thomas Woodtli from Zürich, Switzerland",
    "wrap": true,
    "licence": [
      "CC BY-SA 2.0",
      "https://creativecommons.org/licenses/by-sa/2.0/"
    ],
    "pages": [
      "public-holidays-switzerland-2027",
      "de/feiertage-schulferien-2027",
      "fr/jours-feries-suisse-2027"
    ]
  },
  "pets": {
    "asset": "guide-hund-kloental.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Kl%C3%B6ntal_Hund_(13570585465).jpg",
    "author": "Wendelin Jacober from Luzern, Schweiz",
    "wrap": true,
    "licence": [
      "CC BY 2.0",
      "https://creativecommons.org/licenses/by/2.0/"
    ],
    "pages": [
      "pets-switzerland",
      "de/haustiere-schweiz",
      "fr/animaux-suisse"
    ]
  },
  "friends": {
    "asset": "guide-terrasse-eigernordwand.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Eigernordwand_Restaurant_Terrace.jpg",
    "author": "Jpatokal",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "making-friends-switzerland",
      "de/freunde-finden-schweiz",
      "fr/se-faire-des-amis-suisse"
    ]
  },
  "creditCards": {
    "asset": "guide-kreditkarte.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Bank_card_on_laptop_closeup.jpg",
    "author": "Shixart1985",
    "licence": [
      "CC BY 2.0",
      "https://creativecommons.org/licenses/by/2.0/"
    ],
    "pages": [
      "credit-cards-switzerland",
      "de/kreditkarten-schweiz",
      "fr/cartes-credit-suisse"
    ]
  },
  // batch 3 (1 Jan 2027)
  "healthHub": {
    "asset": "guide-unispital-zuerich.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Zuerich_ETH_Unispital.jpg",
    "author": "Ikiwaner",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "health-insurance",
      "de/health-insurance",
      "fr/health-insurance"
    ]
  },
  "healthExpats": {
    "asset": "guide-kantonsspital-zuerich.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Zuerich_Kantonsspital_alt.jpg",
    "author": "Ikiwaner",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "health-insurance-expats-switzerland",
      "de/krankenkasse-expats-schweiz",
      "fr/assurance-maladie-expats-suisse"
    ]
  },
  "healthSubsidy": {
    "asset": "guide-gemeindehaus-herisau.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Gemeindehaus_Herisau.jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance-subsidy-switzerland",
      "de/praemienverbilligung-schweiz",
      "fr/reduction-prime-maladie-suisse"
    ]
  },
  "housing": {
    "asset": "guide-zuerich-wohnhaus.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Zurich_Houses_and_Architecture_-_panoramio.jpg",
    "author": "Patrick Nouhailler",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "find-housing-register-switzerland",
      "de/wohnung-finden-anmelden-schweiz",
      "fr/trouver-logement-sinscrire-suisse"
    ]
  },
  // batch 4 (1 Jan 2027)
  "savingsCheck": {
    "asset": "guide-sparschwein.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_Domplatz,_Sparschwein_--_2022_--_0863.jpg",
    "author": "Dietmar Rabich",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "annual-savings-check-switzerland",
      "de/jaehrlicher-sparcheck-schweiz",
      "fr/bilan-epargne-annuel-suisse"
    ]
  },
  "financeHub": {
    "asset": "guide-nationalbank-bern.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:SNB_(Swiss_National_Bank)_headquarters_at_Bundesplatz,_Bern,_Switzerland_(Ank_Kumar,_Infosys_Limited)_01.jpg",
    "author": "Ank Kumar",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "finance",
      "de/finance",
      "fr/finance"
    ]
  },
  "legalProtection": {
    "asset": "guide-bezirksgericht-zuerich.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Aussersihl_-_Bezirksgeb%C3%A4ude_Z%C3%BCrich_-_Badenerstrasse_2012-11-23_14-42-11_(P7700)_ShiftN.jpg",
    "author": "Roland zh",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "legal-protection-insurance-switzerland",
      "de/rechtsschutz-schweiz",
      "fr/assurance-protection-juridique-suisse"
    ]
  },
  "mobileComparison": {
    "asset": "guide-mobilfunkantenne.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Antenne_5G_-_Chelin.jpg",
    "author": "Chelin",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "mobile-plan-comparison-switzerland",
      "de/mobilfunkanbieter-vergleich-schweiz",
      "fr/comparatif-operateurs-mobiles-suisse"
    ]
  },
  // batch 5 (1 Jan 2027): cantonal premium pages; the Zurich photo is not in this batch (download throttled)
  "premiumsBern": {
    "asset": "guide-bern-altstadt-aare.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Altstadt_Bern_(S%C3%BCdostseite).jpg",
    "author": "August Geyler",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance-premiums-2027/bern",
      "de/krankenkassen-praemien-2027/bern",
      "fr/primes-maladie-2027/berne"
    ]
  },
  "premiumsGeneva": {
    "asset": "guide-genf-jet-deau.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Arc-en-ciel_sur_le_jet_d%27eau_de_Gen%C3%A8ve_-_GT_2025.jpg",
    "author": "Terragio67",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance-premiums-2027/geneva",
      "de/krankenkassen-praemien-2027/genf",
      "fr/primes-maladie-2027/geneve"
    ]
  },
  "premiumsVaud": {
    "asset": "guide-lausanne-grand-conseil.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Grand_Council_of_the_Canton_of_Vaud_in_Lausanne_02.jpg",
    "author": "Krzysztof Golik",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance-premiums-2027/vaud",
      "de/krankenkassen-praemien-2027/waadt",
      "fr/primes-maladie-2027/vaud"
    ]
  },
  "premiumsBasel": {
    "asset": "guide-basel-mittlere-bruecke.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Mittlere_Br%C3%BCcke_-_Basel.jpg",
    "author": "WikiEuropian",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance-premiums-2027/basel-city",
      "de/krankenkassen-praemien-2027/basel-stadt",
      "fr/primes-maladie-2027/bale-ville"
    ]
  },
  "brokers": {
    "asset": "guide-boerse-zuerich.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Zuerich_Boerse.jpg",
    "author": "Ikiwaner",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "interactive-brokers-switzerland",
      "de/interactive-brokers-schweiz",
      "fr/interactive-brokers-suisse"
    ]
  },
  "zurichPremiums": {
    "asset": "guide-zuerich-limmatquai.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:View_of_Limmatquai_and_Grossm%C3%BCnster,_Z%C3%BCrich_20120626_1.jpg",
    "author": "DXR",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance-premiums-2027/zurich",
      "de/krankenkassen-praemien-2027/zuerich",
      "fr/primes-maladie-2027/zurich"
    ]
  },
  "arrivalCard": {
    "asset": "guide-arrival-zuerich-hb.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Endstation_Z%C3%BCrich_HB_-_DB-ICE_und_SBB-ICN.jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "permits/arrival-card",
      "de/permits/arrival-card",
      "fr/permits/arrival-card"
    ]
  },
  "lawyer": {
    "asset": "guide-verwaltungsgericht-zuerich.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Verwaltungsgericht_Z%C3%BCrich.jpg",
    "author": "Verwaltungsgericht des Kantons Zürich",
    "wrap": true,
    "licence": [
      "CC0",
      "https://creativecommons.org/publicdomain/zero/1.0/"
    ],
    "pages": [
      "legal-questions-switzerland-lawyer",
      "de/rechtsfragen-schweiz-anwalt",
      "fr/questions-juridiques-suisse-avocat"
    ]
  },
  "permitsHub": {
    "asset": "guide-stadthaus-adliswil.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Adliswil_neues_Stadthaus_20211015.jpg",
    "author": "Daniel Kraft",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "permits",
      "de/permits",
      "fr/permits"
    ]
  },
  "buyProperty": {
    "asset": "guide-musegghof-luzern.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Musegghof_in_Luzern_(2019).jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "buy-property-switzerland-foreigner",
      "de/immobilie-kaufen-schweiz-auslaender",
      "fr/acheter-immobilier-suisse-etranger"
    ]
  },
  "dental": {
    "asset": "guide-dental-treatment-room.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Behandlungsraum_der_Zahnmedizinischen_Klinik_in_Mannheim_(ZKW).jpg",
    "author": "Dr. Dr. Valentin",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "dental-insurance-switzerland",
      "de/zahnzusatzversicherung-schweiz",
      "fr/assurance-dentaire-suisse"
    ]
  },
  "bPermit": {
    "asset": "guide-identitaetskarte-schweiz.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:NIDK-front.jpg",
    "author": "Fedpol (Federal Office of Police)",
    "licence": [
      "CC BY 3.0 ch",
      "https://creativecommons.org/licenses/by/3.0/ch/deed.en"
    ],
    "pages": [
      "permits/b-permit",
      "de/permits/b-permit",
      "fr/permits/b-permit"
    ]
  },
  "internetSwitch": {
    "asset": "guide-glasfaser.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:12_Optical_fibers_(2).jpg",
    "author": "Cjp24",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "switch-mobile-internet-switzerland",
      "de/anbieter-wechseln-schweiz",
      "fr/changer-operateur-suisse"
    ]
  },
  "premiumsHub": {
    "asset": "guide-spital-buelach.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Spital_B%C3%BClach.jpg",
    "author": "Spital Bülach",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance-premiums-2027",
      "de/krankenkassen-praemien-2027",
      "fr/primes-maladie-2027"
    ]
  },
  "sickNote": {
    "asset": "guide-stetoskop.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:2023_Stetoskop.jpg",
    "author": "Jacek Halicki",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "permits/sick-note",
      "de/permits/sick-note",
      "fr/permits/sick-note"
    ]
  },
  "insuranceSwitch": {
    "asset": "guide-briefkasten.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Briefkasten._Werdenberg,_Schweiz._2021-01-24_13-46-57.jpg",
    "author": "Shesmax",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance-switch",
      "de/health-insurance-switch",
      "fr/health-insurance-switch"
    ]
  }
};

// Batch 11 (Jan, 1 Jan 2027): second photos on the strongest guides, inside the article body at the end of a
// named section, right before the next one; the first figure under the author box stays as it is. The first-90-days
// photo is not placed: the brief asks for it before a list of offices that the page does not have.
const SECOND = {
  "housingSecond": {
    "asset": "guide-rapperswil-wohnhaus.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:CH_Rapperswil-Jona,_Rathausstrasse_004.jpg",
    "author": "-wuppertaler",
    "licence": [
      "CC BY 4.0",
      "https://creativecommons.org/licenses/by/4.0/"
    ],
    "pages": [
      "find-housing-register-switzerland",
      "de/wohnung-finden-anmelden-schweiz",
      "fr/trouver-logement-sinscrire-suisse"
    ],
    "next": [
      "step-3-lease-and-deposit",
      "schritt-3-mietvertrag-und-kaution",
      "etape-3-bail-et-garantie"
    ]
  },
  "propertySecond": {
    "asset": "guide-solothurn-wohnueberbauung.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Solothurn_2017_03_12_Riedmatt_Sonnenpark_1.jpg",
    "author": "Gestumblindi",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "buy-property-switzerland-foreigner",
      "de/immobilie-kaufen-schweiz-auslaender",
      "fr/acheter-immobilier-suisse-etranger"
    ],
    "next": [
      "financing-the-20-percent-rule",
      "finanzierung-die-20-prozent-regel",
      "financement-la-regle-des-20-pour-cent"
    ]
  },
  "mortgageSecond": {
    "asset": "guide-unterstammheim-haus.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Kellhofstasse_11,_Unterstammheim_ZH.jpg",
    "author": "JoachimKohler-HB",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "mortgage-switzerland",
      "de/hypothek-schweiz",
      "fr/hypotheque-suisse"
    ],
    "next": [
      "affordability",
      "tragbarkeit",
      "capacite"
    ]
  },
  // batch 12 (Jan, 1 Jan 2027): in section 2 (days 1-7), directly before the list of documents for the registration
  "first90Second": {
    "asset": "guide-gemeindeverwaltung-duebendorf.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:D%C3%BCbendorf_-_Gemeindeverwaltung_(alt)_IMG_1045_ShiftN.jpg",
    "author": "Roland zh",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "first-90-days-switzerland",
      "de/erste-90-tage-schweiz",
      "fr/premiers-90-jours-suisse"
    ],
    "beforeH3": [
      "Documents for Anmeldung",
      "Dokumente für die Anmeldung",
      "Documents pour l'inscription communale"
    ]
  },
  // batch 13 (Jan, 1 Jan 2027): the hub has no section on supplementary insurance, so the photo closes the part on
  // what basic insurance covers (after its dental note), directly before the FAQ; the Zurich tram photo was held back
  "healthInsuranceSecond": {
    "asset": "guide-triemli-spital.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Interior_of_Triemli_Hospital,_Z%C3%BCrich,_Switzerland_(Ank_Kumar,_Infosys_Limited)_01.jpg",
    "author": "Ank Kumar",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "health-insurance",
      "de/health-insurance",
      "fr/health-insurance"
    ],
    "beforeFaq": [
      "Frequently asked questions",
      "Häufig gestellte Fragen",
      "Questions fréquentes"
    ]
  },
  // batch 14: end of the section with the 2027 average premiums, before the switching deadlines
  "premiumsSecond": {
    "asset": "guide-bag-bern.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Bundesamt_f%C3%BCr_Gesundheit_(Schweiz)_Eingang.jpg",
    "author": "Hadi",
    "licence": [
      "CC0",
      "http://creativecommons.org/publicdomain/zero/1.0/deed.en"
    ],
    "pages": [
      "health-insurance-premiums-2027",
      "de/krankenkassen-praemien-2027",
      "fr/primes-maladie-2027"
    ],
    "next": [
      "fristen",
      "fristen",
      "fristen"
    ]
  },
  // batch 14: end of "Registration in Geneva", before "Read more"
  "genevaSecond": {
    "asset": "guide-genf-altstadt-gasse.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Cafes_Consulat_Geneve_4168.JPG",
    "author": "Hynek Moravec",
    "licence": [
      "CC BY 3.0",
      "https://creativecommons.org/licenses/by/3.0/"
    ],
    "pages": [
      "living-in-geneva",
      "de/leben-in-genf",
      "fr/vivre-a-geneve"
    ],
    "next": [
      "read-more",
      "weiterlesen",
      "a-lire-aussi"
    ]
  },
  // batch 15: end of "The situation", before "Registration in Lausanne"
  "lausanneSecond": {
    "asset": "guide-lausanne-ufer.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:2020062702_Lausanne.jpg",
    "author": "Joachim Lutz",
    "licence": [
      "CC BY-SA 4.0",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    ],
    "pages": [
      "living-in-lausanne",
      "de/leben-in-lausanne",
      "fr/vivre-a-lausanne"
    ],
    "next": [
      "registration-in-lausanne",
      "anmeldung-in-lausanne",
      "inscription-a-lausanne"
    ]
  },
  // batch 16: end of "The situation", before "Registration in Basel"; the Marktplatz photo (option A) downloaded,
  // so the Wettstein bridge alternative was not used. No minster: it is already in the photo under the author box
  "baselSecond": {
    "asset": "guide-basel-marktplatz.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:Basel_Marktplatz_Rotes_Rathaus_by_Niederkasseler_-_panoramio.jpg",
    "author": "Niederkasseler",
    "licence": [
      "CC BY-SA 3.0",
      "https://creativecommons.org/licenses/by-sa/3.0/"
    ],
    "pages": [
      "living-in-basel",
      "de/leben-in-basel",
      "fr/vivre-a-bale"
    ],
    "next": [
      "registration-in-basel",
      "anmeldung-in-basel",
      "inscription-a-b-le"
    ]
  }
};
// batch 14: the Basel photo (Münsterplatz) was held back: the minster is already in the photo under the author box
const SECOND_ASSETS = Object.values(SECOND).map((f) => `/assets/${f.asset}`);

for (const [family, f] of Object.entries(FAMILIES)) {
  test(`guide photo, ${family}: one credited figure on each language version`, () => {
    for (const p of f.pages) {
      const h = read(`${p}/index.html`);
      // a batch 11 second photo on the same page is checked on its own below
      const figs = (h.match(/<figure class="gh2-figure">[\s\S]*?<\/figure>/g) || []).filter((g) => !SECOND_ASSETS.some((a) => g.includes(` src="${a}"`)));
      assert.equal(figs.length, 1, `${p}: exactly one figure.gh2-figure`);
      const fig = figs[0];
      const img = fig.match(/<img [^>]*>/)[0];
      const src = img.match(/ src="([^"]+)"/)[1];
      assert.equal(src, `/assets/${f.asset}`, p);
      const file = path.join(ROOT, src);
      assert.ok(existsSync(file), `${p}: ${src} exists`);
      assert.ok(statSync(file).size < 200 * 1000, `${p}: ${src} under 200 KB`);
      assert.match(img, / width="1280"/, p);
      assert.match(img, / height="720"/, p);
      assert.match(img, / loading="lazy"/, p);
      assert.match(img, / decoding="async"/, p);
      assert.match(img, / alt="[^"]{10,}"/, `${p}: non-empty alt`);
      const cap = fig.match(/<figcaption class="gh2-credit">([\s\S]*?)<\/figcaption>/);
      assert.ok(cap, `${p}: figcaption.gh2-credit`);
      // a long author name may wrap (otherwise the nowrap credit link overflows a 320 px screen)
      const wrap = f.wrap ? ' style="white-space:normal"' : '';
      assert.ok(cap[1].includes(`<a href="${f.page}" target="_blank" rel="noopener"${wrap}>${f.author} / Wikimedia Commons</a>`), `${p}: Commons file page`);
      assert.ok(cap[1].includes(`<a href="${f.licence[1]}" target="_blank" rel="noopener">${f.licence[0]}</a>`), `${p}: licence deed`);
    }
  });
}

test('guide photos: 16:9 JPEG assets at 1280x720', () => {
  for (const f of Object.values(FAMILIES)) {
    const b = readFileSync(path.join(ROOT, 'assets', f.asset));
    assert.equal(b[0], 0xff); assert.equal(b[1], 0xd8);
    let i = 2, size = null;
    while (i < b.length) {
      const marker = b[i + 1], len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xc2) { size = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; break; }
      i += 2 + len;
    }
    assert.deepEqual(size, [1280, 720], f.asset);
  }
});

// Batch 1 (1 Jan 2027): the figure sits under the author box and before the first notice box; the broker guides
// have no notice box, so there it is the first thing after the author box.
const BATCH1 = ['living', 'broker', 'mortgage', 'legal', 'moving', 'driving', 'esim', 'mobilePlan', 'newcomer'];
const BATCH2 = ['holidays', 'pets', 'friends', 'creditCards'];
const BATCH3 = ['healthHub', 'healthExpats', 'healthSubsidy', 'housing'];
const BATCH4 = ['savingsCheck', 'financeHub', 'legalProtection', 'mobileComparison'];
const BATCH5 = ['premiumsBern', 'premiumsGeneva', 'premiumsVaud', 'premiumsBasel'];
// Batch 6: Zurich premiums, arrival registration and Interactive Brokers (dental and legal questions did not download).
// The Zurich premium page is placed like batch 5; the broker guides, like batch 1, have no notice box and the figure
// sits in a column of the author box's width, the first thing after the author box.
const BATCH6 = ['zurichPremiums', 'arrivalCard', 'brokers'];
// Batch 7: legal questions, permits hub and buying property (the dental photo did not download); the figure
// follows the author box in its column, right before the first notice box.
const BATCH7 = ['lawyer', 'permitsHub', 'buyProperty'];
// Batch 8: dental insurance and the B permit, the figure right after the author box, before the first notice box.
const BATCH8 = ['dental', 'bPermit'];
// Batch 9: the provider-switch guide (figure before the quick answer) and the 2027 premium hub (placed like batch 5).
const BATCH9 = ['internetSwitch', 'premiumsHub'];
// Batch 10: the sick-note guide (figure before the quick answer) and the health insurance switch guide, where the
// author box follows the hero without a column: the figure gets a column of the author box's width, before the calculator.
const BATCH10 = ['sickNote', 'insuranceSwitch'];
test('guide photos, batches 1 to 10: figure placed under the author box, before the first notice box', () => {
  for (const family of [...BATCH1, ...BATCH2, ...BATCH3, ...BATCH4, ...BATCH5, ...BATCH6, ...BATCH7, ...BATCH8, ...BATCH9, ...BATCH10]) {
    for (const p of FAMILIES[family].pages) {
      const h = read(`${p}/index.html`);
      if (family === 'healthExpats') {
        // these guides have no author box: the figure opens the content column, directly before the first notice box
        assert.ok(!h.includes('class="author-box'), `${p}: still no author box`);
        assert.match(h, /<div style="max-width:860px;margin:0 auto;padding:0 5vw;">\n<div style="margin-top:28px;"><figure class="gh2-figure">[\s\S]*?<\/figure><\/div>\n<div class="editorial-disclaimer"/, `${p}: figure opens the column, before the disclaimer`);
        continue;
      }
      if (family === 'legalProtection' && !h.includes('class="author-box')) {
        // the English guide has the older layout without an author box: the figure follows the hero, before the quick answer
        assert.match(h, /<\/figure><\/div>\n<div class="topic-body"><div class="alert green">/, `${p}: figure right before the quick answer`);
        assert.ok(h.indexOf('<figure class="gh2-figure">') > h.indexOf('<div class="topic-hero">'), `${p}: figure after the hero`);
        continue;
      }
      if (BATCH5.includes(family) || family === 'zurichPremiums' || family === 'premiumsHub') {
        // the premium pages have no notice box: the figure follows the author box, before the table of contents
        assert.match(h, /<\/div>\n<\/div>\n(?:<div style="margin-top:24px;">)?<figure class="gh2-figure">[\s\S]*?<\/figure>(?:<\/div>)?\n\n<div class="toc-box">/, `${p}: figure between author box and contents`);
        continue;
      }
      if (family === 'mobileComparison') {
        // no notice box under the author box, and referral-policy-design keeps the author box alone in its column:
        // the figure gets its own column right after it
        assert.match(h, /<\/div>\n  <\/div>\n<\/div>\n<\/div>\n<div style="max-width:860px;margin:24px auto 0;padding:0 5vw;"><figure class="gh2-figure">[\s\S]*?<\/figure><\/div>\n/, `${p}: figure in its own column right after the author box column`);
        continue;
      }
      const box = h.indexOf('class="author-box');
      const fig = h.indexOf('<figure class="gh2-figure">');
      assert.ok(box > 0 && fig > box, `${p}: figure after the author box`);
      if (family === 'holidays') {
        // everyday-c-design.test.js keeps the Easter and Ascension box directly under the author box (Jan, 1 Jan 2027),
        // so the fireworks photo follows that box instead
        const easter = h.indexOf('<section class="alert blue" id="easter-ascension-2027"');
        assert.ok(easter > box && /^<\/section>\n<figure class="gh2-figure">/.test(h.slice(h.indexOf('</section>', easter))), `${p}: figure right after the Easter box`);
        continue;
      }
      const alert = h.search(/<div class="(?:alert [a-z]+|editorial-disclaimer)"/); // the subsidy guides open with the disclaimer
      if (alert > 0 && alert > box) assert.ok(fig < alert && alert - h.indexOf('</figure>', fig) < 60, `${p}: figure right before the first notice box`);
      const between = h.slice(box, fig).replace(/<[^>]+>|\s/g, '');
      assert.ok(!/<h2|guide-section/.test(h.slice(box, fig)), `${p}: no section between author box and figure`);
      assert.ok(between.length < 400, `${p}: only the author box before the figure`);
    }
  }
});

test('guide photos, batches 11 to 16: one credited second photo inside the article body, before the named section', () => {
  for (const [family, f] of Object.entries(SECOND)) {
    f.pages.forEach((p, i) => {
      const h = read(`${p}/index.html`);
      const figs = h.match(/<figure class="gh2-figure">[\s\S]*?<\/figure>/g) || [];
      assert.equal(figs.length, 2, `${p}: the first photo and the second one`);
      assert.ok(!figs[0].includes(f.asset), `${p}: the first figure is still the author box photo`);
      const fig = figs[1];
      assert.equal(figs.filter((g) => g.includes(`/assets/${f.asset}"`)).length, 1, `${p}: one ${family} figure`);
      const img = fig.match(/<img [^>]*>/)[0];
      assert.equal(img.match(/ src="([^"]+)"/)[1], `/assets/${f.asset}`, p);
      for (const a of [/ width="1280"/, / height="720"/, / loading="lazy"/, / decoding="async"/, / alt="[^"]{10,}"/]) assert.match(img, a, p);
      const cap = fig.match(/<figcaption class="gh2-credit">([\s\S]*?)<\/figcaption>/);
      assert.ok(cap, `${p}: figcaption.gh2-credit`);
      assert.ok(cap[1].includes(`<a href="${f.page}" target="_blank" rel="noopener">${f.author} / Wikimedia Commons</a>`), `${p}: Commons file page`);
      assert.ok(cap[1].includes(`<a href="${f.licence[1]}" target="_blank" rel="noopener">${f.licence[0]}</a>`), `${p}: licence deed`);
      if (f.next) {
        // last element of the section before the named one, so inside the article body
        // a paragraph without bottom margin above it puts the figure in a div with margin-top 24px
        const end = `\n</div>\n\n<div class="guide-section" id="${f.next[i]}">`;
        assert.ok(h.includes(`${fig}${end}`) || h.includes(`\n<div style="margin-top:24px;">${fig}</div>${end}`), `${p}: figure right before #${f.next[i]}`);
      } else if (f.beforeFaq) {
        assert.ok(h.includes(`</p>${fig}<div class="topic-section"><div class="topic-section-title">${f.beforeFaq[i]}`), `${p}: figure right before the FAQ`);
        const cover = h.indexOf(['What basic insurance covers', 'Was die Grundversicherung deckt', "Ce que couvre l'assurance de base"][i]);
        assert.ok(cover > 0 && cover < h.indexOf(fig), `${p}: after the basic insurance coverage section`);
      } else {
        // directly before the heading of the documents list, inside the days 1-7 section
        assert.ok(h.includes(`  ${fig}\n  <h3>${f.beforeH3[i]}</h3>\n  <ul>`), `${p}: figure right before the documents list`);
      }
      // guides use div.guide-section, the health insurance hub div.topic-section
      const section = Math.max(h.lastIndexOf('<div class="guide-section"', h.indexOf(fig)), h.lastIndexOf('<div class="topic-section"', h.indexOf(fig)));
      assert.ok(section > h.indexOf('class="author-box'), `${p}: inside the article body below the author box`);
      const file = path.join(ROOT, 'assets', f.asset);
      assert.ok(statSync(file).size < 200 * 1000, `${f.asset} under 200 KB`);
      const b = readFileSync(file); let j = 2, size = null;
      while (j < b.length) { const m = b[j + 1], len = b.readUInt16BE(j + 2); if (m >= 0xc0 && m <= 0xc2) { size = [b.readUInt16BE(j + 7), b.readUInt16BE(j + 5)]; break; } j += 2 + len; }
      assert.deepEqual(size, [1280, 720], f.asset);
    });
  }
});

// Jan, 1 Jan 2027: the German captions address the reader with "du", like the articles. No polite-form pronoun may
// come back in the caption sentence of a guide figure (the credit links after it are not checked). No exceptions.
test('guide photos: German captions use du, never Sie or Ihr', () => {
  const polite = /(?<![\p{L}])(Sie|Ihr|Ihre|Ihren|Ihrem|Ihrer|Ihres|Ihnen)(?![\p{L}])/u;
  const pages = new Set();
  for (const f of [...Object.values(FAMILIES), ...Object.values(SECOND)]) for (const p of f.pages) if (p.startsWith('de/')) pages.add(p);
  for (const p of readdirSync(path.join(ROOT, 'de'), { recursive: true })) if (p.endsWith('index.html')) pages.add(`de/${path.dirname(p)}`.replace(/\/\.$/, ''));
  let checked = 0;
  for (const p of pages) {
    const h = read(`${p}/index.html`);
    for (const m of h.matchAll(/<figcaption class="gh2-credit">([\s\S]*?)<\/figcaption>/g)) {
      const sentence = m[1].split(' · <a')[0];
      assert.ok(!polite.test(sentence), `${p}: caption uses du, not the polite form: "${sentence}"`);
      checked++;
    }
  }
  assert.ok(checked >= 40, `German captions checked: ${checked}`);
});
