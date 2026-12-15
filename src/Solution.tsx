import { useRef, useEffect } from "react";

export function Solution({ text }: { text: string }) {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = element.current!;
    node.textContent = text;
    let active = true;
    if (/[\\$]/.test(text))
      Promise.all([
        import("katex/contrib/auto-render"),
        import("katex/dist/katex.min.css"),
      ])
        .then(([{ default: render }]) => {
          if (active)
            render(node, {
              throwOnError: false,
              trust: false,
              maxSize: 10,
              maxExpand: 500,
              delimiters: [
                { left: "$$", right: "$$", display: true },
                { left: "\\[", right: "\\]", display: true },
                { left: "\\(", right: "\\)", display: false },
                { left: "$", right: "$", display: false },
              ],
            });
        })
        .catch(() => {
          if (active) node.textContent = text;
        });
    return () => {
      active = false;
    };
  }, [text]);
  return (
    <div
      ref={element}
      className="whitespace-pre-wrap my-4 overflow-x-auto leading-7"
    />
  );
}
