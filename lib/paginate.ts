export const PAGE_SIZE = 10;

/** One page of a list. A page number that is missing, odd or out of range is pulled back into range. */
export function paginate<T>(items: T[], requested: string | undefined, size = PAGE_SIZE) {
  const pages = Math.max(Math.ceil(items.length / size), 1);
  const page = Math.min(Math.max(Math.trunc(Number(requested)) || 1, 1), pages);
  const start = (page - 1) * size;
  return { rows: items.slice(start, start + size), page, pages, from: items.length ? start + 1 : 0, to: Math.min(start + size, items.length), total: items.length };
}
