import { AppLanguage, ConstructionDocument } from "@/types/document";
import { INITIAL_MOCK_DOCUMENTS } from "@/data/mockDocuments";

interface DemoDocTranslation {
  objectName: string;
  objectAddress: string;
  city: string;
  workName: string;
  workDescription: string;
  materials: string;
  normativeCompliance: string;
  nextWorkPermission: string;
  attachments: string;
}

const DEMO_TRANSLATIONS: Record<
  Exclude<AppLanguage, "ru">,
  Record<string, DemoDocTranslation>
> = {
  kz: {
    "doc-aosr-001": {
      objectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      objectAddress:
        "Астана қ., Есіл ауданы, Сығанақ көш. мен Тұран даңғ. қиылысы, 14-учаске",
      city: "Астана қ.",
      workName: "А–Д / 1–8 осьтерінде монолитті темірбетон іргетасын орнату",
      workDescription:
        "Табанның -2,400 м жобалық белгісінде монолитті темірбетон іргетасын орнату орындалды. Қиыршық тас негізі дайындалып тығыздалды, қалыңдығы 100 мм бетон дайындығы (В7,5) құйылды, қалып монтаждалды, В25 F150 W6 бетон қоспасы төселіп дірілмен тығыздалды.",
      materials:
        "БСТ В25 П4 F150 W6 тауарлық бетоны («Астана-Бетон» ЖШС, № 418-Б сапа паспорты, ҚР СТ 2463-2014); МЕМСТ 34028-2016 бойынша Ø16 мм А500С арматурасы (№ 112-М сертификаты).",
      normativeCompliance:
        "Жұмыстар ТБК-1 ÷ ТБК-12 жұмыс құжаттамасына және ҚР ҚН 1.03-00-2022, ҚР ҚН 5.03-07-2013, ҚР ЕЖ 5.03-107-2013, ҚР ЕЖ 5.01-101-2013, МЕМСТ 26633-2015 талаптарына сәйкес орындалды.",
      nextWorkPermission:
        "Бетон беріктігі 70%-ға жеткеннен кейін қалыпты бөлшектеуге және іргетастың сыртқы беттеріне тік гидрооқшаулау жүргізуге рұқсат етіледі.",
      attachments:
        "1. Іргетастың атқарушылық геодезиялық сызбасы.\n2. Бетон сапа паспорттары және бақылау текшелерін сынау хаттамасы (7 тәулік).",
    },
    "doc-aosr-002": {
      objectName: "«Nomad Residence» ТК, А блогы (16 қабат)",
      objectAddress:
        "Астана қ., Есіл ауданы, Сығанақ көш. мен Тұран даңғ. қиылысы, 14-учаске",
      city: "Астана қ.",
      workName: "Жертөле қабырғаларына орамды жабыстырмалы гидрооқшаулау орнату",
      workDescription:
        "Битумды праймермен алдын ала өңдеу арқылы -2,400 м белгісінен -0,150 м белгісіне дейін жертөленің сыртқы қабырғаларына екі қабатты орамды балқытып жабыстырылатын гидрооқшаулау орнатылды.",
      materials:
        "ТехноНИКОЛЬ № 01 битумды праймері (№ 512-П паспорты); 2 қабатты 4,0 мм Техноэласт ЭПП (ҚР СТ 1601-2006, № KZ.7500441 сертификаты).",
      normativeCompliance:
        "СШ-04, ТБК-05 жұмыс сызбаларына және ҚР ҚН 3.02-29-2012, ҚР ЕЖ 3.02-129-2012, МЕМСТ 32805-2014 нормаларына сәйкес келеді.",
      nextWorkPermission:
        "ЭППС жылу оқшаулағышын, профильді мембрананы монтаждауға және қазаншұңқыр қуыстарын кері көмуге рұқсат етіледі.",
      attachments:
        "1. Гидрооқшаулау материалдарының сәйкестік сертификаттары.\n2. Гидрооқшаулаудың атқарушылық сызбасы.",
    },
    "doc-str-003": {
      objectName: "«Alatau Tower» бизнес-орталығы, 2-корпус",
      objectAddress: "Алматы қ., Бостандық ауданы, Әл-Фараби даңғ., 77/8",
      city: "Алматы қ.",
      workName: "3-қабаттың монолитті бағаналарын арматуралау және бетондау",
      workDescription:
        "1–6 / А–Г осьтеріндегі қимасы 600×600 мм (24 дана) 3-қабаттың тірек монолитті темірбетон бағаналары аралық қабылдауға ұсынылды. Тіктілігі және бетон беріктігі бұзбай бақылау әдісімен тексерілді.",
      materials:
        "В35 F150 W6 ауыр бетоны (МЕМСТ 26633-2015); Ø25 мм және Ø10 мм А500С арматурасы (МЕМСТ 34028-2016).",
      normativeCompliance:
        "ТБК-18 жобасына және ҚР ЕЖ 5.03-107-2013, ҚР ҚН 2.03-30-2017 (сейсмикалық аймақтардағы құрылыс) талаптарына сәйкес келеді.",
      nextWorkPermission:
        "Жауапты конструкциялар қабылданды. +10,800 м белгісінде жабын плитасының қалыбын монтаждауға және арматуралауға рұқсат етіледі.",
      attachments:
        "1. Бағаналардың атқарушылық геодезиялық түсірілімі.\n2. Бетон беріктігін зертханалық сынау хаттамасы.",
    },
    "doc-geo-004": {
      objectName: "1200 орындық жалпы білім беретін мектеп (Жайлы мектеп)",
      objectAddress: "Астана қ., Нұра ауданы, Үркер тұрғын алабы, 42-учаске",
      city: "Астана қ.",
      workName:
        "Ғимараттың негізгі осьтерін және бастапқы реперді жерге шығару және бекіту",
      workDescription:
        "Ғимараттың А, Ж, 1, 18 негізгі осьтері жергілікті жерге шығарылып бекітілді, МГЖ реперінен абсолюттік биіктік белгісі берілді.",
      materials:
        "Leica TS07 электрондық тахеометрі (№ KZ-04-2026-1182 тексеру куәлігі); бетон тұғырлардағы металл реперлік белгілер.",
      normativeCompliance:
        "ГЖЖЖ және ҚР ЕЖ 1.03-102-2014 «Құрылыстағы геодезиялық жұмыстар» талаптарына сәйкес орындалды.",
      nextWorkPermission:
        "Бөлу негізі қабылданды. Қазаншұңқыр қазу бойынша жер жұмыстарын бастауға рұқсат етіледі.",
      attachments: "1. Осьтерді бекіту сызбасы және координаттар каталогы.",
    },
  },
  en: {
    "doc-aosr-001": {
      objectName: "Nomad Residence Residential Complex, Block A (16 floors)",
      objectAddress:
        "Astana, Yesil District, Syganak St. & Turan Ave. intersection, Plot 14",
      city: "Astana",
      workName:
        "Monolithic reinforced concrete foundation construction along axes A–D / 1–8",
      workDescription:
        "Constructed monolithic reinforced concrete foundation at design base elevation -2.400 m. Prepared and compacted crushed stone sub-base, poured 100 mm blinding concrete (B7.5), erected formwork, placed and vibrated B25 F150 W6 concrete mix.",
      materials:
        "Ready-mix concrete BST B25 P4 F150 W6 (Astana-Beton LLP, Quality Passport No. 418-B, ST RK 2463-2014); A500S Ø16 mm rebar per GOST 34028-2016 (Certificate No. 112-M).",
      normativeCompliance:
        "Works performed in compliance with structural drawings KZh-1 to KZh-12 and SN RK 1.03-00-2022, SN RK 5.03-07-2013, SP RK 5.03-107-2013, SP RK 5.01-101-2013, GOST 26633-2015.",
      nextWorkPermission:
        "Formwork stripping is permitted upon reaching 70% concrete strength, followed by vertical waterproofing of exterior foundation surfaces.",
      attachments:
        "1. As-built geodetic survey of foundation.\n2. Concrete quality passports and 7-day cube compression test report.",
    },
    "doc-aosr-002": {
      objectName: "Nomad Residence Residential Complex, Block A (16 floors)",
      objectAddress:
        "Astana, Yesil District, Syganak St. & Turan Ave. intersection, Plot 14",
      city: "Astana",
      workName: "Torch-on roll waterproofing of basement exterior walls",
      workDescription:
        "Installed two-layer torch-on roll waterproofing on exterior basement walls from elevation -2.400 m to -0.150 m with preliminary bitumen primer coating.",
      materials:
        "TechnoNICOL No. 01 bitumen primer (Passport No. 512-P); Technoelast EPP 4.0 mm in 2 layers (ST RK 1601-2006, Certificate No. KZ.7500441).",
      normativeCompliance:
        "Complies with architectural/structural drawings AR-04, KZh-05 and SN RK 3.02-29-2012, SP RK 3.02-129-2012, GOST 32805-2014.",
      nextWorkPermission:
        "Installation of XPS thermal insulation, dimpled drainage membrane, and excavation backfilling are permitted.",
      attachments:
        "1. Conformity certificates for waterproofing materials.\n2. As-built waterproofing layout.",
    },
    "doc-str-003": {
      objectName: "Alatau Tower Business Center, Building 2",
      objectAddress: "Almaty, Bostandyk District, 77/8 Al-Farabi Ave.",
      city: "Almaty",
      workName:
        "Reinforcement and concreting of monolithic 3rd-floor columns",
      workDescription:
        "Submitted 24 load-bearing monolithic RC columns (600×600 mm) on 3rd floor along axes 1–6 / A–G for intermediate acceptance. Verified verticality and concrete strength via non-destructive testing.",
      materials:
        "Heavyweight concrete B35 F150 W6 (GOST 26633-2015); A500S Ø25 mm and Ø10 mm rebar (GOST 34028-2016).",
      normativeCompliance:
        "Complies with structural drawing KZh-18 and SP RK 5.03-107-2013, SN RK 2.03-30-2017 (Seismic Zone Construction).",
      nextWorkPermission:
        "Critical structures are accepted. Formwork erection and reinforcement of the floor slab at elevation +10.800 m are permitted.",
      attachments:
        "1. As-built geodetic column survey.\n2. Laboratory concrete strength test report.",
    },
    "doc-geo-004": {
      objectName:
        "General Secondary School for 1,200 Students (Comfortable School)",
      objectAddress: "Astana, Nura District, Urker Residential Area, Plot 42",
      city: "Astana",
      workName:
        "Setting-out and monumentation of main building axes and primary benchmark",
      workDescription:
        "Set out and fixed principal building grid axes A, Zh, 1, 18 on site and transferred absolute elevation benchmark from the State Geodetic Network.",
      materials:
        "Leica TS07 electronic total station (Calibration No. KZ-04-2026-1182); steel benchmark monuments set in concrete pedestals.",
      normativeCompliance:
        "Executed in accordance with Geodetic Work Plan and SP RK 1.03-102-2014 'Geodetic Works in Construction'.",
      nextWorkPermission:
        "Geodetic setting-out network is accepted. Excavation earthworks are permitted to commence.",
      attachments: "1. Axis fixation diagram and coordinate catalog.",
    },
  },
};

const INITIAL_BY_ID = new Map(
  INITIAL_MOCK_DOCUMENTS.map((d) => [d.id, d])
);

/**
 * Returns localized display text for an untouched default demo document field,
 * while always preserving any user-edited custom content.
 */
export function getLocalizedDocDisplay(
  doc: ConstructionDocument,
  language: AppLanguage
): ConstructionDocument {
  if (language === "ru") return doc;

  const original = INITIAL_BY_ID.get(doc.id);
  const tr = DEMO_TRANSLATIONS[language][doc.id];
  if (!original || !tr) return doc;

  return {
    ...doc,
    objectName:
      doc.objectName === original.objectName ? tr.objectName : doc.objectName,
    objectAddress:
      doc.objectAddress === original.objectAddress
        ? tr.objectAddress
        : doc.objectAddress,
    city: doc.city === original.city ? tr.city : doc.city,
    workName: doc.workName === original.workName ? tr.workName : doc.workName,
    workDescription:
      doc.workDescription === original.workDescription
        ? tr.workDescription
        : doc.workDescription,
    materials:
      doc.materials === original.materials ? tr.materials : doc.materials,
    normativeCompliance:
      doc.normativeCompliance === original.normativeCompliance
        ? tr.normativeCompliance
        : doc.normativeCompliance,
    nextWorkPermission:
      doc.nextWorkPermission === original.nextWorkPermission
        ? tr.nextWorkPermission
        : doc.nextWorkPermission,
    attachments:
      doc.attachments === original.attachments
        ? tr.attachments
        : doc.attachments,
  };
}
