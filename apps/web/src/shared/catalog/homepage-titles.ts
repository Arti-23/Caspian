export const defaultHomepageTitles = {
  categories: "En cada momento",
  featured: "Los destacados",
};

export type HomepageTitles = typeof defaultHomepageTitles;
export const homepageTitleLimit = 80;

export function parseHomepageTitle(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const title = value.trim();
  return title.length > 0 && title.length <= homepageTitleLimit ? title : null;
}
