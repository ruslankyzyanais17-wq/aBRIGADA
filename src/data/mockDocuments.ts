import { ConstructionDocument, Participant, ParticipantRole } from "@/types/document";
import { DEFAULT_FOLDER_IDS } from "./defaultFolders";

export function createDefaultParticipants(): Record<ParticipantRole, Participant> {
  return {
    customer: {
      role: "customer",
      roleLabel: "Заказчик",
      fullName: "Сагындыков Ерлан Болатович",
      position: "Руководитель проекта",
      organization: "ТОО «Qazaq Stroy Development»",
      signatureDataUrl: null,
      edsSigned: false,
      edsSignedAt: null,
      edsCertificateId: null,
    },
    contractor: {
      role: "contractor",
      roleLabel: "Подрядчик (Генподрядчик)",
      fullName: "Ахметов Нурлан Серикович",
      position: "Начальник участка / Производитель работ",
      organization: "ТОО «Астана-Монолит Строй»",
      signatureDataUrl: null,
      edsSigned: false,
      edsSignedAt: null,
      edsCertificateId: null,
    },
    techSupervision: {
      role: "techSupervision",
      roleLabel: "Технический надзор",
      fullName: "Искаков Даурен Кайратович",
      position: "Аттестованный эксперт технадзора (атт. № 01482)",
      organization: "ТОО «КазТехНадзор Эксперт»",
      signatureDataUrl: null,
      edsSigned: false,
      edsSignedAt: null,
      edsCertificateId: null,
    },
    authorSupervision: {
      role: "authorSupervision",
      roleLabel: "Авторский надзор",
      fullName: "Ким Елена Владимировна",
      position: "Главный инженер проекта (ГИП)",
      organization: "ТОО «ПИ КазГражданПроект»",
      signatureDataUrl: null,
      edsSigned: false,
      edsSignedAt: null,
      edsCertificateId: null,
    },
  };
}

export const INITIAL_MOCK_DOCUMENTS: ConstructionDocument[] = [
  {
    id: "doc-aosr-001",
    folderId: DEFAULT_FOLDER_IDS.aosr,
    number: "АОСР-2026-014",
    templateId: "aosr",
    objectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    objectAddress: "г. Астана, район Есиль, пересечение ул. Сыганак и пр. Туран, уч. 14",
    city: "г. Астана",
    date: "2026-12-10",
    workStartDate: "2026-12-03",
    workEndDate: "2026-12-10",
    workName: "Устройство монолитного железобетонного фундамента в осях А–Д / 1–8",
    workDescription:
      "Выполнено устройство монолитного железобетонного фундамента на проектной отметке подошвы -2,400 м. Подготовлено и уплотнено щебеночное основание, выполнена подбетонка толщиной 100 мм (В7,5), смонтирована опалубка, уложена и провибрирована бетонная смесь В25 F150 W6.",
    materials:
      "Бетон товарный БСТ В25 П4 F150 W6 (ТОО «Астана-Бетон», паспорт качества № 418-Б, СТ РК 2463-2014); Арматура А500С Ø16 мм по ГОСТ 34028-2016 (сертификат № 112-М).",
    normativeCompliance:
      "Работы выполнены в соответствии с рабочей документацией КЖ-1 ÷ КЖ-12 и требованиями СН РК 1.03-00-2022, СН РК 5.03-07-2013, СП РК 5.03-107-2013, СП РК 5.01-101-2013, ГОСТ 26633-2015.",
    nextWorkPermission:
      "Разрешается демонтаж опалубки по достижении 70% прочности бетона и выполнение вертикальной гидроизоляции наружных поверхностей фундамента.",
    attachments:
      "1. Исполнительная геодезическая схема фундамента.\n2. Паспорта качества на бетон и протокол испытаний кубов (7 сут.).",
    copiesCount: 4,
    status: "signed",
    participants: {
      customer: {
        ...createDefaultParticipants().customer,
        edsSigned: true,
        edsSignedAt: "2026-12-10 16:40",
        edsCertificateId: "NCA-KZ-840219300112",
      },
      contractor: {
        ...createDefaultParticipants().contractor,
        edsSigned: true,
        edsSignedAt: "2026-12-10 15:12",
        edsCertificateId: "NCA-KZ-881104350491",
      },
      techSupervision: {
        ...createDefaultParticipants().techSupervision,
        edsSigned: true,
        edsSignedAt: "2026-12-10 17:05",
        edsCertificateId: "NCA-KZ-790521301874",
      },
      authorSupervision: {
        ...createDefaultParticipants().authorSupervision,
        edsSigned: true,
        edsSignedAt: "2026-12-10 17:32",
        edsCertificateId: "NCA-KZ-850915400623",
      },
    },
    createdAt: "2026-12-10T10:15:00.000Z",
    updatedAt: "2026-12-10T12:32:00.000Z",
  },
  {
    id: "doc-aosr-002",
    folderId: DEFAULT_FOLDER_IDS.aosr,
    number: "АОСР-2026-019",
    templateId: "aosr",
    objectName: "ЖК «Nomad Residence», Блок А (16 этажей)",
    objectAddress: "г. Астана, район Есиль, пересечение ул. Сыганак и пр. Туран, уч. 14",
    city: "г. Астана",
    date: "2026-12-14",
    workStartDate: "2026-12-11",
    workEndDate: "2026-12-14",
    workName: "Устройство оклеечной рулонной гидроизоляции стен подвала",
    workDescription:
      "Выполнено устройство двухслойной рулонной наплавляемой гидроизоляции наружных стен подвала от отм. -2,400 м до отм. -0,150 м с предварительным огрунтованием битумным праймером.",
    materials:
      "Праймер битумный ТехноНИКОЛЬ № 01 (паспорт № 512-П); Техноэласт ЭПП 4,0 мм в 2 слоя (СТ РК 1601-2006, сертификат № KZ.7500441).",
    normativeCompliance:
      "Соответствует рабочим чертежам АР-04, КЖ-05 и нормам СН РК 3.02-29-2012, СП РК 3.02-129-2012, ГОСТ 32805-2014.",
    nextWorkPermission:
      "Разрешается монтаж утеплителя ЭППС, профилированной мембраны и обратная засыпка пазух котлована.",
    attachments:
      "1. Сертификаты соответствия на гидроизоляционные материалы.\n2. Исполнительная схема гидроизоляции.",
    copiesCount: 4,
    status: "review",
    participants: {
      ...createDefaultParticipants(),
      contractor: {
        ...createDefaultParticipants().contractor,
        edsSigned: true,
        edsSignedAt: "2026-12-14 14:22",
        edsCertificateId: "NCA-KZ-881104350491",
      },
    },
    createdAt: "2026-12-14T08:00:00.000Z",
    updatedAt: "2026-12-14T09:22:00.000Z",
  },
  {
    id: "doc-str-003",
    folderId: DEFAULT_FOLDER_IDS.structures,
    number: "АППОК-2026-007",
    templateId: "structures",
    objectName: "Бизнес-центр «Alatau Tower», корпус 2",
    objectAddress: "г. Алматы, Бостандыкский район, пр. Аль-Фараби, 77/8",
    city: "г. Алматы",
    date: "2026-12-15",
    workStartDate: "2026-12-08",
    workEndDate: "2026-12-15",
    workName: "Армирование и бетонирование монолитных колонн 3-го этажа",
    workDescription:
      "Предъявлены к промежуточной приемке несущие монолитные железобетонные колонны 3-го этажа сечением 600×600 мм (24 шт.) в осях 1–6 / А–Г. Проведена проверка вертикальности и прочности бетона неразрушающим методом.",
    materials:
      "Бетон тяжелый В35 F150 W6 (ГОСТ 26633-2015); Арматура А500С Ø25 мм и Ø10 мм (ГОСТ 34028-2016).",
    normativeCompliance:
      "Соответствует проекту КЖ-18 и требованиям СП РК 5.03-107-2013, СН РК 2.03-30-2017 (строительство в сейсмических зонах).",
    nextWorkPermission:
      "Ответственные конструкции приняты. Разрешается монтаж опалубки и армирование плиты перекрытия на отм. +10,800 м.",
    attachments:
      "1. Исполнительная геодезическая съемка колонн.\n2. Протокол лабораторных испытаний бетона на прочность.",
    copiesCount: 4,
    status: "review",
    participants: createDefaultParticipants(),
    createdAt: "2026-12-15T09:30:00.000Z",
    updatedAt: "2026-12-15T11:10:00.000Z",
  },
  {
    id: "doc-geo-004",
    folderId: DEFAULT_FOLDER_IDS.geodesy,
    number: "ГРО-2026-003",
    templateId: "geodesy",
    objectName: "Общеобразовательная школа на 1200 мест (Комфортная школа)",
    objectAddress: "г. Астана, район Нура, жилой массив Уркер, уч. 42",
    city: "г. Астана",
    date: "2026-12-16",
    workStartDate: "2026-12-15",
    workEndDate: "2026-12-16",
    workName: "Вынос и закрепление главных осей здания и исходного репера",
    workDescription:
      "Вынесены в натуру и закреплены на местности главные оси здания А, Ж, 1, 18, передана абсолютная высотная отметка от репера ГГС.",
    materials:
      "Тахеометр электронный Leica TS07 (поверка № KZ-04-2026-1182); металлические реперные знаки в бетонных тумбах.",
    normativeCompliance:
      "Выполнено в соответствии с ППГР и СП РК 1.03-102-2014 «Геодезические работы в строительстве».",
    nextWorkPermission:
      "Разбивочная основа принята. Разрешается начало земляных работ по разработке котлована.",
    attachments: "1. Схема закрепления осей и каталог координат.",
    copiesCount: 3,
    status: "draft",
    participants: createDefaultParticipants(),
    createdAt: "2026-12-16T07:00:00.000Z",
    updatedAt: "2026-12-16T07:00:00.000Z",
  },
];
