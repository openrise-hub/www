const numberFormatter = new Intl.NumberFormat("en-US");
const pluralRules = new Intl.PluralRules("en-US");

export function formatCount(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return numberFormatter.format(safe);
}

export function formatStarCount(stars: number): string {
  const safe = Number.isFinite(stars) ? Math.max(0, Math.floor(stars)) : 0;
  const noun = pluralRules.select(safe) === "one" ? "star" : "stars";
  return `${numberFormatter.format(safe)} ${noun}`;
}

export function formatRepositoryCount(count: number): string {
  const safe = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const noun = pluralRules.select(safe) === "one" ? "repository" : "repositories";
  return `${numberFormatter.format(safe)} ${noun}`;
}
