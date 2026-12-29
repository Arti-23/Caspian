const paths = {
  bagAdd: "M4 8h16l1 13H3L4 8Zm4 0V6a4 4 0 1 1 8 0v2m-4 3v7m-3.5-3.5h7",
  categories: "M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z",
  chevronDown: "m6 9 6 6 6-6",
  check: "m5 12 4 4L19 6",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  close: "M5 5l14 14M5 19 19 5",
  search: "M17.5 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM15.5 15.5 22 22",
  eye: "M1.5 12Q12-4 22.5 12 12 28 1.5 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
