import { useState } from "react";
import { day, type State } from "./domain";
import type { L } from "./account";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
export function Daily({
  s,
  save,
  l,
}: {
  s: State;
  save: (d: Partial<State>) => void;
  l: L;
}) {
  const [date, select] = useState(day());
  const tasks = s.tasks[date] || [];
  const update = (next: typeof tasks) => {
    const tasks = { ...s.tasks };
    if (next.length) tasks[date] = next;
    else delete tasks[date];
    save({ tasks });
  };
  const shift = (delta: number) => {
    const dt = new Date(date + "T12:00:00");
    dt.setDate(dt.getDate() + delta);
    select(dt.toLocaleDateString("sv-SE"));
  };
  const done = tasks.filter((t) => t.done).length;
  return (
    <section className="daily">
      <div className="row">
        <button
          aria-label={l("Önceki gün", "Previous day")}
          onClick={() => shift(-1)}
        >
          <ChevronLeft />
        </button>
        <input
          type="date"
          aria-label={l("Plan tarihi", "Plan date")}
          value={date}
          onChange={(e) => {
            if (e.target.value) select(e.target.value);
          }}
        />
        <button
          aria-label={l("Sonraki gün", "Next day")}
          onClick={() => shift(1)}
        >
          <ChevronRight />
        </button>
        <button className="btn" onClick={() => select(day())}>
          {l("Bugün", "Today")}
        </button>
      </div>
      <h2>
        {new Date(date + "T12:00:00").toLocaleDateString(l("tr-TR", "en-GB"), {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}{" "}
        · {done}/{tasks.length}
      </h2>
      <progress value={done} max={tasks.length || 1} />
      <form
        key={date}
        onSubmit={(e) => {
          e.preventDefault();
          const text = String(new FormData(e.currentTarget).get("task")).trim();
          if (!text) return;
          update([...tasks, { text, done: false }]);
          e.currentTarget.reset();
        }}
      >
        <input
          name="task"
          required
          maxLength={220}
          placeholder={l(
            "Örn. 20 paragraf sorusu çöz",
            "e.g. Solve 20 reading questions",
          )}
          aria-label={l("Yeni görev", "New task")}
        />
        <button className="primary">{l("Görev ekle", "Add task")}</button>
      </form>
      {tasks.length === 0 && (
        <p>
          {l(
            "Bu güne henüz görev eklemedin.",
            "No tasks planned for this day.",
          )}
        </p>
      )}
      {tasks.map((task, i) => (
        <div className="taskLine" key={i}>
          <label>
            <input
              type="checkbox"
              checked={task.done}
              onChange={() =>
                update(
                  tasks.map((t, j) => (i === j ? { ...t, done: !t.done } : t)),
                )
              }
            />
            <span>{task.text}</span>
          </label>
          <button
            aria-label={l("Görevi sil", "Delete task") + " " + task.text}
            onClick={() => update(tasks.filter((_, j) => i !== j))}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </section>
  );
}
