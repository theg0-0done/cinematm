export interface EpisodePosition {
  season: number;
  episode: number;
}

/**
 * The episode after `current`: the next one in the season, or episode 1 of the next season.
 * Null after the last episode of the last season, or when the season's length isn't known yet.
 */
export function nextEpisode(
  current: EpisodePosition,
  episodesInSeason: number | undefined,
  seasonCount: number,
): EpisodePosition | null {
  if (!episodesInSeason) return null;
  if (current.episode < episodesInSeason) return { season: current.season, episode: current.episode + 1 };
  if (current.season < seasonCount) return { season: current.season + 1, episode: 1 };
  return null;
}
