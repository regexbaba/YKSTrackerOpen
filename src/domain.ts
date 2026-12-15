import translations from "./en.json";
import raw from "./topics.json";
export const topics = raw.map((t) => {
  const total = t.counts.reduce((a, b) => a + b);
  const pct = Math.round((t.counts.filter(Boolean).length * 1000) / 9) / 10;
  const weight = t.counts.reduce((a, b, i) => a + b * (i + 1), 0) / 45;
  return {
    ...t,
    en: (translations as Record<string, string>)[t.name] || t.name,
    id: [t.exam, t.subject, t.name].join("/"),
    total,
    pct,
    weight,
    priority: pct >= 75 ? 0 : pct >= 40 ? 1 : 2,
  };
});
export type Topic = (typeof topics)[number];
export function sourceFor(t: Topic, year: number) {
  if (t.exam === "TYT") {
    if (t.subject === "Coğrafya") return sources[4];
    if (t.subject === "Kimya" && year === 2025) return sources[6];
    return sources[2];
  }
  if (
    t.subject === "Coğrafya" ||
    (t.subject === "Edebiyat" && year !== 2026) ||
    (t.subject === "Din Kültürü" && year === 2021)
  )
    return sources[5];
  return sources[3];
}
export const byId = Object.fromEntries(topics.map((t) => [t.id, t]));
export function day(delta = 0) {
  const date = new Date();
  date.setDate(date.getDate() + delta);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return (
    date.getFullYear() +
    "-" +
    month +
    "-" +
    String(date.getDate()).padStart(2, "0")
  );
}
export const gap = (a: string, b: string) =>
  Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
export type Mock = {
  exam: string;
  date: string;
  right: number;
  wrong: number;
  size: number;
};
export const net = (m: Mock) => m.right - m.wrong / 4;
export type State = {
  tasks: Record<string, { text: string; done: boolean }[]>;
  videos: Record<string, { id: string; title: string }[]>;
  positions: Record<string, number>;
  partial: Record<string, number>;
  done: Record<string, string>;
  notes: Record<string, string>;
  review: Record<string, number>;
  mocks: Mock[];
  mistakes: { id: string; text: string }[];
  history: { q: string; a: string }[];
  track: number;
  goals: number[];
  activity: Record<string, number[]>;
  targets: number[];
  weighted: boolean;
};
export const initial: State = {
  tasks: {},
  videos: {},
  positions: {},
  partial: {},
  done: {},
  notes: {},
  review: {},
  mocks: [],
  mistakes: [],
  history: [],
  track: 0,
  goals: [3, 50, 60, 15, 300, 360],
  activity: {},
  targets: [90, 65],
  weighted: false,
};
export function log(s: State, a = 0, b = 0, c = 0) {
  const date = day(),
    old = s.activity[date] || [0, 0, 0];
  return {
    ...s.activity,
    [date]: [a, b, c].map((n, i) => Math.max(0, old[i] + n)),
  };
}
export const intervals = [1, 3, 7, 14, 30];
export function due(s: State, id: string, today = day()) {
  const wait = intervals[s.review[id] || 0];
  return wait === undefined ? Infinity : wait - gap(today, s.done[id]);
}
export const exams = ["TYT", "AYT"];
export function relevant(t: Topic, track: number) {
  if (!track || t.exam === "TYT") return true;
  const math = ["Matematik", "Geometri"].includes(t.subject);
  const science = ["Fizik", "Kimya", "Biyoloji"].includes(t.subject);
  return track === 1
    ? math || science
    : track === 2
      ? !science && !["Din Kültürü", "Felsefe Grubu"].includes(t.subject)
      : track === 3
        ? !science && !math
        : false;
}
export const english: Record<string, string> = {
  Türkçe: "Turkish",
  Matematik: "Mathematics",
  Geometri: "Geometry",
  Fizik: "Physics",
  Kimya: "Chemistry",
  Biyoloji: "Biology",
  Tarih: "History",
  Coğrafya: "Geography",
  Felsefe: "Philosophy",
  "Din Kültürü": "Religion",
  Edebiyat: "Literature",
  "Felsefe Grubu": "Philosophy group",
};
export const sources = [
  "https://www.osym.gov.tr/yks-19-20-haziran-2027de-yapilacak",
  "https://ttkb.meb.gov.tr/meb_iys_dosyalar/2025_11/26164023_2026_yks.pdf",
  "https://www.derecerehberim.com/tyt-konulari",
  "https://www.derecerehberim.com/ayt-konulari",
  "https://www.rehberimsensin.com/tyt-konulari-ve-soru-dagilimlari",
  "https://www.rehberimsensin.com/ayt-konulari-ve-soru-dagilimlari",
  "https://yks360.com.tr/cikmis-sorular-konu-dagilimi/tyt/kimya/",
  mebBook(),
];
// MEB OGM "Çıkmış Sorular - TYT - 2018-2026" (MEBİ video solutions).
// Same ÖSYM questions already counted in topics.json: used only for
// verification and as a practice link, never added to counts.
export function mebBook() {
  return "https://ogmmateryal.eba.gov.tr/ogm-test/book/6aba4cb35748c605dd7ff053";
}
export const hasMebBook = (t: { exam: string; subject: string }) =>
  t.exam === "TYT" && t.subject !== "Din Kültürü";

export function progress(s: State, id: string) {
  return s.done[id] ? 100 : s.partial[id] || 0;
}
export function updateTopic(
  s: State,
  id: string,
  value: number,
  note?: string,
): Partial<State> {
  const done = { ...s.done },
    partial = { ...s.partial },
    review = { ...s.review };
  const before = done[id],
    today = day();
  const delta: Partial<State> = { done, partial, review };
  if (note !== undefined) delta.notes = { ...s.notes, [id]: note };
  if (value === 100) {
    if (!before) {
      done[id] = today;
      delta.activity = log(s, 1);
    }
  } else {
    if (before === today) delta.activity = log(s, -1);
    delete done[id];
    delete review[id];
    if (value) partial[id] = value;
    else delete partial[id];
  }
  return delta;
}
