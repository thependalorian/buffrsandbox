/** Icons drawn in code: 24 px grid, one 1.5 px stroke, current colour, decorative. No icon pack. */
const paths = {
  doc: "M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8z M4.5 21a7.5 7.5 0 0115 0",
  check: "M12 21a9 9 0 100-18 9 9 0 000 18z M8 12l3 3 5-6",
  flask: "M9 3h6 M10 3v6L5 19a1.5 1.5 0 001.3 2h11.4A1.5 1.5 0 0019 19l-5-10V3 M8 14h8",
  shield: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2 2 4-4",
  code: "M9 8l-4 4 4 4 M15 8l4 4-4 4 M13 6l-2 12",
  layers: "M12 3l9 5-9 5-9-5z M3 13l9 5 9-5",
  database: "M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3z M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6 M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3",
  flow: "M4 6h6v4H4z M14 14h6v4h-6z M10 8h4a2 2 0 012 2v4",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14z M20 20l-4-4",
  upload: "M12 16V4 M7 9l5-5 5 5 M5 20h14",
  lock: "M6 11h12v9H6z M8 11V8a4 4 0 018 0v3",
  terminal: "M4 5h16v14H4z M8 10l3 2-3 2 M13 15h4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 100-6 3 3 0 000 6z",
  bank: "M3 9l9-5 9 5z M5 9v8 M10 9v8 M14 9v8 M19 9v8 M3 20h18",
  route: "M6 8a2 2 0 100-4 2 2 0 000 4z M18 20a2 2 0 100-4 2 2 0 000 4z M8 6h6a3 3 0 010 6h-4a3 3 0 000 6h4",
  clipboard: "M9 4h6v3H9z M7 5H5v16h14V5h-2 M9 12h6 M9 16h4",
  grid: "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z",
  pulse: "M3 12h4l2-6 4 12 2-6h6",
  info: "M12 21a9 9 0 100-18 9 9 0 000 18z M12 11v5 M12 7.5v.01",
  chevron: "M6 9l6 6 6-6",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18z M12 7v5l3 2",
  alert: "M12 4l9 16H3z M12 10v4 M12 17v.01",
  key: "M8 15a4 4 0 100-8 4 4 0 000 8z M11 12h9 M17 12v3 M20 12v2",
  id: "M3 5h18v14H3z M7 11a2 2 0 100-4 2 2 0 000 4z M5 16a3 3 0 014 0 M13 9h5 M13 13h5",
  store: "M4 9l1-5h14l1 5 M4 9a2.5 2.5 0 005 0 2.5 2.5 0 005 0 2.5 2.5 0 006 0 M5 11v9h14v-9 M10 20v-5h4v5",
  menu: "M4 7h16 M4 12h16 M4 17h16",
  close: "M6 6l12 12 M18 6L6 18",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}
