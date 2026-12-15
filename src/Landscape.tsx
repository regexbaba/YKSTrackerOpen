// Reproducible jagged ridges and clusters of conifers.
function ridge(heights: number[], color: string, seed: number, trees = 0) {
  const points: string[] = [],
    forest: string[] = [];
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let noise = 0;
  for (let x = 0; x < 901; x += 2) {
    const k = (x / 900) * (heights.length - 1),
      i = Math.floor(k);
    noise = noise * 0.86 + random() * 4 - 2;
    const y =
      heights[i] +
      ((heights[i + 1] ?? heights[i]) - heights[i]) * (k - i) +
      noise;
    points.push(x + "," + y.toFixed(1));
    if (trees && random() < 0.5) {
      const h = trees * (0.15 + random() ** 3),
        w = h * 0.2;
      forest.push(
        "M" + x + " " + (y - h) + "l" + w + " " + (h + 3) + "h-" + 2 * w + "Z",
      );
    }
  }
  return (
    <g fill={color}>
      <polygon points={"0,240 " + points.join(" ") + " 900,240"} />
      <path d={forest.join(" ")} />
    </g>
  );
}
export function Landscape() {
  return (
    <svg
      className="landscape"
      aria-hidden
      viewBox="0 0 900 235"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#ffb0ac" />
          <stop offset=".56" stopColor="#ffdad0" />
          <stop offset="1" stopColor="#ffdfcc" />
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#fff3cc" />
          <stop offset="1" stopColor="#ffddde" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mist">
          <stop stopColor="#ffeedf" />
          <stop offset=".35" stopColor="#ffebea" stopOpacity=".93" />
          <stop offset=".76" stopColor="#ffe8e4" stopOpacity="0" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence
            baseFrequency=".63"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H900V235H0Z" />
      <circle cx="619" cy="109" r="164" fill="url(#light)" />
      <circle cx="619" cy="109" r="48" fill="#fff9e8" />
      <g fill="#fff" opacity=".45">
        <path d="M392 80q26 -4 39 -6q16 -18 36 -6q20 -3 28 6l53 6Z" />
        <path d="M760 59l34 -5q20 -21 42 -7q18 -1 23 5l41 7Z" />
      </g>
      {ridge(
        [
          137, 112, 140, 128, 122, 113, 81, 123, 102, 139, 118, 146, 132, 107,
          122, 85, 104, 67, 52,
        ],
        "#f2a39c",
        56,
      )}
      {ridge(
        [
          220, 167, 140, 133, 151, 112, 135, 99, 132, 159, 133, 156, 162, 131,
          138, 118, 128, 108, 97,
        ],
        "#e77972",
        2,
      )}
      {ridge(
        [
          182, 142, 162, 147, 112, 124, 148, 138, 163, 175, 191, 172, 154, 145,
          128, 166, 153, 121, 98,
        ],
        "#cf4c50",
        65,
        9,
      )}
      {ridge(
        [
          180, 140, 132, 153, 174, 160, 165, 173, 190, 207, 192, 183, 166, 156,
          125, 101, 114, 146, 139,
        ],
        "#a82b38",
        741,
      )}
      <path d="M748 101V40" stroke="#761426" strokeWidth="3" />
      <path
        fill="#e11d2e"
        d="M749 41c16 -12 33 13 55 1l-10 12 10 13c-21 12-35-14-55-1Z"
      />
      <path
        d="M749 101c-88 25 56 18-53 46s7 24-63 46-65 26-72 42h63c-47-28 130-43 94-65s118-46 24-54q-16-4 7-15"
        fill="#ff9d85"
      />
      {ridge(
        [
          165, 165, 193, 176, 184, 197, 205, 187, 192, 198, 220, 242, 258, 243,
          219, 180, 175, 161, 126,
        ],
        "#77182b",
        663,
        30,
      )}
      {ridge(
        [
          245, 256, 235, 244, 237, 240, 246, 255, 247, 240, 254, 280, 255, 250,
          240, 223, 214, 190, 177,
        ],
        "#460d1a",
        711,
        46,
      )}
      <g fill="none" stroke="#903840" strokeWidth="2" strokeLinecap="round">
        {[
          [532, 57],
          [558, 41],
          [581, 52],
          [684, 77],
        ].map(([x, y]) => (
          <path key={x} d={"M" + x + " " + y + "q5 0 8 5q3 -6 10 -7"} />
        ))}
      </g>
      <path filter="url(#grain)" opacity=".11" d="M0 0H900V235H0Z" />
      <path fill="url(#mist)" d="M0 0H900V235H0Z" />
    </svg>
  );
}
