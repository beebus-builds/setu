import type { Locale } from "@/lib/i18n";

/**
 * The paper's desks, in the order they run across the section bar.
 *
 * Sections are a fixed editorial structure, not user data: the navigation and
 * every section page read from this list, while the articles themselves stay
 * in the database attached to the matching topic slug. Keeping the names here
 * means the section bar is identical in all three editions even before the
 * newsroom has published a first story into a desk.
 */
export type Section = {
  /** URL segment: /[locale]/section/[slug] */
  slug: string;
  /** Topic slug in the database that stories are filed under. */
  topic: string;
  order: number;
  name: Record<Locale, string>;
  blurb: Record<Locale, string>;
};

export const sections: Section[] = [
  {
    slug: "world",
    topic: "world",
    order: 10,
    name: { en: "World", ne: "विश्व", de: "Welt" },
    blurb: {
      en: "Politics, conflict, diplomacy and the forces moving between continents.",
      ne: "राजनीति, द्वन्द्व, कूटनीति र महादेशहरूबीच चलिरहेका शक्तिहरू।",
      de: "Politik, Konflikte, Diplomatie und die Kräfte zwischen den Kontinenten.",
    },
  },
  {
    slug: "politics",
    topic: "politics",
    order: 20,
    name: { en: "Politics", ne: "राजनीति", de: "Politik" },
    blurb: {
      en: "Power, elections, policy and the decisions that reach ordinary lives.",
      ne: "शक्ति, निर्वाचन, नीति र सर्वसाधारणको जीवनमा पुग्ने निर्णयहरू।",
      de: "Macht, Wahlen, Politik und Entscheidungen, die den Alltag erreichen.",
    },
  },
  {
    slug: "business",
    topic: "business",
    order: 30,
    name: { en: "Business", ne: "व्यापार", de: "Wirtschaft" },
    blurb: {
      en: "Markets, money, labour and the trade routes between Nepal and the world.",
      ne: "बजार, पैसा, श्रम र नेपाललाई विश्वसँग जोड्ने व्यापार मार्ग।",
      de: "Märkte, Geld, Arbeit und die Handelswege zwischen Nepal und der Welt.",
    },
  },
  {
    slug: "technology",
    topic: "technology",
    order: 40,
    name: { en: "Technology", ne: "प्रविधि", de: "Technologie" },
    blurb: {
      en: "The tools reshaping work, information and everyday life.",
      ne: "काम, सूचना र दैनिक जीवन बदलिरहेका उपकरण र प्रणाली।",
      de: "Werkzeuge, die Arbeit, Information und Alltag umformen.",
    },
  },
  {
    slug: "science",
    topic: "science",
    order: 50,
    name: { en: "Science", ne: "विज्ञान", de: "Wissenschaft" },
    blurb: {
      en: "Research, health and climate science explained without the jargon.",
      ne: "अनुसन्धान, स्वास्थ्य र जलवायु विज्ञान — सरल भाषामा।",
      de: "Forschung, Gesundheit und Klimawissenschaft ohne Fachjargon.",
    },
  },
  {
    slug: "sports",
    topic: "sport",
    order: 60,
    name: { en: "Sports", ne: "खेलकुद", de: "Sport" },
    blurb: {
      en: "Cricket, football and the teams that make a country loud.",
      ne: "क्रिकेट, फुटबल र देशलाई उत्साहित बनाउने टोलीहरू।",
      de: "Cricket, Fußball und die Teams, die ein Land laut machen.",
    },
  },
  {
    slug: "environment",
    topic: "environment",
    order: 70,
    name: { en: "Environment", ne: "वातावरण", de: "Umwelt" },
    blurb: {
      en: "Water, air, land and the people living with a changing climate.",
      ne: "पानी, हावा, जमिन र बदलिँदो जलवायुसँगै बाँचिरहेका मानिस।",
      de: "Wasser, Luft, Land und Menschen im sich wandelnden Klima.",
    },
  },
  {
    slug: "society",
    topic: "society",
    order: 80,
    name: { en: "Society", ne: "समाज", de: "Gesellschaft" },
    blurb: {
      en: "Migration, education, health and how communities hold together.",
      ne: "बसाइँसराइ, शिक्षा, स्वास्थ्य र समुदायलाई जोडिराख्ने बन्धन।",
      de: "Migration, Bildung, Gesundheit und wie Gemeinschaften zusammenhalten.",
    },
  },
  {
    slug: "culture",
    topic: "culture",
    order: 90,
    name: { en: "Culture", ne: "संस्कृति", de: "Kultur" },
    blurb: {
      en: "Festivals, craft, food, language and the arts of a living heritage.",
      ne: "चाडपर्व, शिल्प, खाना, भाषा र जीवित सम्पदाका कला।",
      de: "Feste, Handwerk, Essen, Sprache und die Künste eines lebendigen Erbes.",
    },
  },
  {
    slug: "nepal",
    topic: "nepal",
    order: 100,
    name: { en: "Nepal", ne: "नेपाल", de: "Nepal" },
    blurb: {
      en: "Politics, energy, labour and everyday life across the country.",
      ne: "देशभरको राजनीति, ऊर्जा, श्रम र दैनिक जीवन।",
      de: "Politik, Energie, Arbeit und Alltag im ganzen Land.",
    },
  },
];

export const sectionSlugs = sections.map((section) => section.slug);

export function getSection(slug: string): Section | undefined {
  return sections.find((section) => section.slug === slug);
}

export function sectionName(section: Section, locale: Locale) {
  return section.name[locale];
}

export function sectionBlurb(section: Section, locale: Locale) {
  return section.blurb[locale];
}

/** Where a section's stories live, and where its masthead link points. */
export function sectionPath(locale: Locale, slug: string) {
  return slug === "culture" ? `/${locale}/culture` : `/${locale}/section/${slug}`;
}

/**
 * Themes inside the Culture & Heritage desk. Each theme is a way of reading
 * the desk, not a separate feed: a theme surfaces the culture stories carrying
 * its tag and otherwise stands as an editorial description.
 */
export type CultureTheme = {
  slug: string;
  tag: string;
  name: Record<Locale, string>;
  blurb: Record<Locale, string>;
};

export const cultureThemes: CultureTheme[] = [
  {
    slug: "festivals",
    tag: "festivals",
    name: { en: "Festivals & traditions", ne: "चाडपर्व र परम्परा", de: "Feste und Traditionen" },
    blurb: {
      en: "Dashain, Tihar, Losar, Chhath and the calendar that orders the year.",
      ne: "दशैं, तिहार, ल्होसार, छठ र वर्षलाई व्यवस्थित गर्ने पात्रो।",
      de: "Dashain, Tihar, Losar, Chhath und der Kalender des Jahres.",
    },
  },
  {
    slug: "heritage",
    tag: "heritage",
    name: { en: "Heritage & architecture", ne: "सम्पदा र वास्तुकला", de: "Erbe und Architektur" },
    blurb: {
      en: "Courtyards, temples, monasteries and the slow work of repair.",
      ne: "आँगन, मन्दिर, गुम्बा र पुनर्निर्माणको धैर्यपूर्ण काम।",
      de: "Höfe, Tempel, Klöster und die langsame Arbeit der Reparatur.",
    },
  },
  {
    slug: "languages",
    tag: "languages",
    name: { en: "Languages & communities", ne: "भाषा र समुदाय", de: "Sprachen und Gemeinschaften" },
    blurb: {
      en: "The languages spoken at home, and the people keeping them alive.",
      ne: "घरमा बोलिने भाषाहरू र तिनलाई जोगाइरहेका मानिस।",
      de: "Sprachen, die zu Hause gesprochen werden, und die, die sie erhalten.",
    },
  },
  {
    slug: "craft",
    tag: "craft",
    name: { en: "Arts & craftsmanship", ne: "कला र शिल्प", de: "Kunst und Handwerk" },
    blurb: {
      en: "Metal, wood, clay, cloth and the hands that still shape them.",
      ne: "धातु, काठ, माटो, कपडा र तिनलाई आकार दिने हातहरू।",
      de: "Metall, Holz, Ton, Stoff und die Hände, die sie formen.",
    },
  },
  {
    slug: "food",
    tag: "food",
    name: { en: "Food", ne: "खानपान", de: "Essen" },
    blurb: {
      en: "What is cooked, what is shared, and what a kitchen remembers.",
      ne: "के पकाइन्छ, के बाँडिन्छ र भान्साले के सम्झन्छ।",
      de: "Was gekocht, geteilt und in einer Küche erinnert wird.",
    },
  },
  {
    slug: "music",
    tag: "music",
    name: { en: "Music, literature & performance", ne: "संगीत, साहित्य र प्रस्तुति", de: "Musik, Literatur und Bühne" },
    blurb: {
      en: "Songs, books, theatre and the stages that carry them.",
      ne: "गीत, पुस्तक, रंगमञ्च र तिनलाई बोक्ने मञ्चहरू।",
      de: "Lieder, Bücher, Theater und die Bühnen, die sie tragen.",
    },
  },
  {
    slug: "people",
    tag: "people",
    name: { en: "People", ne: "मानिस", de: "Menschen" },
    blurb: {
      en: "Portraits of the people who carry a tradition forward.",
      ne: "परम्परा अगाडि बढाइरहेका मानिसहरूका चित्र।",
      de: "Porträts der Menschen, die eine Tradition weitertragen.",
    },
  },
];

export function getCultureTheme(slug: string): CultureTheme | undefined {
  return cultureThemes.find((theme) => theme.slug === slug);
}
