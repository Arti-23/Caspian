const paths = {
  check: "M5 12l4 4L19 6",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  desktop: "M3 4h18v13H3zM12 17v4m-5 0h10",
  phone: "M7 2h10v20H7zM11 19h2",
  home: "M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z",
  product: "m12 3 9 4.5v9L12 21l-9-4.5v-9L12 3Zm-9 4.5 9 4.5 9-4.5M12 12v9",
  category: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  promotion: "M19 5 5 19M9 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm10 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  settings: "M4 7h5m4 0h7M4 17h9m4 0h3M13 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm4 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z",
  edit: "m16 4 4 4M4 20l4.5-1 12-12a1.4 1.4 0 0 0 0-2l-1.5-1.5a1.4 1.4 0 0 0-2 0l-12 12L4 20Z",
  trash: "M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5",
  draft: "M10 21H5V3h10l4 4v5m-4-9v5h4m-4 5v8m-3-3 3 3 3-3",
  plus: "M12 5v14M5 12h14",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  upload: "M12 15V3m-4 4 4-4 4 4M4 14v6h16v-6",
  up: "M12 20V4m-6 6 6-6 6 6",
  down: "M12 4v16m-6-6 6 6 6-6",
  save: "M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6",
  doubleChevron: "m5 6 6 6-6 6m7-12 6 6-6 6",
  chevron: "m9 6 6 6-6 6",
  grip: "M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01",
  layout: "M3 4h18v16H3zM3 9h18m-12 0v11",
  image: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M16 9h.01",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  external: "M13 4h7v7m0-7-9 9m7 0v7H4V6h7",
  logout: "M11 21H4V3h7m-1 9h10m-4-4 4 4-4 4",
} as const;

export function ManagementIcon({ name, className = "" }: { name: keyof typeof paths; className?: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={`size-5 shrink-0 ${className}`}>
    <path d={paths[name]} />
  </svg>;
}
