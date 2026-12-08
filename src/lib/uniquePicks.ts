export interface Pickable {
  id: number;
  poster_path?: string | null;
}

/**
 * Pick up to `perGroup` posters for each group (e.g. each genre), never reusing a title
 * an earlier group already showed. Groups are filled in order, so the result is stable.
 */
export function pickUniquePosters(groups: readonly (readonly Pickable[])[], perGroup: number): string[][] {
  const used = new Set<number>();
  return groups.map((items) => {
    const picked: string[] = [];
    for (const item of items) {
      if (picked.length >= perGroup) break;
      if (!item.poster_path || used.has(item.id)) continue;
      used.add(item.id);
      picked.push(item.poster_path);
    }
    return picked;
  });
}
