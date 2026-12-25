export const COLLEGE_LOGO_IDS: Record<string, number> = {
  Marshall: 276, "East Carolina": 151, Delaware: 48, Liberty: 2335, Louisiana: 309, "App State": 2026,
  "Georgia Southern": 290, "Kennesaw State": 338, "Middle Tennessee": 2393,
  "Washington State": 265, "Northern Iowa": 2460, Chattanooga: 236, "Alabama State": 2011,
  Temple: 218,
  UAB: 5,
  Ohio: 195,
  USF: 58,
  "South Dakota": 233,
  "Idaho State": 304,
  "Northern Arizona": 2464,
  Army: 349,
  "Austin Peay": 2046,
  "UC Davis": 302,

  // SEC
  Alabama: 333,
  LSU: 99,
  Georgia: 61,
  Texas: 251,
  "Texas A&M": 245,
  Tennessee: 2633,
  Florida: 57,
  Mississippi: 145,
  Auburn: 2,
  Arkansas: 8,
  "South Carolina": 2579,
  Kentucky: 96,
  Missouri: 142,
  Vanderbilt: 238,
  "Mississippi State": 344,
  Oklahoma: 201,

  // Big Ten
  "Ohio State": 194,
  "Penn State": 213,
  Michigan: 130,
  Indiana: 84,
  Iowa: 2294,
  Nebraska: 158,
  Northwestern: 77,
  Purdue: 2509,
  Illinois: 356,
  Wisconsin: 275,
  Minnesota: 135,
  Maryland: 120,
  Rutgers: 164,
  USC: 30,
  UCLA: 26,
  Washington: 264,
  Oregon: 2483,
  "Michigan State": 127,

  // ACC
  Clemson: 228,
  "Miami (FL)": 2390,
  "Florida State": 52,
  "NC State": 152,
  "Georgia Tech": 59,
  Pittsburgh: 221,
  Virginia: 258,
  "North Carolina": 153,
  "Virginia Tech": 259,
  Duke: 150,
  "Boston College": 103,
  Stanford: 24,
  Louisville: 97,
  SMU: 2567,
  California: 25,
  Syracuse: 183,
  "Wake Forest": 154,

  // Big 12
  BYU: 252,
  "Texas Tech": 2641,
  Baylor: 239,
  TCU: 2628,
  "Kansas State": 2306,
  Kansas: 2305,
  "Iowa State": 66,
  "Oklahoma State": 197,
  "West Virginia": 277,
  Utah: 254,
  Arizona: 12,
  "Arizona State": 9,
  Colorado: 38,
  UCF: 2116,
  Cincinnati: 2132,
  Houston: 248,
  "Oregon State": 204,

  // Independents
  "Notre Dame": 87,
  Navy: 2426,
  UConn: 41,

  // MAC
  Toledo: 2649,
  "Western Michigan": 2711,
  "Miami (OH)": 193,
  Akron: 2006,
  "Bowling Green": 189,
  Buffalo: 2084,
  UMass: 113,
  "Central Michigan": 2117,

  // AAC
  Memphis: 235,
  Tulane: 2655,
  Tulsa: 202,
  "Florida Atlantic": 2226,
  "North Texas": 249,
  "Florida International": 2229,

  // CUSA
  UTSA: 2636,
  "Western Kentucky": 98,
  "Jacksonville State": 55,
  "Sam Houston State": 2534,
  Charlotte: 2429,
  "Louisiana Tech": 2348,
  "New Mexico State": 166,

  // MWC
  "Fresno State": 278,
  UNLV: 2439,
  "San Diego State": 21,
  "Boise State": 68,
  Nevada: 2440,
  Hawaii: 62,
  "San Jose State": 23,
  "Air Force": 2005,
  Wyoming: 2751,
  "New Mexico": 167,
  "Colorado State": 36,
  "Utah State": 328,

  // Sun Belt
  "James Madison": 256,
  "Louisiana-Lafayette": 309,
  Troy: 2653,
  "Appalachian State": 2026,
  "South Alabama": 6,
  "Arkansas State": 2032,
  "Texas State": 326,
  "Old Dominion": 295,
  "Georgia State": 2247,
  "Southern Miss": 2572,

  // FCS
  "North Dakota State": 2449,
  "South Dakota State": 2571,
  "Youngstown State": 2754,
  "North Dakota": 155,
  "Western Illinois": 2710,
  "Stephen F. Austin": 2617,
  Nicholls: 2447,
  "Abilene Christian": 2000,
  "William & Mary": 2729,
  "Rhode Island": 227,
  Montana: 149,
  "Sacramento State": 16,
  Dartmouth: 159,
  "Florida A&M": 50,
  "East Tennessee State": 2193,
};

const LOGO_OVERRIDES: Record<string, string> = {
  "Ohio State": "https://i.imgur.com/xEeDkkt.jpg",
  "LSU": "https://i.imgur.com/LV2WaUs.png",
};

/** College logo URL. `px` is the pixel size to request. */
export function getCollegeLogo(school: string, px = 80): string | null {
  if (LOGO_OVERRIDES[school]) return LOGO_OVERRIDES[school];
  const id = COLLEGE_LOGO_IDS[school];
  return id ? `https://a.espncdn.com/combiner/i?img=/i/teamlogos/ncaa/500/${id}.png&w=${px}&h=${px}` : null;
}

/** These schools' logos for dark backgrounds are nearly the color of the school itself. */
const REGULAR_MARK = ["Iowa", "Wake Forest"];

/** The logo to fade into a field of the school's color. Needs `mix-blend-mode: luminosity`. */
export function getLogoMark(school: string, px: number): string | null {
  const id = COLLEGE_LOGO_IDS[school];
  const folder = REGULAR_MARK.includes(school) ? "500" : "500-dark";
  return id ? `https://a.espncdn.com/combiner/i?img=/i/teamlogos/ncaa/${folder}/${id}.png&w=${px}&h=${px}` : null;
}
