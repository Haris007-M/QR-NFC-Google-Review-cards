export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

export function cardUrl(slug: string): string {
  return `${siteUrl()}/r/${slug}`;
}
