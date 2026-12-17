import {
  AppLanguage,
  DocumentTemplateId,
  GenerateDocResponse,
} from "@/types/document";
import { getLocalizedTemplate } from "@/lib/i18n/translations";

type DomainKey =
  | "columns"
  | "pylons"
  | "walls"
  | "foundation"
  | "slab"
  | "piles"
  | "masonry"
  | "waterproofing"
  | "electrical"
  | "universal";

function detectDomain(workName: string): DomainKey {
  const q = workName.toLowerCase();
  if (/пилон|пелон|диафрагм|pylon|shear wall/.test(q)) return "pylons";
  if (/колонн|бағана|column/.test(q)) return "columns";
  if (/свай|свая|сваи|қада|pile|bored/.test(q)) return "piles";
  if (/фундамент|ростверк|іргетас|foundation|raft/.test(q)) return "foundation";
  if (/перекрыт|плит|ригел|балок|жабын|slab|beam/.test(q)) return "slab";
  if (/гидроизол|гидрооқшаул|waterproof/.test(q)) return "waterproofing";
  if (/электр|кабел|заземл|жерге тұйық|electr|cable|grounding/.test(q))
    return "electrical";
  if (/кладк|газоблок|кирпич|қалау|masonry|brick|block/.test(q))
    return "masonry";
  if (/стен|қабырға|wall/.test(q)) return "walls";
  return "universal";
}

function buildKazakhResponse(
  docType: DocumentTemplateId,
  workName: string,
  objectName?: string
): GenerateDocResponse {
  const domain = detectDomain(workName);
  const tpl = getLocalizedTemplate(docType, "kz");
  const objText = objectName ? ` «${objectName}» нысанында` : "";

  const domainConfig: Record<
    DomainKey,
    {
      scenario: string;
      materials: string;
      norms: string[];
      calc: string;
    }
  > = {
    columns: {
      scenario: "Темірбетон бағаналар",
      materials:
        "1. В30 F150 W6 маркалы ауыр тауарлық бетон (МЕМСТ 26633-2015, ҚР СТ 2463-2014 сәйкестік сертификаты, № 241-К сапа паспорты).\n" +
        "2. А500С Ø20–25 мм жұмыс арматурасы және А240 Ø8–10 мм тұйық көлденең қамыттар (МЕМСТ 34028-2016, № 318-М сертификаты).\n" +
        "3. Қорғаныш қабатының 35 мм фиксаторлары және Э50А дәнекерлеу электродтары (МЕМСТ 9467-75).",
      norms: [
        "ҚР ҚН 1.03-00-2022",
        "ҚР ҚН 5.03-07-2013",
        "ҚР ЕЖ 5.03-107-2013",
        "ҚР ҚН 2.03-30-2017",
        "МЕМСТ 26633-2015",
      ],
      calc: "ҚР ЕЖ 5.03-107-2013 бойынша бақыланатын параметрлер: қорғаныш бетон қабаты 35 мм, төменгі қимада осьтерден ауытқу ≤ 4 мм (рұқсат 5 мм), тіктіліктен ауытқу ≤ 10 мм (рұқсат 15 мм), қалыпты шешу беріктігі ≥ 70%.",
    },
    pylons: {
      scenario: "Монолитті пилондар және қаттылық диафрагмалары",
      materials:
        "1. БСТ В30 П4 F150 W6 ауыр тауарлық бетон қоспасы (МЕМСТ 26633-2015, ҚР СТ 2463-2014, № 312-Б сапа құжаты).\n" +
        "2. А500С Ø16–25 мм жұмыс арматурасы және А240 Ø8–10 мм шпилькалар мен қамыттар (МЕМСТ 34028-2016).\n" +
        "3. Инвентарлық қалқанды қалып, 30–35 мм қорғаныш қабатының фиксаторлары және Эмульсол жағармайы.",
      norms: [
        "ҚР ҚН 1.03-00-2022",
        "ҚР ҚН 5.03-07-2013",
        "ҚР ЕЖ 5.03-107-2013",
        "ҚР ҚН 2.03-30-2017",
        "МЕМСТ 34028-2016",
      ],
      calc: "ҚР ЕЖ 5.03-107-2013 және ҚР ҚН 2.03-30-2017 бойынша бақыланатын параметрлер: бетон класы В30, қорғаныш қабаты 30–35 мм, сейсмикалық тірек маңындағы көлденең арматура қадамы ≤ 100 мм, тіктілік ауытқуы ≤ 10 мм (рұқсат 15 мм).",
    },
    walls: {
      scenario: "Монолитті темірбетон қабырғалар",
      materials:
        "1. БСТ В25 П4 F150 W8 жоғары су өткізбейтін ауыр бетон қоспасы (МЕМСТ 26633-2015, ҚР СТ 2463-2014, № 407-Б паспорты).\n" +
        "2. А500С Ø12–16 мм арматура торлары және П-тәрізді бүйірлік стерженьдер (МЕМСТ 34028-2016).\n" +
        "3. Бетондаудың жұмыс жіктерін герметизациялауға арналған ПВХ гидрошпонка / бентонит бауы (№ 88-ГШ паспорты).",
      norms: [
        "ҚР ҚН 1.03-00-2022",
        "ҚР ЕЖ 5.03-107-2013",
        "ҚР ҚН 2.03-30-2017",
        "МЕМСТ 26633-2015",
      ],
      calc: "ҚР ЕЖ 5.03-107-2013 бойынша бақыланатын параметрлер: арматуралау қадамы 200×200 мм, айқастыру ұзындығы ≥ 40d, қорғаныш қабаты 35–40 мм, тіктіліктен ауытқу ≤ 12 мм, 2 м рейка бойынша тегіссіздік ≤ 5 мм.",
    },
    foundation: {
      scenario: "Монолитті темірбетон іргетас",
      materials:
        "1. БСТ В25 П4 F150 W6 ауыр тауарлық бетон қоспасы (МЕМСТ 26633-2015, № 418-Б сапа құжаты, ҚР СТ 2463-2014).\n" +
        "2. МЕМСТ 34028-2016 бойынша А500С Ø16 мм және Ø12 мм арматура илемі (№ 112-М сапа сертификаты).\n" +
        "3. Ø1,2 мм байлау сымы (МЕМСТ 3282-74) және 50–70 мм қорғаныш қабатының фиксаторлары.",
      norms: [
        "ҚР ҚН 1.03-00-2022",
        "ҚР ҚН 5.03-07-2013",
        "ҚР ЕЖ 5.03-107-2013",
        "ҚР ЕЖ 5.01-101-2013",
        "МЕМСТ 26633-2015",
      ],
      calc: "ҚР ЕЖ 5.01-101-2013 және ҚР ЕЖ 5.03-107-2013 бойынша бақыланатын параметрлер: бетон дайындығы 100 мм (В7,5), төменгі арматура қорғаныш қабаты ≥ 50 мм, іргетас үстіңгі белгісінің ауытқуы ≤ ±10 мм, негізгі осьтердің ығысуы ≤ 10 мм.",
    },
    slab: {
      scenario: "Жабын плиталары мен ригельдер",
      materials:
        "1. БСТ В25 F150 W6 ауыр бетон қоспасы / МЕМСТ 9561-2016 бойынша құрама жабын плиталары (№ 509-П сапа паспорты).\n" +
        "2. Төменгі/жоғарғы жұмыс торлары мен анкерлеуге арналған А500С Ø12–16 мм арматура (МЕМСТ 34028-2016).\n" +
        "3. Плитааралық жіктерді монолиттеуге арналған М150 цемент-құм ерітіндісі.",
      norms: [
        "ҚР ҚН 1.03-00-2022",
        "ҚР ЕЖ 5.03-107-2013",
        "ҚР ҚН 2.03-30-2017",
        "МЕМСТ 9561-2016",
      ],
      calc: "ҚР ЕЖ 5.03-107-2013 бойынша бақыланатын параметрлер: арматура қорғаныш қабаты 25 мм, жабын беті белгілерінің ауытқуы ≤ ±10 мм (рұқсат 15 мм), 6 м-ге дейінгі аралықтарда қалыпты шешу беріктігі ≥ 70%.",
    },
    piles: {
      scenario: "Қадалы іргетастар және бұрғылап-құйылатын қадалар",
      materials:
        "1. БСТ В25 П4–П5 F150 W6 жылжымалы бетон қоспасы (МЕМСТ 26633-2015, ҚР СТ 2463-2014).\n" +
        "2. А500С Ø16–20 мм және спиральды А240 Ø8–10 мм арматуралық кеңістіктік қаңқа (МЕМСТ 34028-2016).\n" +
        "3. Ұңғыма қабырғаларын бекітуге арналған инвентарлық шегендеу құбырлары / бентонит ерітіндісі.",
      norms: [
        "ҚР ҚН 1.03-00-2022",
        "ҚР ЕЖ 5.01-103-2013",
        "ҚР ҚН 5.01-03-2013",
        "МЕМСТ 5686-2020",
      ],
      calc: "ҚР ЕЖ 5.01-103-2013 бойынша бақыланатын параметрлер: жоспардағы ось ауытқуы ≤ 0,2d, ұңғыма тіктілігінен ауытқу ≤ 1%, діңгектің тұтастығы ультрадыбыстық/сейсмоакустикалық әдіспен (PIT) расталған.",
    },
    masonry: {
      scenario: "Қабырға қалау және аралықтар",
      materials:
        "1. Автоклавты газоблок D500 B2.5 (ҚР СТ 1536-2006 / МЕМСТ 31360-2007, сапа паспорты № 204-ГБ).\n" +
        "2. Жұқа жікті желімдік қалау қоспасы М100 (ҚР СТ 1168-2002) және Ø8 мм А500С көлденең арматуралау.",
      norms: [
        "ҚР ҚН 1.03-00-2022",
        "ҚР ЕЖ 5.02-101-2013",
        "ҚР ҚН 2.03-30-2017",
        "МЕМСТ 31360-2007",
      ],
      calc: "ҚР ЕЖ 5.02-101-2013 бойынша бақыланатын параметрлер: жік қалыңдығы 2–3 мм, әрбір 3–4 қатар сайын көлденең арматуралау орындалды, қабырға тіктілігінен ауытқу қабат биіктігінде ≤ 10 мм.",
    },
    waterproofing: {
      scenario: "Орамды / жағу гидрооқшаулауы",
      materials:
        "1. ТехноНИКОЛЬ № 01 битумды праймері (№ 512-П паспорты).\n" +
        "2. 2 қабатты 4,0 мм Техноэласт ЭПП орамды балқытып жабыстырылатын гидрооқшаулау (ҚР СТ 1601-2006, № KZ.7500441 сертификаты).",
      norms: [
        "ҚР ҚН 1.03-00-2022",
        "ҚР ҚН 3.02-29-2012",
        "ҚР ЕЖ 3.02-129-2012",
        "МЕМСТ 32805-2014",
      ],
      calc: "ҚР ЕЖ 3.02-129-2012 бойынша бақыланатын параметрлер: бойлық айқастыру ≥ 80–100 мм, көлденең айқастыру ≥ 150 мм, қабыршақтану мен көпіршіктер жоқ, адгезия мен тұтастық тексерілді.",
    },
    electrical: {
      scenario: "Электр монтаж жұмыстары және жерге тұйықтау",
      materials:
        "1. ВВГнг(А)-LS қуат кабелі (МЕМСТ 31996-2012, сәйкестік сертификаты № KZ.7500912).\n" +
        "2. Жанбайтын ПВХ гофр құбырлары және 40×4 мм мырышталған болат жерге тұйықтау жолағы.",
      norms: [
        "ҚР ЭОҚ (ПУЭ РК)",
        "ҚР ҚН 4.04-07-2013",
        "ҚР ЕЖ 4.04-107-2013",
        "МЕМСТ 31996-2012",
      ],
      calc: "ҚР ЭОҚ талаптары бойынша бақыланатын параметрлер: оқшаулау кедергісі ≥ 0,5 МОм (мегаомметрмен өлшенді), жерге тұйықтау контурының кедергісі ≤ 4 Ом.",
    },
    universal: {
      scenario: "Атқарушылық құжаттама (ҚР ӨТБ)",
      materials:
        "Нысанда кіріс бақылауынан өткен, Қазақстан Республикасының қолданыстағы сәйкестік сертификаттары (ҚР СТ / КО ТР) және өндірушілердің сапа паспорттары бар зауыттық құрылыс материалдары мен бұйымдары қолданылды.",
      norms: ["ҚР ҚН 1.03-00-2022", "ҚР ЕЖ 1.03-106-2012", "ҚР СТ", "МЕМСТ"],
      calc: "Операциялық сапа бақылауы жүргізілді, геометриялық өлшемдер, осьтерге байланыстыру және биіктік белгілері тексерілді; жобадан ауытқулар мен ақаулар анықталған жоқ.",
    },
  };

  const cfg = domainConfig[domain];
  const geodesyMaterials =
    "1. Leica TS07 электрондық тахеометрі (№ KZ-04-2026-1182 мемлекеттік тексеру куәлігі).\n" +
    "2. Sokkia B40A оптикалық нивелирі (№ KZ-04-2026-0945 тексеру куәлігі).\n" +
    "3. Бетон негіздегі Ø20 мм металл реперлік және створлық белгілер.";

  const normativeCompliance = `Жұмыстар бекітілген жобалық-жұмыс құжаттамасына және Қазақстан Республикасының қолданыстағы құрылыс нормативтеріне сәйкес орындалды: ${cfg.norms.join(", ")}.`;

  if (docType === "avr") {
    return {
      mode: "mock",
      model: "Mock-режим ҚР (Қазақша ӨТБ)",
      matchedScenario: `${tpl.shortTitle} • ${cfg.scenario}`,
      workDescription: `Мердігер ұйым${objText} «${workName}» атауы бойынша құрылыс-монтаж жұмыстарының нақты көлемдерін орындап, Тапсырыс берушіге қабылдауға ұсынды. ${cfg.calc}`,
      materials: cfg.materials,
      normativeCompliance,
      nextWorkPermission:
        "Орындалған құрылыс-монтаж жұмыстары Тапсырыс беруші тарапынан ескертусіз толық көлемде қабылданды. Осы Акт (№ 2В нысаны) № 3КС нысанына қол қоюға және өзара есеп айырысуға негіз болып табылады.",
      suggestedAttachments:
        "1. Орындалған жұмыстар мен шығындар құны туралы анықтама (№ 3КС нысаны).\n2. Орындалған жұмыс көлемдерінің ведомосы (ВОР) және қол қойылған ЖЖАА тізілімі.",
      normativeCodes: cfg.norms,
    };
  }

  if (docType === "structures") {
    return {
      mode: "mock",
      model: "Mock-режим ҚР (Қазақша ӨТБ)",
      matchedScenario: `${tpl.shortTitle} • ${cfg.scenario}`,
      workDescription: `Аралық қабылдауға${objText} «${workName}» жұмыстары шеңберінде орындалған жауапты тірек конструкциялары ұсынылды. Геодезиялық түсірілім, визуалды тексеру және аккредиттелген зертхана хаттамалары бойынша беріктікті бақылау жүргізілді. ${cfg.calc}`,
      materials: cfg.materials,
      normativeCompliance,
      nextWorkPermission:
        "Жауапты тірек конструкциялары комиссиямен қабылданды және жобалық жүктемелерді қабылдауға жарамды деп танылды. Келесі қабаттың құрылыс-монтаж жұмыстарын жүргізуге рұқсат етіледі.",
      suggestedAttachments:
        "1. Жауапты конструкциялардың атқарушылық геодезиялық түсірілімі.\n2. Материалдардың беріктігін зертханалық сынау хаттамалары.\n3. Бұрын ресімделген ЖЖАА тізілімі.",
      normativeCodes: cfg.norms,
    };
  }

  if (docType === "geodesy") {
    return {
      mode: "mock",
      model: "Mock-режим ҚР (Қазақша ӨТБ)",
      matchedScenario: `${tpl.shortTitle} • Геодезиялық бөлу негізі`,
      workDescription: `«${workName}» жұмыстарын орындау үшін${objText} геодезиялық бөлу негізін құру, бақылау өлшемдерін жүргізу және жергілікті жерде негізгі осьтер мен биіктік реперлерін бекіту орындалды. ҚР ЕЖ 1.03-102-2014 дәлдік талаптары толық сақталды.`,
      materials: geodesyMaterials,
      normativeCompliance:
        "Жұмыстар ГЖЖЖ және ҚР ЕЖ 1.03-102-2014 «Құрылыстағы геодезиялық жұмыстар» талаптарына сәйкес орындалды.",
      nextWorkPermission: `Геодезиялық бөлу негізі комиссиямен қабылданды және «${workName}» жұмыстарын жүргізу үшін мердігерге тапсырылды.`,
      suggestedAttachments:
        "1. Негізгі осьтер мен биіктік реперлерін бекіту сызбасы және координаттар каталогы.\n2. Геодезиялық аспаптарды мемлекеттік тексеру куәліктерінің көшірмелері.",
      normativeCodes: ["ҚР ЕЖ 1.03-102-2014", "ҚР ҚН 1.03-00-2022"],
    };
  }

  return {
    mode: "mock",
    model: "Mock-режим ҚР (Қазақша ӨТБ)",
    matchedScenario: `${tpl.shortTitle} • ${cfg.scenario}`,
    workDescription: `Куәландыруға${objText} «${workName}» жасырын жұмыстары ұсынылды. Келесі конструкциялармен жабылғанға дейін операциялық сапа бақылауы, геометриялық өлшемдерді, осьтерге байланыстыруды және технологиялық карта талаптарын тексеру жүргізілді. ${cfg.calc}`,
    materials: cfg.materials,
    normativeCompliance,
    nextWorkPermission:
      "Тексеру және атқарушылық құжаттаманы қарау нәтижелері бойынша жасырын жұмыстардың сапасы жобаға және ҚР нормативтеріне сәйкес деп танылды. Куәландырылған жұмыстарды жабуға және келесі құрылыс-монтаж жұмыстарын жүргізуге рұқсат етіледі.",
    suggestedAttachments:
      "1. Орындалған жасырын жұмыстардың атқарушылық геодезиялық сызбасы.\n2. Қолданылған материалдардың сәйкестік сертификаттары мен сапа паспорттары.\n3. Жұмыстардың жалпы журналы мен авторлық қадағалау журналындағы жазбалар.",
    normativeCodes: cfg.norms,
  };
}

function buildEnglishResponse(
  docType: DocumentTemplateId,
  workName: string,
  objectName?: string
): GenerateDocResponse {
  const domain = detectDomain(workName);
  const tpl = getLocalizedTemplate(docType, "en");
  const objText = objectName ? ` at "${objectName}"` : "";

  const domainConfig: Record<
    DomainKey,
    {
      scenario: string;
      materials: string;
      norms: string[];
      calc: string;
    }
  > = {
    columns: {
      scenario: "Reinforced Concrete Columns",
      materials:
        "1. Ready-mix heavyweight concrete BST B30 F150 W6 (GOST 26633-2015, ST RK 2463-2014 conformity certificate, Quality Passport No. 241-K).\n" +
        "2. Main reinforcement A500S Ø20–25 mm and closed stirrups A240 Ø8–10 mm (GOST 34028-2016, Certificate No. 318-M).\n" +
        "3. 35 mm concrete cover spacers and E50A welding electrodes (GOST 9467-75).",
      norms: [
        "SN RK 1.03-00-2022",
        "SN RK 5.03-07-2013",
        "SP RK 5.03-107-2013",
        "SN RK 2.03-30-2017",
        "GOST 26633-2015",
      ],
      calc: "Controlled parameters per SP RK 5.03-107-2013: concrete cover 35 mm, bottom axis displacement ≤ 4 mm (tolerance 5 mm), verticality deviation ≤ 10 mm (tolerance 15 mm), stripping strength ≥ 70%.",
    },
    pylons: {
      scenario: "Monolithic Pylons & Shear Walls",
      materials:
        "1. Ready-mix heavyweight concrete BST B30 P4 F150 W6 (GOST 26633-2015, ST RK 2463-2014, Quality Passport No. 312-B).\n" +
        "2. Main rebar A500S Ø16–25 mm and transverse ties/stirrups A240 Ø8–10 mm (GOST 34028-2016).\n" +
        "3. Modular panel formwork with tie rods, 30–35 mm cover spacers, and release agent.",
      norms: [
        "SN RK 1.03-00-2022",
        "SP RK 5.03-107-2013",
        "SN RK 2.03-30-2017",
        "GOST 34028-2016",
      ],
      calc: "Controlled parameters per SP RK 5.03-107-2013 & SN RK 2.03-30-2017: concrete grade B30, cover 30–35 mm, seismic confinement stirrup spacing ≤ 100 mm, verticality deviation ≤ 10 mm (tolerance 15 mm).",
    },
    walls: {
      scenario: "Monolithic RC Walls",
      materials:
        "1. Waterproof heavyweight concrete BST B25 P4 F150 W8 (GOST 26633-2015, ST RK 2463-2014, Passport No. 407-B).\n" +
        "2. Double reinforcement meshes A500S Ø12–16 mm with U-bars (GOST 34028-2016).\n" +
        "3. PVC waterstop / bentonite strip for construction joint waterproofing (Passport No. 88-W).",
      norms: [
        "SN RK 1.03-00-2022",
        "SP RK 5.03-107-2013",
        "SN RK 2.03-30-2017",
        "GOST 26633-2015",
      ],
      calc: "Controlled parameters per SP RK 5.03-107-2013: mesh spacing 200×200 mm, lap splice ≥ 40d, cover 35–40 mm, verticality deviation ≤ 12 mm per floor, flatness under 2 m straightedge ≤ 5 mm.",
    },
    foundation: {
      scenario: "Monolithic Reinforced Concrete Foundation",
      materials:
        "1. Ready-mix concrete BST B25 P4 F150 W6 (GOST 26633-2015, Quality Passport No. 418-B, ST RK 2463-2014).\n" +
        "2. Deformed rebar A500S Ø16 mm & Ø12 mm per GOST 34028-2016 (Certificate No. 112-M).\n" +
        "3. Binding wire Ø1.2 mm (GOST 3282-74) and 50–70 mm cover spacers.",
      norms: [
        "SN RK 1.03-00-2022",
        "SN RK 5.03-07-2013",
        "SP RK 5.03-107-2013",
        "SP RK 5.01-101-2013",
        "GOST 26633-2015",
      ],
      calc: "Controlled parameters per SP RK 5.01-101-2013 & SP RK 5.03-107-2013: 100 mm B7.5 blinding concrete, bottom rebar cover ≥ 50 mm, top elevation deviation ≤ ±10 mm, axis shift ≤ 10 mm.",
    },
    slab: {
      scenario: "Floor Slabs & Beams",
      materials:
        "1. Ready-mix concrete BST B25 F150 W6 / precast hollow-core slabs per GOST 9561-2016 (Passport No. 509-P).\n" +
        "2. Top and bottom rebar meshes A500S Ø12–16 mm with punching shear reinforcement (GOST 34028-2016).\n" +
        "3. M150 cement-sand grout for joint sealing.",
      norms: [
        "SN RK 1.03-00-2022",
        "SP RK 5.03-107-2013",
        "SN RK 2.03-30-2017",
        "GOST 9561-2016",
      ],
      calc: "Controlled parameters per SP RK 5.03-107-2013: concrete cover 25 mm, slab elevation deviation ≤ ±10 mm (tolerance 15 mm), formwork stripping strength ≥ 70% for spans ≤ 6 m.",
    },
    piles: {
      scenario: "Bored Piles & Pile Foundations",
      materials:
        "1. High-workability concrete BST B25 P4–P5 F150 W6 (GOST 26633-2015, ST RK 2463-2014).\n" +
        "2. 3D rebar cage A500S Ø16–20 mm with spiral ties A240 Ø8–10 mm (GOST 34028-2016).\n" +
        "3. Temporary steel casing / bentonite slurry for borehole stabilization.",
      norms: [
        "SN RK 1.03-00-2022",
        "SP RK 5.01-103-2013",
        "SN RK 5.01-03-2013",
        "GOST 5686-2020",
      ],
      calc: "Controlled parameters per SP RK 5.01-103-2013: plan eccentricity ≤ 0.2d, verticality ≤ 1%, shaft integrity verified via sonic/PIT testing.",
    },
    masonry: {
      scenario: "Wall Masonry & Partitions",
      materials:
        "1. Autoclaved aerated concrete blocks D500 B2.5 (ST RK 1536-2006 / GOST 31360-2007, Passport No. 204-GB).\n" +
        "2. Thin-bed masonry adhesive mortar M100 and horizontal Ø8 mm A500S reinforcement.",
      norms: [
        "SN RK 1.03-00-2022",
        "SP RK 5.02-101-2013",
        "SN RK 2.03-30-2017",
        "GOST 31360-2007",
      ],
      calc: "Controlled parameters per SP RK 5.02-101-2013: joint thickness 2–3 mm, horizontal reinforcement every 3–4 courses, wall plumbness deviation ≤ 10 mm per floor.",
    },
    waterproofing: {
      scenario: "Roll / Coating Waterproofing",
      materials:
        "1. TechnoNICOL No. 01 bitumen primer (Passport No. 512-P).\n" +
        "2. Two-layer 4.0 mm torch-on membrane Technoelast EPP (ST RK 1601-2006, Certificate No. KZ.7500441).",
      norms: [
        "SN RK 1.03-00-2022",
        "SN RK 3.02-29-2012",
        "SP RK 3.02-129-2012",
        "GOST 32805-2014",
      ],
      calc: "Controlled parameters per SP RK 3.02-129-2012: longitudinal overlap ≥ 80–100 mm, transverse overlap ≥ 150 mm, full adhesion verified with zero blisters or delamination.",
    },
    electrical: {
      scenario: "Electrical & Grounding Works",
      materials:
        "1. Flame-retardant power cable VVGng(A)-LS (GOST 31996-2012, Certificate No. KZ.7500912).\n" +
        "2. Non-combustible PVC corrugated conduits and 40×4 mm galvanized steel grounding strip.",
      norms: [
        "PUE RK",
        "SN RK 4.04-07-2013",
        "SP RK 4.04-107-2013",
        "GOST 31996-2012",
      ],
      calc: "Controlled parameters per PUE RK: insulation resistance ≥ 0.5 MΩ (megohmmeter verified), grounding loop resistance ≤ 4 Ω.",
    },
    universal: {
      scenario: "As-Built Documentation (RK PTO)",
      materials:
        "Factory-manufactured construction materials and products that passed incoming site inspection and carry valid Republic of Kazakhstan conformity certificates (ST RK / EAEU TR) and manufacturer quality passports.",
      norms: ["SN RK 1.03-00-2022", "SP RK 1.03-106-2012", "ST RK", "GOST"],
      calc: "Operational quality control completed; dimensions, grid axis ties, and elevations verified against design drawings with zero defects or deviations.",
    },
  };

  const cfg = domainConfig[domain];
  const geodesyMaterials =
    "1. Leica TS07 electronic total station (State Calibration Certificate No. KZ-04-2026-1182).\n" +
    "2. Sokkia B40A optical level (Calibration Certificate No. KZ-04-2026-0945).\n" +
    "3. Steel Ø20 mm survey benchmarks and axis markers anchored in concrete pedestals.";

  const normativeCompliance = `Works were performed in strict compliance with approved design documentation and active Republic of Kazakhstan construction codes: ${cfg.norms.join(", ")}.`;

  if (docType === "avr") {
    return {
      mode: "mock",
      model: "RK Mock Mode (English PTO)",
      matchedScenario: `${tpl.shortTitle} • ${cfg.scenario}`,
      workDescription: `The Contractor has completed and submitted for Client acceptance the actual quantities of construction works "${workName}"${objText} in full accordance with design estimates and BOQ. ${cfg.calc}`,
      materials: cfg.materials,
      normativeCompliance,
      nextWorkPermission:
        "Completed construction works are accepted by the Client in full with no claims. This Certificate (Form No. 2V) serves as the basis for Form No. 3KS, financial settlement, and transition to the next stage.",
      suggestedAttachments:
        "1. Valuation certificate of completed works (Form No. 3KS).\n2. Bill of actual quantities (BOQ) and register of signed CWIA acts.",
      normativeCodes: cfg.norms,
    };
  }

  if (docType === "structures") {
    return {
      mode: "mock",
      model: "RK Mock Mode (English PTO)",
      matchedScenario: `${tpl.shortTitle} • ${cfg.scenario}`,
      workDescription: `Submitted critical load-bearing structures executed under "${workName}"${objText} for intermediate acceptance. Geodetic survey, visual defect inspection, and accredited laboratory strength verification have been completed. ${cfg.calc}`,
      materials: cfg.materials,
      normativeCompliance,
      nextWorkPermission:
        "Critical load-bearing structures are accepted by the Commission and approved to carry design loads. Erection of subsequent structural stages is permitted.",
      suggestedAttachments:
        "1. As-built geodetic survey of accepted structures.\n2. Accredited laboratory strength test reports.\n3. Register of prior CWIA acts.",
      normativeCodes: cfg.norms,
    };
  }

  if (docType === "geodesy") {
    return {
      mode: "mock",
      model: "RK Mock Mode (English PTO)",
      matchedScenario: `${tpl.shortTitle} • Geodetic Setting-Out Control`,
      workDescription: `Completed geodetic setting-out, control measurements, and monumentation of principal building axes and elevation benchmarks${objText} for "${workName}". Survey accuracy complies fully with SP RK 1.03-102-2014.`,
      materials: geodesyMaterials,
      normativeCompliance:
        "Executed in full compliance with Geodetic Work Plan and SP RK 1.03-102-2014 'Geodetic Works in Construction'.",
      nextWorkPermission: `The geodetic setting-out network is accepted by the Commission and handed over to the Contractor to commence "${workName}".`,
      suggestedAttachments:
        "1. Axis fixation layout and coordinate catalog.\n2. Copies of valid state calibration certificates for geodetic instruments.",
      normativeCodes: ["SP RK 1.03-102-2014", "SN RK 1.03-00-2022"],
    };
  }

  return {
    mode: "mock",
    model: "RK Mock Mode (English PTO)",
    matchedScenario: `${tpl.shortTitle} • ${cfg.scenario}`,
    workDescription: `Submitted concealed works "${workName}"${objText} for inspection prior to being covered by subsequent structures. Operational quality control, geometry checks, grid ties, elevations, and method statement compliance were verified. ${cfg.calc}`,
    materials: cfg.materials,
    normativeCompliance,
    nextWorkPermission:
      "Based on inspection and review of as-built records, the quality of concealed works complies with design drawings and Kazakhstan standards. Covering of inspected works and commencement of subsequent construction stages are permitted.",
    suggestedAttachments:
      "1. As-built geodetic layout of inspected concealed works.\n2. Material conformity certificates and quality passports.\n3. General Site Log and Author's Supervision Log entries.",
    normativeCodes: cfg.norms,
  };
}

export function generateLocalizedMockDocumentContent(
  docType: DocumentTemplateId,
  workName: string,
  language: Exclude<AppLanguage, "ru">,
  objectName?: string
): GenerateDocResponse {
  if (language === "kz") {
    return buildKazakhResponse(docType, workName, objectName);
  }
  return buildEnglishResponse(docType, workName, objectName);
}
