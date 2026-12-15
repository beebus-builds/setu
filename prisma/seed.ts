/**
 * Seed data for Setu.
 *
 * Bootstrap data (topics, newsroom accounts, verified feeds, official calendar)
 * is always created. Fictional sample articles, comments, sample price readings
 * and community events are only kept when `SEED_DEMO=true`; otherwise they are
 * removed so the public site starts clean for the owner's own reporting.
 */
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

type TranslationSeed = { title: string; summary: string; body: string };
type ArticleSeed = {
  slug: string;
  topic: string;
  featured?: boolean;
  cover?: string;
  credit?: string;
  views: number;
  publishedAt: Date;
  tags: string[];
  translations: Partial<Record<"en" | "ne" | "de", TranslationSeed>>;
};

function daysAgo(days: number, hour = 9, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

function tagSlug(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

async function main() {
  const seedDemo = process.env.SEED_DEMO === "true";

  console.log("Clearing existing data…");
  await db.socialPost.deleteMany();
  await db.wireItem.deleteMany();
  await db.pricePoint.deleteMany();
  await db.calendarEvent.deleteMany();
  await db.source.deleteMany();
  await db.comment.deleteMany();
  await db.bookmark.deleteMany();
  await db.articleTag.deleteMany();
  await db.articleTranslation.deleteMany();
  await db.article.deleteMany();
  await db.tag.deleteMany();
  await db.topic.deleteMany();
  await db.session.deleteMany();
  await db.user.deleteMany();

  console.log("Creating people…");
  // Passwords are never committed: set SEED_ADMIN_PASSWORD / SEED_EDITOR_PASSWORD /
  // SEED_READER_PASSWORD in your local .env, or the seed generates a random one
  // and prints it once at the end (store it, then change it after first sign-in).
  const seedPassword = (envName: string) => {
    const fromEnv = process.env[envName];
    if (fromEnv) return { value: fromEnv, generated: false };
    return { value: `${randomBytes(14).toString("base64url")}A1!`, generated: true };
  };
  const adminPw = seedPassword("SEED_ADMIN_PASSWORD");
  const editorPw = seedPassword("SEED_EDITOR_PASSWORD");
  const readerPw = seedPassword("SEED_READER_PASSWORD");
  const [adminHash, editorHash, readerHash, reader2Hash] = await Promise.all([
    bcrypt.hash(adminPw.value, 12),
    bcrypt.hash(editorPw.value, 12),
    bcrypt.hash(readerPw.value, 12),
    bcrypt.hash(readerPw.value, 12),
  ]);

  const admin = await db.user.create({
    data: {
      email: "admin@setu.news",
      name: "Asha Gurung",
      passwordHash: adminHash,
      role: "ADMIN",
      locale: "en",
      bio: "Co-founder and managing editor. Previously covered South Asian energy policy.",
    },
  });

  const editor = await db.user.create({
    data: {
      email: "editor@setu.news",
      name: "Bikash Shrestha",
      passwordHash: editorHash,
      role: "EDITOR",
      locale: "ne",
      bio: "Reports on migration, labour and the Nepali diaspora from Berlin.",
    },
  });

  const reader = await db.user.create({
    data: {
      email: "maya@example.com",
      name: "Maya Thapa",
      passwordHash: readerHash,
      role: "READER",
      locale: "ne",
    },
  });

  const reader2 = await db.user.create({
    data: {
      email: "jonas@example.com",
      name: "Jonas Weber",
      passwordHash: reader2Hash,
      role: "READER",
      locale: "de",
    },
  });

  console.log("Creating topics…");
  const topicSeed = [
    {
      slug: "world",
      nameEn: "World",
      nameNe: "विश्व",
      nameDe: "Welt",
      blurbEn: "Politics, markets and big stories from every continent.",
      blurbNe: "हर महादेशका राजनीति, बजार र ठूला समाचारहरू।",
      blurbDe: "Politik, Märkte und große Geschichten von allen Kontinenten.",
      order: 0,
    },
    {
      slug: "nepal",
      nameEn: "Nepal",
      nameNe: "नेपाल",
      nameDe: "Nepal",
      blurbEn: "Politics, energy and everyday life in Nepal.",
      blurbNe: "नेपालको राजनीति, ऊर्जा र दैनिक जीवन।",
      blurbDe: "Politik, Energie und Alltag in Nepal.",
      order: 1,
    },
    {
      slug: "germany",
      nameEn: "Germany",
      nameNe: "जर्मनी",
      nameDe: "Deutschland",
      blurbEn: "How Germany changes — and what it means for Nepali families.",
      blurbNe: "जर्मनी कसरी बदलिँदै छ — नेपाली परिवारका लागि यसको अर्थ।",
      blurbDe: "Wie sich Deutschland verändert — und was das für nepalesische Familien bedeutet.",
      order: 2,
    },
    {
      slug: "diaspora",
      nameEn: "Diaspora",
      nameNe: "प्रवास",
      nameDe: "Diaspora",
      blurbEn: "The Nepali world, from Sydney to Frankfurt.",
      blurbNe: "सिड्नीदेखि फ्रान्कफर्टसम्मको नेपाली संसार।",
      blurbDe: "Die nepalesische Welt, von Sydney bis Frankfurt.",
      order: 3,
    },
    {
      slug: "business",
      nameEn: "Business",
      nameNe: "व्यापार",
      nameDe: "Wirtschaft",
      blurbEn: "Work, money and the ties between two economies.",
      blurbNe: "काम, पैसा र दुई अर्थतन्त्रबीचको सम्बन्ध।",
      blurbDe: "Arbeit, Geld und die Verbindungen zweier Volkswirtschaften.",
      order: 4,
    },
    {
      slug: "culture",
      nameEn: "Culture",
      nameNe: "संस्कृति",
      nameDe: "Kultur",
      blurbEn: "Festivals, food and the things we carry across borders.",
      blurbNe: "चाडपर्व, खानपान र सीमापार लैजाने कुराहरू।",
      blurbDe: "Feste, Essen und das, was wir über Grenzen tragen.",
      order: 5,
    },
    {
      slug: "sport",
      nameEn: "Sports",
      nameNe: "खेलकुद",
      nameDe: "Sport",
      blurbEn: "Cricket, football and the teams that make us loud.",
      blurbNe: "क्रिकेट, फुटबल र गर्व गराउने टोलीहरू।",
      blurbDe: "Cricket, Fußball und die Teams, für die wir laut werden.",
      order: 6,
    },
    {
      slug: "politics",
      nameEn: "Politics",
      nameNe: "राजनीति",
      nameDe: "Politik",
      blurbEn: "Power, elections, policy and the decisions that reach ordinary lives.",
      blurbNe: "शक्ति, निर्वाचन, नीति र सर्वसाधारणको जीवनमा पुग्ने निर्णयहरू।",
      blurbDe: "Macht, Wahlen, Politik und Entscheidungen, die den Alltag erreichen.",
      order: 7,
    },
    {
      slug: "technology",
      nameEn: "Technology",
      nameNe: "प्रविधि",
      nameDe: "Technologie",
      blurbEn: "The tools reshaping work, information and everyday life.",
      blurbNe: "काम, सूचना र दैनिक जीवन बदलिरहेका उपकरण र प्रणाली।",
      blurbDe: "Werkzeuge, die Arbeit, Information und Alltag umformen.",
      order: 8,
    },
    {
      slug: "science",
      nameEn: "Science",
      nameNe: "विज्ञान",
      nameDe: "Wissenschaft",
      blurbEn: "Research, health and climate science explained without the jargon.",
      blurbNe: "अनुसन्धान, स्वास्थ्य र जलवायु विज्ञान — सरल भाषामा।",
      blurbDe: "Forschung, Gesundheit und Klimawissenschaft ohne Fachjargon.",
      order: 9,
    },
    {
      slug: "environment",
      nameEn: "Environment",
      nameNe: "वातावरण",
      nameDe: "Umwelt",
      blurbEn: "Water, air, land and the people living with a changing climate.",
      blurbNe: "पानी, हावा, जमिन र बदलिँदो जलवायुसँगै बाँचिरहेका मानिस।",
      blurbDe: "Wasser, Luft, Land und Menschen im sich wandelnden Klima.",
      order: 10,
    },
    {
      slug: "society",
      nameEn: "Society",
      nameNe: "समाज",
      nameDe: "Gesellschaft",
      blurbEn: "Migration, education, health and how communities hold together.",
      blurbNe: "बसाइँसराइ, शिक्षा, स्वास्थ्य र समुदायलाई जोडिराख्ने बन्धन।",
      blurbDe: "Migration, Bildung, Gesundheit und wie Gemeinschaften zusammenhalten.",
      order: 11,
    },
  ];

  const topicIds: Record<string, string> = {};
  for (const topic of topicSeed) {
    const created = await db.topic.create({ data: topic });
    topicIds[topic.slug] = created.id;
  }

  console.log("Creating articles…");
  const articles: ArticleSeed[] = [
    {
      slug: "nepal-power-exports-record",
      topic: "nepal",
      featured: true,
      cover: "/images/himalaya.svg",
      credit: "Illustration: Setu",
      views: 1284,
      publishedAt: daysAgo(1, 7, 30),
      tags: ["Energy", "Hydropower", "Economy"],
      translations: {
        en: {
          title: "Nepal’s power exports hit a record — and the grid is only getting started",
          summary:
            "A new transmission line and a wet monsoon pushed electricity exports past earlier forecasts. The next test is whether the country can keep the lights on at home.",
          body: `For the first time, Nepal exported more electricity in a single season than it consumed during the driest months of the year. The milestone, confirmed by the national power utility this week, is the clearest sign yet that the country’s long bet on hydropower is beginning to pay off.

## From deficit to surplus

A decade ago, load-shedding was a daily fact of life in Kathmandu. Factories ran generators; students studied by candlelight. Today the same grid sells power across the border during the monsoon, when rivers run high and reservoirs spill.

Much of the change comes down to two new transmission corridors, which finally connect the western hills to the national grid and to India. Without them, surplus power had nowhere to go.

> “The dams were never the bottleneck. The wires were,” said one energy analyst in Kathmandu.

## What comes next

Officials say the priority now is storage: pumped-hydro and battery projects that can hold monsoon power for the dry season, when Nepal still imports.

For households, the test is simpler. A record export only matters if the voltage stays steady in January — and if the bills stay affordable.`,
        },
        ne: {
          title: "नेपालको विद्युत् निर्यात रेकर्ड उचाइमा — यो त सुरुवात मात्र हो",
          summary:
            "नयाँ प्रसारण लाइन र राम्रो मनसुनले विद्युत् निर्यातलाई अपेक्षाभन्दा माथि पुर्‍यायो। अबको परीक्षा भनेको घरभित्रको बत्ती निभ्न नदिनु हो।",
          body: `यो पटक नेपालले वर्षायाममा उत्पादन गरेको बिजुलीको ठूलो हिस्सा छिमेकी मुलुकमा बेच्यो। विद्युत् प्राधिकरणका अनुसार यो अहिलेसम्मकै उच्च निर्यात हो — र जलविद्युत्मा गरिएको लामो लगानीले अब रंग देखाउन थालेको संकेत हो।

## घाटाबाट नाफातर्फ

एक दशकअघि काठमाडौंमा लोडसेडिङ दैनिक जीवनको हिस्सा थियो। उद्योगहरू जेनेरेटरमा चल्थे, विद्यार्थीले मैनबत्तीको उज्यालोमा पढ्थे। अहिले त्यही ग्रिडले मनसुनमा सीमापार बिजुली बेच्छ।

परिवर्तनको ठूलो कारण दुई नयाँ प्रसारण लाइन हुन्, जसले पश्चिमका पहाडलाई राष्ट्रिय ग्रिड र भारतसँग जोडे। ती नभए बढी बिजुली बिक्री गर्ने बाटो नै थिएन।

> “समस्या बाँध थिएन, तार थियो,” काठमाडौंका एक ऊर्जा विश्लेषक भन्छन्।

## अबको चुनौती

अधिकारीहरूका अनुसार अबको प्राथमिकता भण्डारण हो — पम्प्ड हाइड्रो र ब्याट्री परियोजना, जसले मनसुनको बिजुली सुख्खा मौसमका लागि राख्न सकून्।

घरपरिवारका लागि परीक्षा सरल छ: माघमा पनि भोल्टेज स्थिर रह्यो कि रहेन, र महिनावारी बिल सहज भयो कि भएन।`,
        },
        de: {
          title: "Nepals Stromexport auf Rekordkurs — und das Netz fängt gerade erst an",
          summary:
            "Eine neue Übertragungsleitung und ein feuchter Monsun haben die Ausfuhren über die Prognosen gehoben. Die nächste Prüfung: Bleibt zu Hause das Licht an?",
          body: `Zum ersten Mal hat Nepal in einer Saison mehr Strom exportiert, als es in den trockensten Monaten des Jahres verbraucht. Der Meilenstein, diese Woche vom nationalen Versorger bestätigt, ist das deutlichste Zeichen dafür, dass sich die jahrzehntelange Wette auf Wasserkraft auszahlt.

## Vom Defizit zum Überschuss

Vor einem Jahrzehnt gehörte Load-Shedding in Kathmandu zum Alltag. Fabriken liefen mit Generatoren, Schüler lernten bei Kerzenlicht. Heute verkauft dasselbe Netz während des Monsuns Strom über die Grenze.

Der Wandel hängt vor allem an zwei neuen Übertragungskorridoren, die endlich die westlichen Hügel mit dem nationalen Netz und mit Indien verbinden. Ohne sie gab es für den Überschuss keinen Weg.

> „Nicht die Dämme waren der Engpass, sondern die Leitungen“, sagt ein Energieanalyst in Kathmandu.

## Wie es weitergeht

Die Behörden setzen nun auf Speicher: Pumpspeicher und Batterien, die Monsunstrom für die Trockenzeit halten können, in der Nepal weiter importiert.

Für die Haushalte ist der Test einfacher: Ein Exportrekord zählt nur, wenn die Spannung im Januar stabil bleibt — und die Rechnungen bezahlbar.`,
        },
      },
    },
    {
      slug: "germany-skilled-worker-visa",
      topic: "germany",
      cover: "/images/berlin.svg",
      credit: "Illustration: Setu",
      views: 892,
      publishedAt: daysAgo(2, 11),
      tags: ["Migration", "Work", "Germany"],
      translations: {
        en: {
          title: "Germany’s new skilled-worker rules: what changes for Nepali applicants",
          summary:
            "From this month, recognition of foreign qualifications is faster and the salary threshold for the EU Blue Card is lower. Here is what the paperwork actually asks of you.",
          body: `Germany has simplified the path for skilled workers from outside the EU, and the changes matter for the thousands of Nepalis who apply each year.

## Three practical changes

- **Faster recognition.** Professional qualifications are now assessed within a fixed window, and applicants can start work while the decision is pending in more professions.
- **A lower Blue Card threshold.** The salary you need to earn for the EU Blue Card has fallen, especially in shortage occupations such as nursing, engineering and IT.
- **Job-search visas.** Graduates and qualified workers can enter Germany for up to a year to look for a role, provided they can support themselves.

## The part everyone underestimates

The bottleneck is rarely the visa itself. It is the paper trail: certified translations, attestation of documents in Nepal, and proof that your qualification matches the German reference profession.

> “Start the recognition process before you buy the ticket,” advises a migration counsellor in Berlin.

Applicants should budget several months and keep digital copies of every certificate. Language remains the other gate: B1 German is the practical minimum for most regulated professions, even where the law asks for less.`,
        },
        ne: {
          title: "जर्मनीको नयाँ सीपयुक्त कामदार नियम: नेपाली आवेदकका लागि के फेरियो?",
          summary:
            "यो महिनादेखि विदेशी योग्यताको मान्यता छिटो हुने र ब्लु कार्डको तलब सीमा घट्ने भएको छ। कागजपत्रले वास्तवमा के माग्छ, यहाँ पढ्नुहोस्।",
          body: `जर्मनीले युरोप बाहिरका सीपयुक्त कामदारका लागि बाटो सहज बनाएको छ, र यसले हरेक वर्ष आवेदन दिने हजारौं नेपालीलाई प्रभाव पार्छ।

## तीन व्यावहारिक परिवर्तन

- **छिटो योग्यता मान्यता।** पेसागत योग्यताको मूल्यांकन तोकिएको समयभित्र गरिनेछ, र धेरै पेसामा निर्णय पर्खंदै काम सुरु गर्न पाइनेछ।
- **कम तलब सीमा।** ब्लु कार्डका लागि चाहिने तलब घटेको छ — विशेषगरी नर्सिङ, इन्जिनियरिङ र आईटीजस्ता अभाव भएका क्षेत्रमा।
- **काम खोज्ने भिसा।** स्नातक र योग्य कामदार आफ्नो खर्चमा एक वर्षसम्म काम खोज्न जर्मनी जान सक्नेछन्।

## सबैले कम आँक्ने पक्ष

अवरोध भिसा होइन, कागजात हो: प्रमाणित अनुवाद, नेपालमा गरिने प्रमाणीकरण, र तपाईंको योग्यता जर्मन मापदण्डसँग मिल्ने प्रमाण।

> “टिकट किन्नुअघि नै मान्यता प्रक्रिया सुरु गर्नुहोस्,” बर्लिनका एक आप्रवासन सल्लाहकार सुझाव दिन्छन्।

आवेदकले केही महिना समय र हरेक प्रमाणपत्रको डिजिटल प्रतिलिपि राख्नुपर्छ। भाषा अर्को ढोका हो: धेरै नियमित पेसामा बी१ जर्मन व्यावहारिक न्यूनतम हो।`,
        },
        de: {
          title: "Neue Regeln für Fachkräfte: Was sich für Bewerber aus Nepal ändert",
          summary:
            "Die Anerkennung ausländischer Abschlüsse wird schneller, die Gehaltsgrenze für die Blue Card sinkt. Was der Papierkram wirklich verlangt.",
          body: `Deutschland hat den Weg für Fachkräfte von außerhalb der EU vereinfacht. Für die Tausenden Nepalesinnen und Nepalesen, die jedes Jahr Anträge stellen, ist das spürbar.

## Drei praktische Änderungen

- **Schnellere Anerkennung.** Berufsabschlüsse werden in einer festen Frist geprüft; in mehr Berufen darf man bereits während des Verfahrens arbeiten.
- **Niedrigere Gehaltsgrenze.** Für die Blue Card sinkt das nötige Gehalt, besonders in Mangelberufen wie Pflege, Ingenieurwesen und IT.
- **Visum zur Jobsuche.** Hochschulabsolventen und Fachkräfte können bis zu einem Jahr zur Stellensuche einreisen, wenn sie sich selbst versorgen können.

## Was die meisten unterschätzen

Der Engpass ist selten das Visum, sondern die Papiere: beglaubigte Übersetzungen, Bescheinigungen aus Nepal und der Nachweis, dass der Abschluss dem deutschen Referenzberuf entspricht.

> „Starten Sie die Anerkennung, bevor Sie das Ticket kaufen“, rät eine Migrationsberaterin in Berlin.

Wer einreist, sollte mehrere Monate einplanen und alle Zeugnisse digital sichern. Auch die Sprache bleibt eine Hürde: B1 ist in vielen regulierten Berufen das praktische Minimum.`,
        },
      },
    },
    {
      slug: "frankfurt-nepali-saturday-school",
      topic: "diaspora",
      views: 438,
      publishedAt: daysAgo(3, 10),
      tags: ["Diaspora", "Education", "Frankfurt"],
      translations: {
        en: {
          title: "In Frankfurt, a Saturday school keeps Nepali alive for the next generation",
          summary:
            "Volunteer teachers rent two rooms in a community centre. Their students, born in Germany, are learning to read the script their parents grew up with.",
          body: `The classroom smells of tea and photocopier ink. On a wet Saturday morning, twelve children between six and fourteen are practising the Nepali alphabet on lined paper, their tongues tripping over aspirated consonants their parents pronounce without thinking.

The school began three years ago, when a handful of families in Frankfurt realised their children could speak Nepali at home but could not read a message from their grandparents in Kathmandu.

## Two rooms, sixty families

The association rents two rooms in a community centre in Bockenheim. Tuition is free; the teachers, most of them parents, are volunteers. There is a waiting list.

> “Language is the cheapest ticket home,” says Sushma Adhikari, who coordinates the Saturday classes.

## Between two systems

The children move between German school all week and Nepali on Saturdays. Some parents worry that the extra lessons are a burden. Others say the opposite: that a child who can read both scripts feels less like a guest in either country.

Donations cover the rent and the textbooks. The next goal is a small library — and, eventually, a second classroom.`,
        },
        ne: {
          title: "फ्रान्कफर्टमा शनिबारे स्कुल: नयाँ पुस्ताका लागि नेपाली जोगाउने प्रयास",
          summary:
            "स्वयंसेवक शिक्षकहरूले सामुदायिक केन्द्रका दुई कोठा भाडामा लिएका छन्। जर्मनीमा जन्मेका विद्यार्थी आफ्ना अभिभावकले सिकेको लिपि पढ्न सिक्दै छन्।",
          body: `कोठामा चिया र फोटोकपीको गन्ध छ। भिजेको शनिबार बिहान बाह्र जना बालबालिका नेपाली वर्णमाला अभ्यास गर्दै छन् — उनीहरूका अभिभावकले सहजै उच्चारण गर्ने अक्षरमा उनीहरूको जिब्रो अलमलिन्छ।

तीन वर्षअघि फ्रान्कफर्टका केही परिवारले आफ्ना छोराछोरी घरमा नेपाली बोल्न सक्ने, तर काठमाडौंका हजुरबुबाहजुरआमाको सन्देश पढ्न नसक्ने देखेपछि यो स्कुल सुरु भयो।

## दुई कोठा, साठी परिवार

संस्थाले बोकेनहाइमको सामुदायिक केन्द्रमा दुई कोठा भाडामा लिएको छ। पढाइ निःशुल्क छ; शिक्षक, जो प्रायः अभिभावक नै हुन्, स्वयंसेवक छन्। पर्खाइ सूची लामो छ।

> “भाषा घर फर्कने सबैभन्दा सस्तो टिकट हो,” शनिबारे कक्षा समन्वय गर्ने सुष्मा अधिकारी भन्छिन्।

## दुई प्रणालीबीच

बालबालिका हप्ताभर जर्मन स्कुलमा र शनिबार नेपालीमा हुन्छन्। कतिपय अभिभावक थप पढाइ बोझ हो कि भन्ने चिन्ता गर्छन्। अरू भन्छन् उल्टो: दुवै लिपि पढ्न सक्ने बच्चालाई कुनै पनि देशमा पाहुना जस्तो लाग्दैन।

दानले भाडा र पुस्तकको खर्च धान्छ। अर्को लक्ष्य सानो पुस्तकालय र पछि अर्को कक्षा हो।`,
        },
        de: {
          title: "In Frankfurt hält eine Samstagsschule Nepali für die nächste Generation lebendig",
          summary:
            "Ehrenamtliche Lehrkräfte mieten zwei Räume in einem Gemeinschaftszentrum. Ihre Schüler, in Deutschland geboren, lernen die Schrift ihrer Eltern.",
          body: `Im Klassenzimmer riecht es nach Tee und Kopierertoner. An einem regnerischen Samstagmorgen üben zwölf Kinder zwischen sechs und vierzehn Jahren das nepalesische Alphabet — und stolpern über behauchte Konsonanten, die ihre Eltern wie selbstverständlich sprechen.

Die Schule entstand vor drei Jahren, als einige Familien in Frankfurt merkten: Ihre Kinder sprechen Nepali zu Hause, können aber keine Nachricht der Großeltern in Kathmandu lesen.

## Zwei Räume, sechzig Familien

Der Verein mietet zwei Räume in einem Gemeinschaftszentrum in Bockenheim. Der Unterricht ist kostenlos, die Lehrkräfte sind größtenteils Eltern und arbeiten ehrenamtlich. Die Warteliste ist lang.

> „Sprache ist das billigste Ticket nach Hause“, sagt Sushma Adhikari, die die Samstagsklassen koordiniert.

## Zwischen zwei Systemen

Unter der Woche gehen die Kinder zur deutschen Schule, samstags lernen sie Nepali. Manche Eltern sorgen sich um die zusätzliche Belastung. Andere sagen das Gegenteil: Wer beide Schriften lesen kann, fühlt sich in keinem der beiden Länder als Gast.

Spenden decken Miete und Bücher. Das nächste Ziel ist eine kleine Bibliothek — und irgendwann ein zweiter Klassenraum.`,
        },
      },
    },
    {
      slug: "tihar-two-cities",
      topic: "culture",
      cover: "/images/festival.svg",
      credit: "Illustration: Setu",
      views: 613,
      publishedAt: daysAgo(4, 8),
      tags: ["Culture", "Festivals", "Diaspora"],
      translations: {
        en: {
          title: "Tihar, two cities: how the festival of lights travels",
          summary:
            "In Kathmandu the marigolds arrive by the truckload. In Berlin they are ordered online in October. The rituals, families say, survive the journey.",
          body: `The first marigolds reach Asan before dawn, stacked in baskets on the back of a tempo. By noon the narrow street is orange, and the smell of drying flowers mixes with diesel and incense.

Eight time zones away, in a Kreuzberg flat, Sabina Rai is tracking a parcel. The garlands were ordered in the first week of October, shipped from a wholesaler in the Netherlands, and will arrive — if the courier is kind — two days before Laxmi Puja.

## What travels, what changes

The oil lamps travel. The rangoli powder travels, in plastic bags wrapped in clothes. The bhailo songs travel as voice notes, recorded by cousins in Dharan and played in a Berlin kitchen at midnight.

What changes is the scale. In Kathmandu, Tihar is a city-wide event: shop windows, blocked lanes, a week of visitors. In Berlin, it is an apartment, a few friends, and a video call propped against a rice cooker.

> “We do fewer things, but we do them properly,” Sabina says.

## The second generation

Her daughter, born in Berlin, knows the rituals in German and Nepali. She calls the lamps “die Lichter” and corrects her mother’s pronunciation. Next year, the family plans to visit Kathmandu in autumn — the first Tihar at home in eleven years.`,
        },
        ne: {
          title: "तिहार, दुई सहर: चाडपर्वले कसरी यात्रा गर्छ",
          summary:
            "काठमाडौंमा सयपत्री ट्रकभर आउँछ। बर्लिनमा अक्टोबरमै अनलाइन अर्डर गरिन्छ। परिवार भन्छन् — यात्रामा पनि परम्परा बाँच्छ।",
          body: `असनमा बिहानै पहिलो सयपत्री आइपुग्छ, टेम्पोको पछाडि झोलामा थुपारिएको। दिउँसोसम्म साँघुरो गल्ली सुनौलो हुन्छ; सुक्दै गरेको फूलको गन्ध डिजेल र धूपसँग मिसिन्छ।

आठ समय क्षेत्र पर, क्रोइजबर्गको एउटा फ्ल्याटमा सबिना राई पार्सल ट्र्याक गर्दै छिन्। माला अक्टोबरको पहिलो हप्ता अर्डर गरिएको थियो, नेदरल्यान्ड्सका थोक बिक्रेताबाट पठाइएको थियो — र कुरियरले साथ दियो भने लक्ष्मी पूजाअघि दुई दिनमा आइपुग्नेछ।

## के यात्रा गर्छ, के बदलिन्छ

तेलका दियो यात्रा गर्छन्। रंगोलीको धुलो लुगामा बेरिएर यात्रा गर्छ। भाइलो गीत धरानका दाजुभाईले रेकर्ड गरेको भ्वाइस नोट बनेर बर्लिनको भान्सामा मध्यरातमा बज्छ।

बदलिने कुरा परिमाण हो। काठमाडौंमा तिहार सहरभरिको उत्सव हो। बर्लिनमा एउटा फ्ल्याट, केही साथी, र चामल पकाउने भाँडोमा टेकेको भिडियो कल।

> “हामी थोरै काम गर्छौं, तर राम्ररी गर्छौं,” सबिना भन्छिन्।

## दोस्रो पुस्ता

बर्लिनमा जन्मिएकी उनकी छोरीलाई परम्परा जर्मन र नेपाली दुवैमा थाहा छ। उनी दियोलाई “डाई लिख्टर” भन्छिन् र आमाको उच्चारण सुधार्छिन्। अर्को वर्ष परिवारले शरदमा काठमाडौं जाने योजना बनाएको छ — एघार वर्षपछि घरमै पहिलो तिहार।`,
        },
        de: {
          title: "Tihar in zwei Städten: Wie das Lichterfest reist",
          summary:
            "In Kathmandu kommen die Ringelblumen lastwagenweise. In Berlin werden sie im Oktober online bestellt. Die Rituale, sagen Familien, überstehen die Reise.",
          body: `Die ersten Ringelblumen erreichen Asan vor der Morgendämmerung, in Körben auf der Ladefläche eines Tempos. Mittags ist die enge Gasse orange, und der Geruch trocknender Blüten mischt sich mit Diesel und Weihrauch.

Acht Zeitzonen entfernt, in einer Kreuzberger Wohnung, verfolgt Sabina Rai ein Paket. Die Girlanden wurden Anfang Oktober bestellt, von einem Großhändler in den Niederlanden verschickt und kommen — wenn der Kurier gnädig ist — zwei Tage vor Laxmi Puja an.

## Was reist, was sich ändert

Die Öllampen reisen. Das Rangoli-Pulver reist, in Plastiktüten zwischen Kleidung. Die Bhailo-Lieder reisen als Sprachnachrichten, aufgenommen von Cousins in Dharan, um Mitternacht in einer Berliner Küche abgespielt.

Was sich ändert, ist der Maßstab. In Kathmandu ist Tihar ein Ereignis der ganzen Stadt. In Berlin sind es eine Wohnung, ein paar Freunde und ein Videoanruf, der gegen einen Reiskocher gelehnt ist.

> „Wir machen weniger, aber wir machen es richtig“, sagt Sabina.

## Die zweite Generation

Ihre in Berlin geborene Tochter kennt die Rituale auf Deutsch und Nepali. Sie nennt die Lampen „die Lichter“ und korrigiert die Aussprache ihrer Mutter. Im nächsten Jahr will die Familie im Herbst nach Kathmandu fliegen — der erste Tihar zu Hause seit elf Jahren.`,
        },
      },
    },
    {
      slug: "kathmandu-berlin-startup-bridge",
      topic: "business",
      views: 287,
      publishedAt: daysAgo(5, 14),
      tags: ["Business", "Technology", "Migration"],
      translations: {
        en: {
          title: "A Kathmandu–Berlin bridge for founders who cannot choose one city",
          summary:
            "A new exchange pairs Nepali software teams with German clients. Both sides say the five-hour time difference is a feature, not a bug.",
          body: `The pitch deck on the screen is in English, the questions come in German, and the answers are typed in a Kathmandu coworking space at eight in the evening. This is the third cohort of a small bridge programme that connects Nepali software studios with German small businesses.

The model is unglamorous and effective: no venture capital, no unicorn talk. A German client needs a booking system or a data pipeline; a Kathmandu team of five builds it; the contract runs for a year.

## Why it works

Nepal offers a deep bench of engineers and lower costs. Germany offers stable clients and long-term contracts. The five-hour gap between Kathmandu and Berlin means a Nepali team can hand off work at the end of its day and have results waiting when Berlin wakes up.

> “We are not cheaper because we are worse. We are cheaper because the rent is different,” one founder says.

## The hard parts

Payments are still slow and expensive, and German procurement rules can be baffling. The programme now runs workshops on both: invoicing, contracts and data protection.

Its next step is to bring German founders to Kathmandu for a week — not to sightsee, but to sit next to the people writing their code.`,
        },
        ne: {
          title: "एकै सहर रोज्न नसक्ने उद्यमीका लागि काठमाडौं–बर्लिन पुल",
          summary:
            "नयाँ कार्यक्रमले नेपाली सफ्टवेयर टोलीलाई जर्मन ग्राहकसँग जोड्छ। दुवै पक्ष भन्छन् — पाँच घण्टाको समय फरक समस्या होइन, सुविधा हो।",
          body: `स्क्रिनमा अंग्रेजीमा प्रस्तुति छ, प्रश्न जर्मनमा आउँछन्, र जवाफ काठमाडौंको सहकार्य कार्यालयमा बेलुका आठ बजे टाइप हुन्छ। यो नेपाली सफ्टवेयर स्टुडियो र जर्मन साना व्यवसाय जोड्ने सानो कार्यक्रमको तेस्रो समूह हो।

मोडेल साधारण तर प्रभावकारी छ: कुनै उद्यम पुँजी छैन, युनिकोर्नको कुरा छैन। जर्मन ग्राहकलाई बुकिङ प्रणाली वा डेटा पाइपलाइन चाहिन्छ; काठमाडौंको पाँच जनाको टोलीले बनाइदिन्छ; सम्झौता एक वर्ष चल्छ।

## किन काम गर्छ

नेपालमा इन्जिनियरको राम्रो समूह र कम लागत छ। जर्मनीमा स्थिर ग्राहक र दीर्घकालीन सम्झौता छ। काठमाडौं र बर्लिनबीचको पाँच घण्टाको फरकले नेपाली टोलीले दिनको काम सकाएर हस्तान्तरण गर्न सक्छ — बर्लिन ब्युँझंदा नतिजा तयार हुन्छ।

> “हामी सस्तो छौं किनभने हामी कमजोर छौं भनेर होइन, भाडा फरक भएर हो,” एक संस्थापक भन्छन्।

## कठिन पक्ष

भुक्तानी अझै ढिलो र महँगो छ, र जर्मन खरिद नियमहरू जटिल लाग्न सक्छन्। कार्यक्रमले अब इनभ्वाइस, सम्झौता र डेटा संरक्षणमा कार्यशाला चलाउँछ।

अर्को कदम: जर्मन संस्थापकलाई एक हप्ताका लागि काठमाडौं ल्याउने — घुम्न होइन, आफ्नो कोड लेख्ने मानिसको छेउमा बस्न।`,
        },
        de: {
          title: "Eine Brücke Kathmandu–Berlin für Gründer, die sich nicht für eine Stadt entscheiden können",
          summary:
            "Ein neues Programm bringt nepalesische Softwareteams mit deutschen Kunden zusammen. Beide Seiten sagen: Die fünf Stunden Zeitverschiebung sind ein Vorteil.",
          body: `Das Pitch Deck auf dem Bildschirm ist auf Englisch, die Fragen kommen auf Deutsch, die Antworten werden um acht Uhr abends in einem Coworking-Space in Kathmandu getippt. Es ist die dritte Runde eines kleinen Brückenprogramms, das nepalesische Softwarestudios mit deutschen Kleinunternehmen verbindet.

Das Modell ist unspektakulär und wirksam: kein Wagniskapital, keine Einhorn-Rhetorik. Ein deutscher Kunde braucht ein Buchungssystem oder eine Datenpipeline, ein Fünferteam in Kathmandu baut sie, der Vertrag läuft ein Jahr.

## Warum es funktioniert

Nepal bietet viele Ingenieurinnen und niedrigere Kosten. Deutschland bietet verlässliche Kunden und langfristige Verträge. Die fünf Stunden Unterschied bedeuten: Das Team übergibt am Ende seines Tages, Berlin findet die Ergebnisse am Morgen vor.

> „Wir sind nicht billiger, weil wir schlechter sind, sondern weil die Mieten anders sind“, sagt ein Gründer.

## Die schwierigen Teile

Zahlungen sind langsam und teuer, deutsche Vergaberegeln oft verwirrend. Das Programm bietet deshalb Workshops zu Rechnungen, Verträgen und Datenschutz an.

Der nächste Schritt: deutsche Gründer für eine Woche nach Kathmandu zu bringen — nicht zum Sightseeing, sondern um neben den Menschen zu sitzen, die ihren Code schreiben.`,
        },
      },
    },
    {
      slug: "nepal-women-cricket-qualifier",
      topic: "sport",
      views: 341,
      publishedAt: daysAgo(0, 6, 30),
      tags: ["Cricket", "Sport", "Women"],
      translations: {
        en: {
          title: "Nepal’s women chase a second World Cup dream",
          summary:
            "A young squad, a packed stadium in Kirtipur and one qualifier left. The team says the pressure is a privilege.",
          body: `Nepal’s women’s cricket team will play its final qualifier in front of a sold-out stand in Kirtipur next month, with a place at the World Cup on the line.

The squad is the youngest in the tournament. Six players are still teenagers. Two made their international debuts this year.

> “Nobody expected us to be here in March. Now nobody wants to leave,” the captain said after training.

A win would send Nepal to its second global tournament and trigger a windfall for grassroots cricket, which still relies on school programmes and volunteer coaches.

The match will be streamed free, and the cricket association has asked schools to show it in classrooms. For a generation of players who learned the game on matting wickets in borrowed kit, that matters almost as much as the result.`,
        },
        de: {
          title: "Nepals Frauen jagen den zweiten WM-Traum",
          summary:
            "Ein junges Team, ein volles Stadion in Kirtipur und ein entscheidendes Qualifikationsspiel. Der Druck sei ein Privileg, sagt die Mannschaft.",
          body: `Nepals Frauen-Cricketteam bestreitet nächsten Monat sein letztes Qualifikationsspiel vor ausverkauften Rängen in Kirtipur — es geht um einen Platz bei der Weltmeisterschaft.

Der Kader ist der jüngste des Turniers. Sechs Spielerinnen sind noch Teenager, zwei debütierten in diesem Jahr.

> „Niemand hat erwartet, dass wir im März noch dabei sind. Jetzt will niemand gehen“, sagte die Kapitänin nach dem Training.

Ein Sieg würde Nepal zum zweiten globalen Turnier führen und dem Breitensport einen Schub geben, der noch immer von Schulprogrammen und ehrenamtlichen Trainern lebt.

Das Spiel wird kostenlos gestreamt; der Verband bittet Schulen, es im Unterricht zu zeigen. Für eine Generation, die das Spiel auf Mattenwickets mit geliehener Ausrüstung lernte, zählt das fast so viel wie das Ergebnis.`,
        },
      },
    },
  ];

  const articleIds: Record<string, string> = {};

  for (const seed of articles) {
    const translationData: {
      locale: "en" | "ne" | "de";
      title: string;
      summary: string;
      body: string;
    }[] = [];

    for (const locale of ["en", "ne", "de"] as const) {
      const translation = seed.translations[locale];
      if (translation) translationData.push({ locale, ...translation });
    }

    const created = await db.article.create({
      data: {
        slug: seed.slug,
        topicId: topicIds[seed.topic],
        authorId: editor.id,
        status: "PUBLISHED",
        featured: seed.featured ?? false,
        demo: true,
        coverImage: seed.cover ?? null,
        coverCredit: seed.credit ?? null,
        views: seed.views,
        publishedAt: seed.publishedAt,
        translations: { create: translationData },
        tags: {
          create: seed.tags.map((name) => ({
            tag: {
              connectOrCreate: {
                where: { slug: tagSlug(name) },
                create: { slug: tagSlug(name), name },
              },
            },
          })),
        },
      },
    });

    articleIds[seed.slug] = created.id;
  }

  console.log("Creating comments…");
  const powerArticle = articleIds["nepal-power-exports-record"];
  const tiharArticle = articleIds["tihar-two-cities"];

  const approved = await db.comment.create({
    data: {
      articleId: powerArticle,
      userId: reader.id,
      body:
        "The storage point is the one everyone in Kathmandu is talking about. Good to see this explained for readers in Germany too.",
      status: "APPROVED",
      createdAt: daysAgo(0, 9),
    },
  });

  await db.comment.create({
    data: {
      articleId: powerArticle,
      userId: editor.id,
      parentId: approved.id,
      body:
        "Thanks Maya — we are following the Budhi Gandaki storage project in a separate piece later this month.",
      status: "APPROVED",
      createdAt: daysAgo(0, 10),
    },
  });

  await db.comment.create({
    data: {
      articleId: powerArticle,
      userId: reader2.id,
      body:
        "Interessant, dass die Leitungen der Engpass waren. Gibt es belastbare Zahlen zu den Übertragungsverlusten?",
      status: "PENDING",
      createdAt: daysAgo(0, 11),
    },
  });

  await db.comment.create({
    data: {
      articleId: tiharArticle,
      userId: reader2.id,
      body:
        "Genau so fühlt es sich an. Wir bestellen die Ringelblumen jedes Jahr bei einem Onlineshop in Amsterdam.",
      status: "APPROVED",
      createdAt: daysAgo(1, 19),
    },
  });

  console.log("Creating bookmarks…");
  await db.bookmark.create({
    data: { userId: reader.id, articleId: powerArticle },
  });
  await db.bookmark.create({
    data: { userId: reader.id, articleId: tiharArticle },
  });

  if (seedDemo) console.log("Creating sample price history…");
  const priceSeed: {
    metric: string;
    label: string;
    unit: string;
    currency: string;
    region: string;
    source: string;
    values: number[];
  }[] = [
    {
      metric: "petrol-kathmandu",
      label: "Petrol, Kathmandu",
      unit: "litre",
      currency: "NPR",
      region: "NP",
      source: "Nepal Oil Corporation",
      values: [171.0, 171.5, 172.0, 172.0, 173.5, 174.0, 174.0, 175.5],
    },
    {
      metric: "diesel-kathmandu",
      label: "Diesel, Kathmandu",
      unit: "litre",
      currency: "NPR",
      region: "NP",
      source: "Nepal Oil Corporation",
      values: [163.0, 163.5, 164.0, 164.5, 165.0, 165.0, 166.5, 168.0],
    },
    {
      metric: "eur-npr",
      label: "Euro → Nepali rupee",
      unit: "1 EUR",
      currency: "NPR",
      region: "INTL",
      source: "European Central Bank reference rate",
      values: [152.1, 152.6, 153.0, 152.8, 154.1, 154.9, 155.4, 156.8],
    },
    {
      metric: "remittance-fee",
      label: "Average remittance fee",
      unit: "per transfer",
      currency: "PCT",
      region: "INTL",
      source: "World Bank Remittance Prices Worldwide (sample)",
      values: [2.9, 2.8, 2.8, 2.7, 2.7, 2.65, 2.6, 2.55],
    },
    {
      metric: "berlin-diesel",
      label: "Diesel, Berlin",
      unit: "litre",
      currency: "EUR",
      region: "DE",
      source: "ADAC daily fuel monitor (sample)",
      values: [1.79, 1.8, 1.81, 1.8, 1.83, 1.85, 1.86, 1.87],
    },
    {
      metric: "berlin-petrol",
      label: "Petrol (E10), Berlin",
      unit: "litre",
      currency: "EUR",
      region: "DE",
      source: "ADAC daily fuel monitor (sample)",
      values: [1.83, 1.84, 1.85, 1.84, 1.86, 1.88, 1.89, 1.91],
    },
  ];

  if (seedDemo) {
    for (const series of priceSeed) {
      await db.pricePoint.createMany({
        data: series.values.map((value, index) => ({
          metric: series.metric,
          label: series.label,
          unit: series.unit,
          currency: series.currency,
          region: series.region,
          value,
          source: series.source,
          recordedAt: daysAgo(series.values.length - 1 - index, 8),
        })),
      });
    }
  }

  console.log("Creating dormant wire sources (engine decommissioned)…");
  await db.source.createMany({
    data: [
      {
        name: "BBC World",
        url: "https://feeds.bbci.co.uk/news/world/rss.xml",
        siteUrl: "https://www.bbc.com/news/world",
        category: "world",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "The Guardian World",
        url: "https://www.theguardian.com/world/rss",
        siteUrl: "https://www.theguardian.com/world",
        category: "world",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "Al Jazeera",
        url: "https://www.aljazeera.com/xml/rss/all.xml",
        siteUrl: "https://www.aljazeera.com",
        category: "world",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "DW Top Stories",
        url: "https://rss.dw.com/rdf/rss-en-top",
        siteUrl: "https://www.dw.com",
        category: "world",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "Kathmandu Post",
        url: "https://kathmandupost.com/rss",
        siteUrl: "https://kathmandupost.com",
        category: "world",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "Onlinekhabar English",
        url: "https://english.onlinekhabar.com/feed",
        siteUrl: "https://english.onlinekhabar.com",
        category: "world",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "Onlinekhabar (Nepali)",
        url: "https://www.onlinekhabar.com/feed",
        siteUrl: "https://www.onlinekhabar.com",
        category: "world",
        language: "ne",
        autoDraft: false,
        autoPublish: false,
      },
      {
        name: "TechCrunch",
        url: "https://techcrunch.com/feed/",
        siteUrl: "https://techcrunch.com",
        category: "technology",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "Ars Technica",
        url: "https://feeds.arstechnica.com/arstechnica/index",
        siteUrl: "https://arstechnica.com",
        category: "technology",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "Nature",
        url: "https://www.nature.com/nature.rss",
        siteUrl: "https://www.nature.com",
        category: "science",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "BBC Sport",
        url: "https://feeds.bbci.co.uk/sport/rss.xml",
        siteUrl: "https://www.bbc.com/sport",
        category: "sport",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "UN News — Peace and Security",
        url: "https://news.un.org/feed/subscribe/en/news/topic/peace-and-security/feed/rss.xml",
        siteUrl: "https://news.un.org",
        category: "conflict",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "DW Business",
        url: "https://rss.dw.com/rdf/rss-en-bus",
        siteUrl: "https://www.dw.com/en/business",
        category: "economy",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "The Guardian Business",
        url: "https://www.theguardian.com/uk/business/rss",
        siteUrl: "https://www.theguardian.com/uk/business",
        category: "economy",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
      {
        name: "GDACS disaster alerts",
        url: "https://www.gdacs.org/xml/rss.xml",
        siteUrl: "https://www.gdacs.org",
        category: "accident",
        language: "en",
        autoDraft: false,
        autoPublish: false,
      },
      {
        name: "Nepali Times",
        url: "https://www.nepalitimes.com/feed/",
        siteUrl: "https://www.nepalitimes.com",
        category: "world",
        language: "en",
        autoDraft: true,
        autoPublish: false,
      },
    ],
  });
  await db.source.updateMany({ data: { enabled: false, autoDraft: false, autoPublish: false } });

  if (seedDemo) console.log("Creating sample community dates…");
  if (seedDemo) await db.calendarEvent.createMany({
    data: [
      {
        date: daysAgo(-9, 0),
        region: "DE",
        kind: "COMMUNITY",
        titleEn: "Nepali Saturday School open day, Frankfurt",
        titleNe: "फ्रान्कफर्टमा शनिबारे नेपाली स्कुल खुला दिन",
        titleDe: "Tag der offenen Tür der nepalesischen Samstagsschule, Frankfurt",
        noteEn: "Bockenheim community centre · 10:00–13:00 · families welcome",
        noteNe: "बोकेनहाइम सामुदायिक केन्द्र · १०:००–१३:०० · परिवार स्वागत",
        noteDe: "Gemeinschaftszentrum Bockenheim · 10:00–13:00 Uhr · Familien willkommen",
        source: "Newsroom",
        status: "APPROVED",
        createdById: editor.id,
      },
      {
        date: daysAgo(-16, 0),
        region: "NP",
        kind: "COMMUNITY",
        titleEn: "Kathmandu valley cleanup morning",
        titleNe: "काठमाडौं उपत्यका सरसफाइ बिहान",
        titleDe: "Aufräummorgen im Kathmandutal",
        noteEn: "Community submission awaiting desk review.",
        noteNe: "सम्पादन कक्षको समीक्षा बाँकी सामुदायिक सुझाव।",
        noteDe: "Community-Vorschlag, wartet auf Prüfung der Redaktion.",
        source: "Community submission",
        status: "PENDING",
        createdById: reader.id,
      },
    ],
  });

  if (!seedDemo) {
    await db.article.deleteMany({ where: { demo: true } });
    await db.user.deleteMany({ where: { email: { in: ["maya@example.com", "jonas@example.com"] } } });
    console.log("Sample articles and demo reader accounts removed — the public site is clean for real reporting.");
    console.log("Run with SEED_DEMO=true if you want the fictional demo newsroom instead.");
  }

  console.log("\nSeed complete.");
  console.log("--------------------------------------------------");
  const describePw = (envName: string, pw: { value: string; generated: boolean }) =>
    pw.generated
      ? `${envName} (generated): ${pw.value}`
      : `${envName} (from env — not shown)`;
  console.log(describePw("Admin   admin@setu.news", adminPw));
  console.log(describePw("Editor  editor@setu.news", editorPw));
  if (adminPw.generated || editorPw.generated) {
    console.log("Store generated passwords now, then change them after first sign-in.");
  }
  console.log("--------------------------------------------------");
  console.log(`Editor desk: ${admin.name} & ${editor.name}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
