import {
  useEffectEvent,
  useDeferredValue,
  useState,
  useEffect,
  memo,
  useMemo,
  lazy,
  Suspense,
} from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  BookOpen,
  CheckCheck,
  ChartNoAxesCombined,
  NotebookPen,
  Timer,
  Settings,
  Sparkles,
  GraduationCap,
  Sun,
  Moon,
  Menu,
  X,
  ArrowRight,
  RotateCcw,
  Languages,
  Flame,
  CalendarDays,
  Target,
  Clock,
  Check,
  Plus,
  Brain,
  Atom,
  Shapes,
  Calculator,
  Leaf,
  FlaskConical,
  Globe,
  Layers,
  History,
  Star,
  ClipboardList,
  BookMarked,
  Play,
  Pause,
  LogIn,
  LogOut,
  Download,
  Edit3,
} from "lucide-react";
import { Account, db, useAccount, useStudy } from "./account";
import { Avatar, ProfileSettings, profileOf } from "./Profile";
import {
  topics,
  day,
  gap,
  log,
  byId,
  exams,
  net,
  due,
  english,
  relevant,
  progress,
  updateTopic,
  sources,
  sourceFor,
  mebBook,
  hasMebBook,
  type Topic,
  type Mock,
} from "./domain";
import { Landscape as Illustration } from "./Landscape";

import { Solution } from "./Solution";
const Daily = lazy(() => import("./Daily").then((m) => ({ default: m.Daily })));
const subjects = Object.keys(english);
const subjectIcons = [
  BookOpen,
  Calculator,
  Shapes,
  Atom,
  FlaskConical,
  Leaf,
  History,
  Globe,
  Brain,
  Star,
  BookMarked,
  Brain,
];
const Lesson = lazy(() => import("./Lesson"));
const Teacher = lazy(() => import("./Teacher"));
const Landscape = memo(Illustration);

import "./style.css";
const pad = (n: number) => String(n).padStart(2, "0");
const secondsLeft = (end: number) =>
  Math.max(0, Math.ceil((end - Date.now()) / 1000));
function PomodoroClock({ end, paused }: { end: number; paused: number }) {
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!end) return;
    const interval = setInterval(() => refresh((n) => n + 1), 1000);
    return () => clearInterval(interval);
  }, [end]);
  const seconds = end ? secondsLeft(end) : paused;
  return (
    <>
      {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
    </>
  );
}
function Countdown({ l }: { l: (tr: string, en: string) => string }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const duration = Math.max(
    0,
    Math.floor((Date.parse("2027-06-19T10:15:00+03:00") - now) / 1000),
  );
  return (
    <div className="countdown">
      {[
        Math.floor(duration / 86400),
        Math.floor(duration / 3600) % 24,
        Math.floor(duration / 60) % 60,
        duration % 60,
      ].map((n, i) => (
        <div key={i}>
          {pad(n)}
          <small>
            {
              [
                l("Gün", "Days"),
                l("Saat", "Hours"),
                l("Dakika", "Minutes"),
                l("Saniye", "Seconds"),
              ][i]
            }
          </small>
        </div>
      ))}
    </div>
  );
}
function Root() {
  const a = useAccount();
  return a.ready ? (
    <App key={a.user?.id || "guest"} {...a} />
  ) : (
    <p>YKSTracker…</p>
  );
}
function App({ user, recover, reset }: ReturnType<typeof useAccount>) {
  const { s, save, status } = useStudy(user?.id);
  const [en, lang] = useState(localStorage.lang === "en"),
    [dark, theme] = useState(localStorage.theme !== "light");
  const l = (a: string, b: string) => (en ? b : a),
    sub = (a: string) => (en ? english[a] || a : a);
  useEffect(() => {
    document.documentElement.lang = localStorage.lang = l("tr", "en");
    document.documentElement.classList.toggle("dark", dark);
    localStorage.theme = dark ? "dark" : "light";
  }, [dark, en]);
  const [page, setPage] = useState(0),
    [modal, open] = useState(""),
    [menu, toggle] = useState(false),
    [exam, setExam] = useState("TYT"),
    [subject, filter] = useState(""),
    [sort, order] = useState(0),
    [query, search] = useState(""),
    [level, choose] = useState(-1),
    [selected, pick] = useState<Topic>(topics[0]),
    [undo, notify] = useState(""),
    [inProgress, setInProgress] = useState(false),
    [remaining, time] = useState(1500),
    [end, run] = useState(0),
    [rest, pause] = useState(false);
  const [adminStats, setStats] = useState<{
    accounts: number;
    students: number;
    calls: number;
  } | null>(null);
  useEffect(() => {
    if (!user || !db) return;
    let active = true;
    db.rpc("dashboard_stats").then(({ data, error }) => {
      if (active) setStats(error ? null : data);
    });
    return () => {
      active = false;
    };
  }, [user?.id, page === 9]);
  const logout = () => {
    if (
      window.confirm(
        l(
          "Çıkış yapmak istediğine emin misin?",
          "Are you sure you want to log out?",
        ),
      )
    ) {
      void db?.auth.signOut();
    }
  };
  const [lessonTopic, setLessonTopic] = useState<Topic>();
  const go = (i: number, e = exam) => {
    setLessonTopic(undefined);
    setPage(i);
    toggle(false);
    open("");
    setExam(s.track === 4 ? "TYT" : e);
    setInProgress(false);
    filter("");
    search("");
    choose(-1);
    window.scrollTo(0, 0);
  };
  const close = () => {
    open("");
    reset(false);
  };
  const finishSession = useEffectEvent(() => {
    if (!rest) save({ activity: log(s, 0, 0, 25) });
    pause(!rest);
    time(rest ? 1500 : 300);
    run(0);
    if (!modal) open("timer");
  });
  useEffect(() => {
    if (!end) return;
    const id = setTimeout(finishSession, Math.max(0, end - Date.now()));
    return () => clearTimeout(id);
  }, [end]);
  useEffect(() => {
    const id = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(id);
  }, [undo]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        toggle(false);
        close();
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const icons = [
    LayoutDashboard,
    BookOpen,
    CheckCheck,
    Brain,
    ClipboardList,
    NotebookPen,
    ChartNoAxesCombined,
    Sparkles,
    Timer,
    Settings,
    CalendarDays,
  ];
  const titles = [
    l("Genel Bakış", "Overview"),
    l("Çalışma Planı", "Study Plan"),
    l("Tamamlananlar", "Completed"),
    l("Tekrarlar", "Reviews"),
    l("Denemeler", "Mock Exams"),
    l("Yanlış Defteri", "Mistake Log"),
    l("İstatistikler", "Statistics"),
    l("Yapay Zekâ", "AI Tutor"),
    "Pomodoro",
    l("Ayarlar", "Settings"),
    l("Günlük Plan", "Daily Plan"),
  ];
  const tracks = [
    l("Tüm alanlar", "All tracks"),
    l("Sayısal", "Science"),
    l("Eşit Ağırlık", "Balanced"),
    l("Sözel", "Humanities"),
    l("Dil", "Languages"),
  ];
  const levels = [l("Yüksek", "High"), l("Orta", "Medium"), l("Düşük", "Low")];
  const all = l("Tüm dersler", "All subjects"),
    done = l("Tamamlandı", "Completed"),
    today = day();
  const pool = useMemo(
    () => topics.filter((t) => relevant(t, s.track)),
    [s.track],
  );
  const allowedExams = s.track === 4 ? ["TYT"] : exams;
  const mistakeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of s.mistakes) counts.set(m.id, (counts.get(m.id) || 0) + 1);
    return counts;
  }, [s.mistakes]);
  const errors = (t: Topic) => mistakeCounts.get(t.id) || 0;
  const score = (t: Topic) =>
    (s.weighted ? t.weight : t.total / 9) * t.pct + errors(t) * 100;
  const ranked = useMemo(
    () => pool.filter((t) => !s.done[t.id]).sort((a, b) => score(b) - score(a)),
    [pool, s.done, s.weighted, mistakeCounts],
  );
  const reviews = useMemo(
    () => pool.filter((t) => s.done[t.id] && due(s, t.id, today) <= 0),
    [pool, s.done, s.review, today],
  );
  const stages = [
    l("Başlamadım", "Not started"),
    l("Yarıdan az", "Less than half"),
    l("Yarı", "Halfway"),
    l("Yarıdan fazla", "More than half"),
    done,
  ];
  const units = [
    l("Konu", "Topics"),
    l("Soru", "Questions"),
    l("Dakika", "Minutes"),
  ];
  const activity = (i: number) => s.activity[day(i)] || [0, 0, 0],
    week = (new Date().getDay() + 6) % 7;
  const streak = useMemo(() => {
    let streak = 0;
    for (
      let j = activity(0).some(Boolean) ? 0 : -1;
      activity(j).some(Boolean);
      j--
    )
      streak++;
    return streak;
  }, [today, s.activity]);
  const stats = (list: Topic[]) => {
    const n = list.filter((t) => s.done[t.id]).length;
    const sum = list.reduce((sum, t) => sum + progress(s, t.id), 0);
    const p = list.length ? Math.round((sum * 10) / list.length) / 10 : 0;
    return { n, p };
  };
  function change(t: Topic, value: number, note?: string) {
    save(updateTopic(s, t.id, value, note));
    notify(value === 100 && !s.done[t.id] ? t.id : "");
    close();
  }
  function complete(t: Topic) {
    change(t, s.done[t.id] ? s.partial[t.id] || 0 : 100);
  }
  const [learn, setLearn] = useState(false);
  const inspect = (t: Topic) => {
    setLearn(false);
    pick(t);
    open("detail");
  };
  const clock = <PomodoroClock end={end} paused={remaining} />;
  const bar = (p: number) => (
    <div className="bar">
      <i style={{ width: Math.min(100, p) + "%" }} />
    </div>
  );
  const goalRows = (weekly = false) =>
    units.map((u, i) => {
      const n = weekly
        ? Array.from({ length: week + 1 }, (_, k) => activity(-k)[i]).reduce(
            (a, b) => a + b,
          )
        : activity(0)[i];
      const target = s.goals[i + (weekly ? 3 : 0)],
        I = [BookOpen, Target, Clock][i];
      return (
        <div className={"goal c" + i} key={u}>
          <div className="row">
            <I />
            {u}
            <span className="ml-auto">
              <b>{n}</b> / {target}
            </span>
          </div>
          {bar((n / target) * 100)}
        </div>
      );
    });
  const heading = (a: string, to: number) => (
    <div className="row between">
      <h2>{a}</h2>
      <button
        className="link"
        onClick={() =>
          go(to, to === 3 && reviews.length ? reviews[0].exam : exam)
        }
      >
        {l("Tümünü gör", "View all")}
        <ArrowRight />
      </button>
    </div>
  );
  const subjectList = useMemo(
    () => pool.filter((t) => t.exam === exam),
    [pool, exam],
  );
  const reviewSet = useMemo(() => new Set(reviews), [reviews]);
  const subjectProgress = useMemo(() => {
    const groups = new Map<string, Topic[]>();
    for (const t of subjectList) {
      const list = groups.get(t.subject);
      if (list) list.push(t);
      else groups.set(t.subject, [t]);
    }
    return Array.from(groups, ([name, items]) => ({ name, p: stats(items).p }));
  }, [subjectList, s.done, s.partial]);
  const searchQuery = useDeferredValue(query);
  const searchText = useMemo(
    () =>
      subjectList.map((t) =>
        (t.name + " " + t.en).toLocaleLowerCase(en ? "en" : "tr"),
      ),
    [subjectList, en],
  );
  const visible = useMemo(() => {
    if (page < 1 || page > 3) return [];
    const needle = searchQuery.trim().toLocaleLowerCase(en ? "en" : "tr");
    const list = subjectList.filter(
      (t, index) =>
        (page === 3 ? reviewSet.has(t) : !!s.done[t.id] === (page === 2)) &&
        (!subject || subject === t.subject) &&
        (!inProgress || !!s.partial[t.id]) &&
        (level === -1 || level === t.priority) &&
        (!needle || searchText[index].includes(needle)),
    );
    return list.sort((a, b) => {
      if (sort === 1) return b.total - a.total;
      if (sort === 2) return score(b) - score(a);
      if (sort === 3)
        return en
          ? a.en.localeCompare(b.en, "en")
          : a.name.localeCompare(b.name, "tr");
      return b.pct - a.pct || b.total - a.total;
    });
  }, [
    page,
    subjectList,
    reviewSet,
    s.done,
    s.partial,
    subject,
    inProgress,
    level,
    searchQuery,
    searchText,
    en,
    sort,
    mistakeCounts,
    s.weighted,
  ]);
  function row(t: Topic) {
    const k = subjects.indexOf(t.subject),
      I = subjectIcons[k];
    return (
      <div className={page === 3 ? "topic review" : "topic"} key={t.id}>
        <button className="topicName" onClick={() => inspect(t)}>
          <span className={"tile c" + (k % 5)}>
            <I />
          </span>
          <span>
            {l(t.name, t.en)}
            <small>
              {t.exam} · {sub(t.subject)}
              {s.notes[t.id]?.trim() && (
                <NotebookPen
                  className="hasNote"
                  aria-label={l("Not var", "Has notes")}
                />
              )}
            </small>
            {!s.done[t.id] && s.partial[t.id] > 0 && (
              <span className="partial">
                {stages[s.partial[t.id] / 25]} · {s.partial[t.id]}%
              </span>
            )}
          </span>
        </button>
        <span className="count">
          {t.total} {l("soru", "questions")}
        </span>
        <span className="prob">{en ? t.pct + "%" : "%" + t.pct}</span>
        <span className={"badge p" + t.priority}>{levels[t.priority]}</span>
        {page === 3 ? (
          <button
            className="link"
            onClick={() =>
              save({
                review: { ...s.review, [t.id]: (s.review[t.id] || 0) + 1 },
              })
            }
          >
            <Check />
            {l("Tekrar ettim", "Reviewed")}
          </button>
        ) : (
          <button
            className="box"
            title={
              s.done[t.id]
                ? l("Geri yükle", "Restore")
                : l("Tamamla", "Complete")
            }
            onClick={() => complete(t)}
          >
            {s.done[t.id] ? <RotateCcw /> : <Check />}
          </button>
        )}
      </div>
    );
  }
  // Rows capture the current study snapshot for completion and review actions.
  const rows = useMemo(() => visible.map(row), [visible, s, page, en, today]);
  const suggestion = ranked
    .slice(0, 5)
    .map((t) => t.id + " (" + errors(t) + l(" yanlış", " mistakes") + ")")
    .join(", ");
  const empty = <p>{l("Gösterilecek konu yok.", "No topics to show.")}</p>;
  const home = page === 0 && (
    <>
      <div className="hero">
        <Landscape />
        <div className="relative">
          <div className="row">
            <CalendarDays />{" "}
            {l("2027 YKS’ye kalan süre", "Time until YKS 2027")}
          </div>
          <Countdown l={l} />{" "}
          <button className="primary" onClick={() => go(1)}>
            {l("Çalışmaya başla", "Start studying")}
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className={s.track === 4 ? "stack" : "pair"}>
        {allowedExams.map((e, i) => {
          const list = pool.filter((t) => t.exam === e),
            { n, p } = stats(list),
            I = i ? Layers : BookOpen;
          return (
            <button
              key={e}
              className={"panel progress c" + (i ? 1 : 0)}
              onClick={() => go(1, e)}
            >
              <div>
                <div className="row">
                  <span className="tile">
                    <I />
                  </span>
                  <h2>
                    {e}
                    <span className="desktopLabel">
                      {" "}
                      {l("İlerlemesi", "Progress")}
                    </span>
                  </h2>
                </div>
                <p>
                  <strong>{n}</strong> / {list.length}{" "}
                  {l("konu tamamlandı", "topics completed")}
                </p>
                {bar(p)}
              </div>
              <div
                className="progressRing"
                style={{
                  background:
                    "conic-gradient(var(--color) " + p + "%,var(--tint) 0)",
                }}
              >
                <b>{en ? p + "%" : "%" + p}</b>
              </div>
            </button>
          );
        })}
      </div>
      <div className="bottom">
        <section>
          {heading(l("Öncelikli Konular", "Priority Topics"), 1)}
          {ranked.slice(0, 5).map(row)}
          {!ranked.length && empty}
        </section>
        <div className="stack">
          <section>
            <div className="row between">
              <h2>{l("Günlük Hedefler", "Daily Goals")}</h2>
              <button aria-label={titles[9]} onClick={() => go(9)}>
                <Edit3 />
              </button>
            </div>
            {goalRows()}
            <button className="soft" onClick={() => open("log")}>
              <Plus />
              {l("Çalışma ekle", "Log study")}
            </button>
          </section>
          <section>
            {heading(l("Tekrar zamanı", "Reviews due"), 3)}
            <p>
              {reviews.length} {units[0]}
            </p>
          </section>
        </div>
      </div>
    </>
  );
  const examSwitch = (
    <div className="tabs">
      {allowedExams.map((e) => (
        <button
          key={e}
          className={exam === e ? "active" : ""}
          onClick={() => go(page, e)}
        >
          {e}
        </button>
      ))}
    </div>
  );
  const planner = page >= 1 && page <= 3 && (
    <>
      <div className="row between planTools">
        {examSwitch}
        <select
          aria-label={l("Alan", "Track")}
          value={s.track}
          onChange={(e) => {
            const track = Number(e.target.value);
            save({ track });
            go(page, track === 4 ? "TYT" : exam);
          }}
        >
          {tracks.map((t, i) => (
            <option key={t} value={i}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <section>
        <div className="filters">
          <input
            value={query}
            placeholder={l("Konu ara…", "Search topics…")}
            onChange={(e) => search(e.target.value)}
          />
          <select value={subject} onChange={(e) => filter(e.target.value)}>
            <option value="">{all}</option>
            {subjectProgress.map(({ name: a, p }) => (
              <option key={a} value={a}>
                {sub(a)} · {p}%
              </option>
            ))}
          </select>
          <select value={level} onChange={(e) => choose(+e.target.value)}>
            <option value={-1}>{l("Tüm öncelikler", "All priorities")}</option>
            {levels.map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => order(+e.target.value)}>
            {[
              l("Olasılık ↓", "Frequency ↓"),
              l("Soru sayısı ↓", "Questions ↓"),
              l("Önerilen", "Suggested"),
              "A–Z",
            ].map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <p>
          {page === 1 && (
            <button
              className={"resume " + (inProgress ? "active" : "")}
              aria-pressed={inProgress}
              onClick={() => setInProgress(!inProgress)}
            >
              {l("Devam edenler", "In progress")}
            </button>
          )}
          {visible.length} {units[0]} ·{" "}
          {l(
            "2018–2026 toplam soru sayısı ve çıkma sıklığı",
            "2018–2026 question count and appearance rate",
          )}
        </p>
        {page === 1 && (
          <small className="hint">
            <Edit3 />
            {l(
              "İlerleme ve not eklemek için konu adına dokun.",
              "Tap a topic to record progress and notes.",
            )}
          </small>
        )}
        {visible.length ? rows : empty}
      </section>
    </>
  );
  const detail = modal === "detail" && (
    <>
      <p>
        {selected.exam} · {sub(selected.subject)} · {levels[selected.priority]}
      </p>
      <div className="bars">
        {selected.counts.map((v, i) => (
          <div key={i}>
            <b>{v}</b>
            <i style={{ height: (100 * v) / Math.max(...selected.counts) }} />
            <small>
              <a
                href={sourceFor(selected, 2018 + i)}
                target="_blank"
                rel="noreferrer"
                className="underline"
                title={l("Kaynak", "Source")}
              >
                {i + 2018}
              </a>
            </small>
          </div>
        ))}
      </div>
      <p>
        {selected.total} {units[1]} · {selected.counts.filter(Boolean).length}/9{" "}
        {l("yıl", "years")} · {selected.pct}%
      </p>
      <small>
        {l(
          "Geçmiş sıklık, sınav tahmini değildir. Kaynaklar Ayarlar bölümünde.",
          "Historical frequency only. See Settings for sources.",
        )}
      </small>
      {hasMebBook(selected) && (
        <a
          className="block link mt-4"
          href={mebBook()}
          target="_blank"
          rel="noreferrer"
        >
          {l(
            "MEB çıkmış sorular · MEBİ video çözümlü",
            "MEB past questions · MEBİ video solutions",
          )}
        </a>
      )}
      <details
        className="lessonBox"
        onToggle={(e) => {
          if (!e.currentTarget.open) setLearn(false);
          else setLearn(true);
        }}
      >
        <summary>
          {l("Konu anlatımı ve videolar", "Lessons and videos")}
        </summary>
        {learn && (
          <Suspense fallback="…">
            <Lesson
              key={selected.id}
              topic={selected}
              explain={() => {
                go(7);
                setLessonTopic(selected);
              }}
              s={s}
              save={save}
              l={l}
            />
          </Suspense>
        )}
      </details>
      {s.done[selected.id] && (
        <p>
          {done} · {s.done[selected.id]} ·{" "}
          {due(s, selected.id) === Infinity
            ? "✓"
            : Math.max(0, due(s, selected.id)) +
              " " +
              l("gün sonra tekrar", "days until review")}
        </p>
      )}
      <form
        key={selected.id}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          change(
            selected,
            Number(form.get("stage")),
            String(form.get("note") || ""),
          );
        }}
      >
        <fieldset className="stages">
          <legend>{l("Konu ilerlemesi", "Topic progress")}</legend>
          {stages.map((label, i) => (
            <label key={i}>
              <input
                type="radio"
                name="stage"
                value={i * 25}
                defaultChecked={progress(s, selected.id) === i * 25}
              />
              <span>
                <b>{i * 25}%</b>
                {label}
              </span>
            </label>
          ))}
        </fieldset>
        <textarea
          name="note"
          placeholder={l("Konu notların", "Topic notes")}
          defaultValue={s.notes[selected.id]}
        />
        <button className="primary">
          {l("İlerlemeyi ve notu kaydet", "Save progress and note")}
        </button>
      </form>
    </>
  );

  const list = s.mocks
    .filter((m) => m.exam === exam)
    .sort((a, b) => a.date.localeCompare(b.date));
  const size = exam === "TYT" ? 120 : s.track === 0 ? 160 : 80;
  const mocks = page === 4 && (
    <>
      {examSwitch}
      <section>
        <h2>{l("Yeni deneme", "New mock")}</h2>
        <form
          key={exam}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form),
              m: Mock = {
                exam,
                date: String(f.get("date")),
                size: Number(f.get("size")),
                right: Number(f.get("right")),
                wrong: Number(f.get("wrong")),
              };
            if (m.right + m.wrong > m.size) {
              alert(
                l("Toplam soru sayısını kontrol et.", "Check question count."),
              );
              return;
            }
            save({ mocks: [...s.mocks, m] });
            form.reset();
          }}
        >
          <div className="fields">
            <label>
              {l("Tarih", "Date")}
              <input
                name="date"
                required
                type="date"
                defaultValue={today}
                max={today}
              />
            </label>
            {["size", "right", "wrong"].map((v, i) => (
              <label key={v}>
                {
                  [
                    l("Soru sayısı", "Total"),
                    l("Doğru", "Correct"),
                    l("Yanlış", "Wrong"),
                  ][i]
                }
                <input
                  type="number"
                  key={exam}
                  name={v}
                  required
                  min={i ? 0 : 1}
                  max={exam === "TYT" ? 120 : 160}
                  defaultValue={i ? 0 : size}
                />
              </label>
            ))}
          </div>
          <button className="primary">{l("Kaydet", "Save")}</button>
        </form>
      </section>
      <section>
        <h2>{l("Net gelişimi", "Score trend")}</h2>
        <p>
          {l("Hedef", "Target")} {s.targets[exams.indexOf(exam)]} ·{" "}
          {l("Kalan", "Gap")}{" "}
          {Math.max(
            0,
            s.targets[exams.indexOf(exam)] -
              (list.length ? net(list.at(-1)!) : 0),
          )}
        </p>
        {list.length > 0 && (
          <div className="bars">
            {list.map((m, i) => (
              <div key={i}>
                <b>{net(m)}</b>
                <i style={{ height: Math.max(1, net(m)) }} />
                <small>{m.date.slice(5)}</small>
              </div>
            ))}
          </div>
        )}
        {[...list].reverse().map((m, i) => (
          <div key={i} className="entry">
            {m.date} · {m.right} ✓ · {m.wrong} ✕ · {m.size - m.right - m.wrong}{" "}
            {l("boş", "blank")} <b>{net(m)} net</b>
            <button
              aria-label={l("Sil", "Delete")}
              onClick={() => save({ mocks: s.mocks.filter((a) => a !== m) })}
            >
              <X />
            </button>
          </div>
        ))}
      </section>
    </>
  );
  const mistakes = page === 5 && (
    <>
      <section>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form);
            save({
              mistakes: [
                { id: String(f.get("id")), text: String(f.get("text")) },
                ...s.mistakes,
              ],
            });
            form.reset();
          }}
        >
          <select name="id">
            {pool.map((t) => (
              <option key={t.id} value={t.id}>
                {t.exam} · {sub(t.subject)} · {l(t.name, t.en)}
              </option>
            ))}
          </select>
          <textarea
            required
            name="text"
            placeholder={l("Soruyu ve hatanı yaz", "Describe your mistake")}
          />
          <button className="primary">
            <Plus />
            {l("Ekle", "Add")}
          </button>
        </form>
      </section>
      {s.mistakes
        .filter((m) => pool.includes(byId[m.id]))
        .map((m, i) => (
          <section key={i}>
            <div className="row between">
              <button onClick={() => inspect(byId[m.id])}>
                {l(
                  m.id,
                  byId[m.id].exam +
                    " · " +
                    sub(byId[m.id].subject) +
                    " · " +
                    byId[m.id].en,
                )}
              </button>
              <button
                aria-label={l("Sil", "Delete")}
                onClick={() =>
                  save({ mistakes: s.mistakes.filter((a) => a !== m) })
                }
              >
                <X />
              </button>
            </div>
            <Solution text={m.text} />
          </section>
        ))}
    </>
  );
  const statistics = page === 6 && (
    <>
      <section>
        <h2>
          {l("Çalışma takvimi", "Activity calendar")} · {streak}{" "}
          {l("gün seri", "day streak")}
        </h2>
        <div className="heat">
          {Array.from({ length: 98 }, (_, i) => {
            const date = day(i - 97),
              v = s.activity[date] || [0, 0, 0];
            return (
              <span
                key={i}
                title={
                  date + " · " + v.map((a, j) => a + " " + units[j]).join(" · ")
                }
                style={
                  v.some(Boolean)
                    ? {
                        background: "var(--accent)",
                        opacity: Math.min(
                          1,
                          0.4 + v[0] * 0.15 + v[1] / 100 + v[2] / 120,
                        ),
                      }
                    : {}
                }
              />
            );
          })}
        </div>
        <small>
          {day(-97)} — {today}
        </small>
      </section>
      <section>
        <h2>{l("Haftalık hedefler", "Weekly goals")}</h2>
        {goalRows(true)}
      </section>
      <section>
        <h2>{l("En sık hata yapılan konular", "Most frequent mistakes")}</h2>
        {pool
          .filter(errors)
          .sort((a, b) => errors(b) - errors(a))
          .slice(0, 5)
          .map((t) => (
            <button key={t.id} className="entry" onClick={() => inspect(t)}>
              {l(t.id, t.exam + " · " + sub(t.subject) + " · " + t.en)} ·{" "}
              {errors(t)}
            </button>
          ))}
        {!pool.some(errors) && empty}
      </section>
      <div className={s.track === 4 ? "stack" : "pair"}>
        {allowedExams.map((e) => (
          <section key={e}>
            <h2>{e}</h2>
            {[
              ...new Set(
                pool.filter((t) => t.exam === e).map((t) => t.subject),
              ),
            ].map((a) => {
              const { p } = stats(
                pool.filter((t) => t.exam === e && t.subject === a),
              );
              return (
                <div className="goal" key={a}>
                  {sub(a)} · {p}%{bar(p)}
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </>
  );
  const timer = (
    <div className="text-center">
      <p>{rest ? l("Mola", "Break") : l("Odaklan", "Focus")}</p>
      <div className="text-5xl font-bold tabular-nums my-6">{clock}</div>
      <div className="row justify-center">
        <button
          className="primary"
          onClick={() => {
            if (!end) run(Date.now() + remaining * 1000);
            else if (end > Date.now()) {
              time(secondsLeft(end));
              run(0);
            }
          }}
        >
          {end ? <Pause /> : <Play />}
          {end ? l("Duraklat", "Pause") : l("Başlat", "Start")}
        </button>
        <button
          className="btn"
          aria-label={l("Sıfırla", "Reset")}
          onClick={() => {
            run(0);
            time(rest ? 300 : 1500);
          }}
        >
          <RotateCcw />
        </button>
      </div>
      <p>
        {l(
          "25 dk çalışma · 5 dk mola. Sekmeyi açık tut.",
          "25 min study · 5 min break. Keep this tab open.",
        )}
      </p>
    </div>
  );
  function download(csv = false) {
    const data = csv
      ? [
          "Exam,Subject,Topic,Completed,Progress,Questions,Frequency",
          ...topics.map((t) =>
            [
              t.exam,
              t.subject,
              '"' + t.name.replaceAll('"', '""') + '"',
              s.done[t.id] || "",
              progress(s, t.id),
              t.total,
              t.pct,
            ].join(","),
          ),
        ].join("\n")
      : JSON.stringify(s, null, 2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv ? "\ufeff" + data : data]));
    a.download = "YKSTracker." + (csv ? "csv" : "json");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const settings = page === 9 && (
    <>
      {user ? (
        <>
          {adminStats && (
            <section className="dashboardStats">
              <h2>{l("Yönetici paneli", "Admin dashboard")}</h2>
              <dl>
                <div>
                  <dt>{l("Kayıtlı hesap", "Accounts")}</dt>
                  <dd>{adminStats.accounts}</dd>
                </div>
                <div>
                  <dt>
                    {l("Çalışma kaydı olan hesap", "Accounts with study data")}
                  </dt>
                  <dd>{adminStats.students}</dd>
                </div>
                <div>
                  <dt>
                    {l("Bugünkü yapay zekâ istekleri", "AI requests today")}
                  </dt>
                  <dd>{adminStats.calls}</dd>
                </div>
              </dl>
            </section>
          )}
          <ProfileSettings key={user.id} user={user} l={l} />
        </>
      ) : (
        db && (
          <section>
            <h2>{l("Profil", "Profile")}</h2>
            <button className="btn mt-4" onClick={() => open("auth")}>
              <LogIn />
              {l(
                "Fotoğraf ve kullanıcı adı için giriş yap",
                "Log in to set a photo and username",
              )}
            </button>
          </section>
        )
      )}
      <section>
        <h2>{l("Çalışma tercihleri", "Preferences")}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save({
              goals: f.getAll("g").map(Number),
              targets: f.getAll("t").map(Number),
              track: Number(f.get("track")),
              weighted: f.has("weighted"),
            });
            go(0, "TYT");
          }}
        >
          <select name="track" defaultValue={s.track}>
            {tracks.map((t, i) => (
              <option key={t} value={i}>
                {t}
              </option>
            ))}
          </select>
          <label className="row">
            <input
              name="weighted"
              type="checkbox"
              defaultChecked={s.weighted}
            />
            {l(
              "Önerilerde son yıllara ağırlık ver",
              "Prioritize recent years in recommendations",
            )}
          </label>
          {[
            l("Günlük", "Daily"),
            l("Haftalık", "Weekly"),
            l("Hedef net", "Target score"),
          ].map((a, i) => (
            <div key={a}>
              <h3>{a}</h3>
              <div className="fields">
                {(i === 2 ? exams : units).map((u, j) => (
                  <label key={u}>
                    {u}
                    <input
                      type="number"
                      name={i === 2 ? "t" : "g"}
                      min={1}
                      max={i === 2 ? (j ? 160 : 120) : 9999}
                      required
                      defaultValue={i === 2 ? s.targets[j] : s.goals[i * 3 + j]}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button className="primary">{l("Kaydet", "Save")}</button>
        </form>
      </section>
      <section>
        <h2>{l("Verileri indir", "Export data")}</h2>
        <div className="row mt-4">
          <button className="btn" onClick={() => download()}>
            <Download />
            JSON
          </button>
          <button className="btn" onClick={() => download(true)}>
            <Download />
            CSV
          </button>
        </div>
      </section>
      <section>
        <h2>{l("Kaynaklar", "Sources")}</h2>
        <p>
          {l(
            "2018–2026 yayıncı sınıflandırmaları, resmî konu sayımı değildir. Tarih ve coğrafya AYT testleri birleştirildi. Öncelik eşikleri %75 ve %40. MEB çıkmış sorular kitabı aynı ÖSYM sorularını içerdiği için yalnızca doğrulama ve çalışma bağlantısı olarak kullanılır, sayılara eklenmez.",
            "Publisher classifications for 2018–2026, not official topic counts. AYT history and geography tests are combined. Priority thresholds are 75% and 40%. The MEB past-questions book contains the same ÖSYM questions, so it is used only for verification and as a practice link, never added to counts.",
          )}
        </p>
        {sources.map((a) => (
          <a
            key={a}
            className="block link"
            href={a}
            target="_blank"
            rel="noreferrer"
          >
            {a}
          </a>
        ))}
      </section>
    </>
  );
  const logForm = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        save({ activity: log(s, 0, Number(f.get("q")), Number(f.get("m"))) });
        close();
      }}
    >
      <label>
        {units[1]}
        <input type="number" name="q" min={0} max={9999} defaultValue={0} />
      </label>
      <label>
        {units[2]}
        <input type="number" name="m" min={0} max={1440} defaultValue={0} />
      </label>
      <button className="primary">{l("Kaydet", "Save")}</button>
    </form>
  );
  if (status === "loading" || status === "error")
    return (
      <section>
        {status === "error"
          ? l(
              "Veriler yüklenemedi. Supabase bağlantısını kontrol et.",
              "Check Supabase setup.",
            )
          : l("Yükleniyor…", "Loading…")}
        <button onClick={logout}> {l("Çıkış", "Sign out")}</button>
      </section>
    );
  const login = l("Giriş yap", "Log in"),
    { name, avatar } = profileOf(user, l("Misafir", "Guest"));
  return (
    <>
      {menu && <div className="shade mobile" onClick={() => toggle(false)} />}
      <aside className={menu ? "expanded" : ""}>
        <div className="brand">
          <span>
            <GraduationCap />
          </span>
          YKS<em>Tracker</em>
        </div>
        <nav>
          {titles.map((v, i) => {
            const Icon = icons[i];
            return (
              <div key={v}>
                {[0, 4, 7].includes(i) && (
                  <small>
                    {i === 0
                      ? l("Menü", "Menu")
                      : i === 4
                        ? l("Takip", "Tracking")
                        : l("Araçlar", "Tools")}
                  </small>
                )}
                <button
                  className={page === i ? "chosen" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {v}
                  {i === 7 && <b>AI</b>}
                  {i === 3 && reviews.length > 0 && <b>{reviews.length}</b>}
                </button>
              </div>
            );
          })}
        </nav>
        <button
          className="profile"
          disabled={status !== "ok"}
          onClick={() => {
            toggle(false);
            user ? logout() : open("auth");
          }}
        >
          <span>
            <Avatar name={name} src={avatar} />
          </span>
          <div>
            {name}
            {adminStats && <strong className="adminTag">Admin</strong>}
            <small>{user ? l("Çıkış yap", "Log out") : login}</small>
          </div>
          {user ? <LogOut /> : <LogIn />}
        </button>
      </aside>
      <main>
        <header>
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <h1>{titles[page]}</h1>
          <div className="row ml-auto">
            {end > 0 && (
              <button className="link" onClick={() => open("timer")}>
                {clock}
              </button>
            )}
            <button className="streak" onClick={() => go(6)}>
              <Flame />
              {streak} {l("gün", streak === 1 ? "day" : "days")}
            </button>
            <button className="language" onClick={() => lang(!en)}>
              <Languages />
              {l("TR", "EN")}
            </button>
            <button
              className="theme"
              aria-label={l("Tema değiştir", "Toggle theme")}
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </header>
        <article className="stack">
          {status === "conflict" && (
            <section>
              {l(
                "Kaydedilemedi. Verileri indirip sayfayı yenile.",
                "Save failed. Export data and reload.",
              )}
              <button onClick={() => download()}>JSON</button>
            </section>
          )}
          {page === 0 ? (
            home
          ) : page <= 3 ? (
            planner
          ) : page === 4 ? (
            mocks
          ) : page === 5 ? (
            mistakes
          ) : page === 6 ? (
            statistics
          ) : page === 7 ? (
            <Suspense fallback={<p>{l("Yükleniyor…", "Loading…")}</p>}>
              <Teacher
                lessonTopic={lessonTopic}
                topics={pool}
                s={s}
                save={save}
                l={l}
                suggestion={suggestion}
                signedIn={!!user}
              />
            </Suspense>
          ) : page === 8 ? (
            <section>{timer}</section>
          ) : page === 10 ? (
            <Suspense fallback="…">
              <Daily s={s} save={save} l={l} />
            </Suspense>
          ) : (
            settings
          )}
        </article>
      </main>
      {undo && (
        <div className="toast">
          {done}
          <button onClick={() => complete(byId[undo])}>
            {l("Geri al", "Undo")}
          </button>
        </div>
      )}
      {(modal || recover) && (
        <div className="shade" onClick={close}>
          <section
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row between mb-4">
              <h2>
                {modal === "detail"
                  ? l(selected.name, selected.en)
                  : modal === "timer"
                    ? "Pomodoro"
                    : modal === "log"
                      ? l("Çalışma ekle", "Log study")
                      : l("Hesap", "Account")}
              </h2>
              <button aria-label={l("Kapat", "Close")} onClick={close}>
                <X />
              </button>
            </div>
            {modal === "detail" ? (
              detail
            ) : modal === "timer" ? (
              timer
            ) : modal === "log" ? (
              logForm
            ) : (
              <Account l={l} recover={recover} finish={close} />
            )}
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
