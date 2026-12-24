/**
 * What the player graph shows beyond the box score, from the College Football Data API:
 *   efficiency  average predicted points added per play, for ball carriers, passers and receivers
 *   opponents   average SP+ rating of the teams on his team's schedule
 *   recruit     high school recruiting rating (0 to 1), stars and class year
 */
const MIN_PLAYS = 30;
const PLAYS_COUNTED = ["QB", "RB", "WR", "TE"];
const round = (value, places) => Number(value.toFixed(places));

/** School → average SP+ of its opponents. A lower-division opponent counts as the weakest FBS team. */
async function readSchedules(api, season) {
  const ratings = new Map((await api(`/ratings/sp?year=${season}`)).filter((t) => t.team !== "nationalAverages").map((t) => [t.team, t.rating]));
  const weakest = Math.min(...ratings.values());
  const opponents = new Map([...ratings.keys()].map((team) => [team, []]));
  for (const { homeTeam, awayTeam, completed } of await api(`/games?year=${season}&classification=fbs`)) {
    if (!completed) continue;
    opponents.get(homeTeam)?.push(ratings.get(awayTeam) ?? weakest);
    opponents.get(awayTeam)?.push(ratings.get(homeTeam) ?? weakest);
  }
  return new Map([...opponents].filter(([, list]) => list.length).map(([team, list]) => [team, list.reduce((a, b) => a + b, 0) / list.length]));
}

/** Player id → recruiting rating and class year, for everyone old enough to be in the draft after this season. */
async function readRecruits(api, season) {
  const recruits = new Map();
  for (const year of [7, 6, 5, 4, 3, 2].map((n) => season - n)) {
    for (const { athleteId, rating, stars } of await api(`/recruiting/players?year=${year}&classification=HighSchool`)) {
      if (athleteId && rating) recruits.set(athleteId, { rating: round(rating, 4), stars, year });
    }
  }
  return recruits;
}

/**
 * people: { key, id, position, team }, with team only for someone on a roster this season.
 * known: earlier profiles by key. Recruiting ratings never change, so with these none are downloaded.
 */
export async function readProfiles(api, season, people, known) {
  const efficiency = new Map((await api(`/ppa/players/season?year=${season}&threshold=${MIN_PLAYS}`)).map((p) => [p.id, p.averagePPA.all]));
  const schedules = await readSchedules(api, season);
  const recruits = known ? null : await readRecruits(api, season);
  const profiles = {};
  for (const { key, id, position, team } of people) {
    const perPlay = PLAYS_COUNTED.includes(position) ? efficiency.get(id) : undefined;
    const schedule = team && schedules.get(team);
    const recruit = recruits ? recruits.get(id) : known[key]?.recruit;
    const profile = {
      ...(typeof perPlay === "number" && { efficiency: round(perPlay, 3) }),
      ...(typeof schedule === "number" && { opponents: round(schedule, 2) }),
      ...(recruit && { recruit }),
    };
    if (Object.keys(profile).length) profiles[key] = profile;
  }
  return profiles;
}
