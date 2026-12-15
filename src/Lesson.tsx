import { useState, useRef, useEffect } from "react";
import youtube from "youtube-player";
import type { State, Topic } from "./domain";
import type { L } from "./account";
import catalog from "./lessons.json";

type Video = { id: string; title: string; url?: string; external?: boolean };
const lessons: Record<
  string,
  { text: string; pdf?: string; videos?: Video[] }
> = catalog;
const valid = /^[\w-]{11}$/;
function parseVideo(value: string) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return;
    const host = u.hostname.replace(/^(www|m)\./, "");
    const id =
      host === "youtu.be"
        ? u.pathname.slice(1)
        : host === "youtube.com"
          ? u.pathname === "/watch"
            ? u.searchParams.get("v")
            : u.pathname.match(/^\/(shorts|embed|live)\/([\w-]+)/)?.[2]
          : null;
    if (id && valid.test(id)) return id;
  } catch {}
}

function Player({
  id,
  start,
  remember,
}: {
  id: string;
  start: number;
  remember: (n: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const cb = useRef(remember);
  cb.current = remember;
  useEffect(() => {
    const node = document.createElement("div");
    root.current!.replaceChildren(node);
    const player = youtube(node, {
      videoId: id,
      width: "100%",
      height: "100%",
      host: "https://www.youtube-nocookie.com",
      playerVars: {
        start,
        autoplay: 1,
        playsinline: 1,
        origin: location.origin,
      },
    });
    let live = true,
      last = start,
      reading = false;
    const sample = async () => {
      if (reading) return;
      reading = true;
      try {
        const n = Math.floor(await player.getCurrentTime());
        if (live && n > 0 && n !== last) {
          last = n;
          cb.current(n);
        }
      } finally {
        reading = false;
      }
    };
    const timer = setInterval(sample, 15000);
    player.on("stateChange", (e) => {
      if (!live) return;
      if (e.data === 2) void sample();
      if (e.data === 0) {
        clearInterval(timer);
        cb.current(0);
      }
    });
    return () => {
      live = false;
      clearInterval(timer);
      void player.destroy();
    };
  }, [id]);
  return <div className="lessonPlayer" ref={root} />;
}

export default function Lesson({
  topic,
  explain,
  s,
  save,
  l,
}: {
  topic: Topic;
  explain: () => void;
  s: State;
  save: (d: Partial<State>) => void;
  l: L;
}) {
  const [full, expand] = useState(false),
    [active, play] = useState(""),
    [error, warn] = useState("");
  const lesson = lessons[topic.name],
    key = topic.id;
  const personal = s.videos[key] || [];
  const videos: Video[] = [...(lesson.videos || []), ...personal];
  const store = (list: Video[]) =>
    save({ videos: { ...s.videos, [key]: list } });
  const remember = (n: number) =>
    save({ positions: { ...s.positions, [key + "/" + active]: n } });
  return (
    <div className="lesson">
      <div className="row">
        {[l("Hızlı özet", "Summary"), l("Konu anlatımı", "Lesson")].map(
          (label, i) => (
            <button
              key={label}
              aria-pressed={full === !!i}
              onClick={() => expand(!!i)}
            >
              {label}
            </button>
          ),
        )}
      </div>
      <p lang="tr">
        {full ? lesson.text : lesson.text.split(/(?<!Hz)\. /)[0] + "."}
      </p>
      {full && lesson.pdf && (
        <a
          className="link"
          href={
            "https://ogmmateryal.eba.gov.tr/konu-ozetleri?pdf=" + lesson.pdf
          }
          target="_blank"
          rel="noreferrer"
        >
          {l("MEB ders notunu aç", "Open MEB lesson notes")} ↗
        </a>
      )}
      {full && (
        <button className="btn" onClick={explain}>
          {l("Yapay zekâ ile ayrıntılı çalış", "Explore with AI")}
        </button>
      )}
      <h3>{l("Video dersler", "Video lessons")}</h3>
      {videos.map((v) => {
        const seconds = s.positions[key + "/" + v.id] || 0;
        return (
          <div className="videoItem" key={v.id}>
            {v.external ? (
              <a
                href={"https://www.youtube.com/watch?v=" + v.id}
                target="_blank"
                rel="noreferrer"
              >
                {v.title} ↗
              </a>
            ) : (
              <button onClick={() => play(active === v.id ? "" : v.id)}>
                {active === v.id ? "■" : "▶"} {v.title}{" "}
                {seconds > 0 &&
                  " · " +
                    Math.floor(seconds / 60) +
                    ":" +
                    String(seconds % 60).padStart(2, "0")}
              </button>
            )}
            {active === v.id && valid.test(v.id) && (
              <Player
                key={v.id}
                id={v.id}
                start={seconds}
                remember={remember}
              />
            )}
            <div className="row">
              <a
                href={
                  "https://www.youtube.com/watch?v=" + v.id + "&t=" + seconds
                }
                target="_blank"
                rel="noreferrer"
              >
                YouTube ↗
              </a>
              {v.url && (
                <a href={v.url} target="_blank" rel="noreferrer">
                  OGM PDF ↗
                </a>
              )}
              {personal.includes(v) && (
                <button
                  onClick={() => {
                    if (active === v.id) play("");
                    store(personal.filter((x) => x.id !== v.id));
                  }}
                >
                  {l("Kaldır", "Remove")}
                </button>
              )}
            </div>
          </div>
        );
      })}
      <a
        className="link"
        target="_blank"
        rel="noreferrer"
        href={
          "https://www.youtube.com/results?search_query=" +
          encodeURIComponent(
            [topic.exam, topic.subject, topic.name, "konu anlatımı"].join(" "),
          )
        }
      >
        {l("YouTube’da konu anlatımı ara", "Search YouTube for lessons")} ↗
      </a>
      <details>
        <summary>{l("+ Video ekle", "+ Add video")}</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget),
              id = parseVideo(String(data.get("url")));
            if (!id || videos.some((x) => x.id === id)) {
              warn(
                l(
                  "Bağlantı geçersiz veya video zaten ekli.",
                  "Invalid URL or duplicate video.",
                ),
              );
              return;
            }
            store([
              ...personal,
              {
                id,
                title: String(data.get("title")).trim() || "YouTube · " + id,
              },
            ]);
            warn("");
            e.currentTarget.reset();
          }}
        >
          <input
            type="url"
            required
            name="url"
            placeholder="https://youtu.be/…"
            aria-label="YouTube URL"
          />
          <input
            name="title"
            maxLength={90}
            placeholder={l("Video başlığı", "Video title")}
          />
          {error && <p role="alert">{error}</p>}
          <button className="btn">{l("Listeye ekle", "Add to list")}</button>
        </form>
      </details>
    </div>
  );
}
