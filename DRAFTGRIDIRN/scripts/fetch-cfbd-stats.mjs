/**
 * fetch-cfbd-stats.mjs
 * Fetches individual collegiate stats from the College Football Data API
 * for every prospect in the database, then writes src/lib/cfbd-stats.json
 *
 * Run: node scripts/fetch-cfbd-stats.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Config ────────────────────────────────────────────────────────────────────
const API_KEY =
  process.env.CFBD_API_KEY ||
  "o6kqaOUiXK3eDN80Vt3Ku2JNC5UB7H+Ag/iLXjTONaIbL+lFvLA3XoU5z4YbkTwF";
const BASE = "https://api.collegefootballdata.com";
const YEARS = [2021, 2022, 2023, 2024, 2025]; // seasons to pull
const OUT = path.join(__dirname, "../src/lib/cfbd-stats.json");
const RATE_MS = 300; // ms between API calls to avoid 429s

// ── School name mapping (our DB → CFBD) ──────────────────────────────────────
const SCHOOL_MAP = {
  "Miami (FL)": "Miami",
  "Mississippi": "Ole Miss",
  "Miami (OH)": "Miami (OH)",
  "NC State": "NC State",
  "USC": "USC",
  "UCF": "UCF",
  "BYU": "BYU",
  "SMU": "SMU",
  "TCU": "TCU",
  "LSU": "LSU",
  "UNLV": "UNLV",
  "UTSA": "UTSA",
  "UConn": "UConn",
  "UMass": "Massachusetts",
  "Appalachian State": "Appalachian State",
  "Louisiana-Lafayette": "Louisiana",
  "Florida International": "Florida International",
  "Florida Atlantic": "Florida Atlantic",
  "North Texas": "North Texas",
  "Western Kentucky": "Western Kentucky",
  "Western Michigan": "Western Michigan",
  "Central Michigan": "Central Michigan",
  "Bowling Green": "Bowling Green",
  "San Diego State": "San Diego State",
  "San Jose State": "San José State",
  "Fresno State": "Fresno State",
  "Boise State": "Boise State",
  "Colorado State": "Colorado State",
  "Utah State": "Utah State",
  "New Mexico": "New Mexico",
  "New Mexico State": "New Mexico State",
  "Air Force": "Air Force",
  "James Madison": "James Madison",
  "South Alabama": "South Alabama",
  "Arkansas State": "Arkansas State",
  "Texas State": "Texas State",
  "Old Dominion": "Old Dominion",
  "Georgia State": "Georgia State",
  "Southern Miss": "Southern Miss",
  "Jacksonville State": "Jacksonville State",
  "Sam Houston State": "Sam Houston",
  "Charlotte": "Charlotte",
  "Louisiana Tech": "Louisiana Tech",
  "Texas A&M": "Texas A&M",
  "Penn State": "Penn State",
  "Michigan State": "Michigan State",
  "Ohio State": "Ohio State",
  "Florida State": "Florida State",
  "Georgia Tech": "Georgia Tech",
  "Virginia Tech": "Virginia Tech",
  "North Carolina": "North Carolina",
  "Boston College": "Boston College",
  "Wake Forest": "Wake Forest",
  "Iowa State": "Iowa State",
  "Kansas State": "Kansas State",
  "Oklahoma State": "Oklahoma State",
  "West Virginia": "West Virginia",
  "Arizona State": "Arizona State",
  "Oregon State": "Oregon State",
  "South Carolina": "South Carolina",
  "Mississippi State": "Mississippi State",
  "Notre Dame": "Notre Dame",
};

// FCS schools — CFBD has limited coverage, skip gracefully
const FCS_SCHOOLS = new Set([
  "North Dakota State", "South Dakota State", "Youngstown State",
  "North Dakota", "Western Illinois", "Stephen F. Austin", "Incarnate Word",
  "Nicholls", "Abilene Christian", "William & Mary", "Rhode Island",
  "UC Davis", "Montana", "Sacramento State", "UT Martin", "McNeese State",
  "East Tennessee State", "Dartmouth", "Florida A&M", "Delaware State",
  "South Carolina State", "Virginia Union", "Virginia State",
  "Slippery Rock", "John Carroll", "West Alabama",
]);

// ── Helpers ───────────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normName(n) {
  return n
    .toLowerCase()
    .replace(/[.''\-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cfbdSchool(school) {
  return SCHOOL_MAP[school] || school;
}

async function apiFetch(endpoint) {
  const res = await fetch(`${BASE}${endpoint}`, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
  if (!res.ok) {
    console.error(`  ✗ ${endpoint} → HTTP ${res.status}`);
    return null;
  }
  return res.json();
}

// ── Prospect list (inline — mirrors src/lib/prospects-data.ts RAW array) ─────
// [rank, name, position, school]
const PROSPECTS = [
  [1,"Fernando Mendoza","QB","Indiana"],[2,"Arvell Reese","LB","Ohio State"],[3,"David Bailey","EDGE","Texas Tech"],[4,"Jeremiyah Love","RB","Notre Dame"],[5,"Francis Mauigoa","OT","Miami (FL)"],[6,"Sonny Styles","LB","Ohio State"],[7,"Rueben Bain","EDGE","Miami (FL)"],[8,"Carnell Tate","WR","Ohio State"],[9,"Caleb Downs","S","Ohio State"],[10,"Mansoor Delane","CB","LSU"],[11,"Monroe Freeling","OT","Georgia"],[12,"Spencer Fano","OT","Utah"],[13,"Makai Lemon","WR","USC"],[14,"Jordyn Tyson","WR","Arizona State"],[15,"Jermod McCoy","CB","Tennessee"],[16,"Olaivavega Ioane","IOL","Penn State"],[17,"Kenyon Sadiq","TE","Oregon"],[18,"Dillon Thieneman","S","Oregon"],[19,"Akheem Mesidor","EDGE","Miami (FL)"],[20,"Keldric Faulk","EDGE","Auburn"],[21,"Kadyn Proctor","OT","Alabama"],[22,"Avieon Terrell","CB","Clemson"],[23,"Caleb Lomu","OT","Utah"],[24,"Omar Cooper Jr.","WR","Indiana"],[25,"Emmanuel McNeil-Warren","S","Toledo"],[26,"Peter Woods","DL","Clemson"],[27,"T.J. Parker","EDGE","Clemson"],[28,"Blake Miller","OT","Clemson"],[29,"Kevin Concepcion","WR","Texas A&M"],[30,"Ty Simpson","QB","Alabama"],[31,"Kayden McDonald","DL","Ohio State"],[32,"Denzel Boston","WR","Washington"],[33,"C.J. Allen","LB","Georgia"],[34,"Colton Hood","CB","Tennessee"],[35,"Cashius Howell","EDGE","Texas A&M"],[36,"Max Iheanachor","OT","Arizona State"],[37,"Caleb Banks","DL","Florida"],[38,"Zion Young","EDGE","Missouri"],[39,"Brandon Cisse","CB","South Carolina"],[40,"Emmanuel Pregnon","IOL","Oregon"],[41,"Malachi Lawrence","EDGE","UCF"],[42,"Chris Johnson","CB","San Diego State"],[43,"Chase Bisontis","IOL","Texas A&M"],[44,"R Mason Thomas","EDGE","Oklahoma"],[45,"Jacob Rodriguez","LB","Texas Tech"],[46,"Lee Hunter","DL","Texas Tech"],[47,"Christen Miller","DL","Georgia"],[48,"Jadarian Price","RB","Notre Dame"],[49,"Anthony Hill Jr.","LB","Texas"],[50,"Chris Brazzell","WR","Tennessee"],[51,"Chris Bell","WR","Louisville"],[52,"Eli Stowers","TE","Vanderbilt"],[53,"D'angelo Ponds","CB","Indiana"],[54,"Gabe Jacas","EDGE","Illinois"],[55,"Germie Bernard","WR","Alabama"],[56,"Jake Golday","LB","Cincinnati"],[57,"A.J. Haulcy","S","LSU"],[58,"Keionte Scott","CB","Miami (FL)"],[59,"Derrick Moore","EDGE","Michigan"],[60,"Josiah Trotter","LB","Missouri"],[61,"Gennings Dunker","OT","Iowa"],[62,"Keith Abney II","CB","Arizona State"],[63,"Keylan Rutledge","IOL","Georgia Tech"],[64,"Treydan Stukes","CB","Arizona"],[65,"Caleb Tiernan","OT","Northwestern"],[66,"Antonio Williams","WR","Clemson"],[67,"Mike Washington Jr.","RB","Arkansas"],[68,"Zachariah Branch","WR","Georgia"],[69,"Malachi Fields","WR","Notre Dame"],[70,"Domonique Orange","DL","Iowa State"],[71,"Dani Dennis-Sutton","EDGE","Penn State"],[72,"Connor Lew","IOL","Auburn"],[73,"Sam Hecht","IOL","Kansas State"],[74,"Kyle Louis","LB","Pittsburgh"],[75,"Max Klare","TE","Ohio State"],[76,"Ted Hurst","WR","Georgia State"],[77,"Romello Height","EDGE","Texas Tech"],[78,"Gracen Halton","DL","Oklahoma"],[79,"Elijah Sarratt","WR","Indiana"],[80,"Davison Igbinosun","CB","Ohio State"],[81,"Skyler Bell","WR","UConn"],[82,"Kamari Ramsey","S","USC"],[83,"Joshua Josephs","EDGE","Tennessee"],[84,"Jalon Kilgore","S","South Carolina"],[85,"Garrett Nussmeier","QB","LSU"],[86,"Jaishawn Barham","LB","Michigan"],[87,"Bryce Lance","WR","North Dakota State"],[88,"Julian Neal","CB","Arkansas"],[89,"Darrell Jackson Jr.","DL","Florida State"],[90,"Genesis Smith","S","Arizona"],[91,"Oscar Delp","TE","Georgia"],[92,"Malik Muhammad","CB","Texas"],[93,"Zakee Wheatley","S","Penn State"],[94,"Bud Clark","S","TCU"],[95,"Keyron Crawford","EDGE","Auburn"],[96,"Jonah Coleman","RB","Washington"],[97,"Deion Burks","WR","Oklahoma"],[98,"Jalen Farmer","IOL","Kentucky"],[99,"Logan Jones","IOL","Iowa"],[100,"Devin Moore","CB","Florida"],[101,"Dametrious Crownover","OT","Texas A&M"],[102,"Chandler Rivers","CB","Duke"],[103,"Deontae Lawson","LB","Alabama"],[104,"Jake Slaughter","IOL","Florida"],[105,"L.T. Overton","EDGE","Alabama"],[106,"Brian Parker II","OT","Duke"],[107,"Kaleb Proctor","DL","Southeastern Louisiana"],[108,"Emmett Johnson","RB","Nebraska"],[109,"Ja'Kobi Lane","WR","USC"],[110,"Sam Roush","TE","Stanford"],[111,"Dontay Corleone","DL","Cincinnati"],[112,"Brenen Thompson","WR","Mississippi State"],[113,"Daylen Everette","CB","Georgia"],[114,"Drew Allar","QB","Penn State"],[115,"Carson Beck","QB","Miami (FL)"],[116,"Chris McClellan","DL","Missouri"],[117,"Jude Bowry","OT","Boston College"],[118,"Michael Trigg","TE","Baylor"],[119,"Will Lee III","CB","Texas A&M"],[120,"Zxavian Harris","DL","Mississippi"],[121,"Justin Joly","TE","NC State"],[122,"Kage Casey","OT","Boise State"],[123,"Kaleb Elarms-Orr","LB","TCU"],[124,"Billy Schrauth","IOL","Notre Dame"],[125,"Tacario Davis","CB","Washington"],[126,"Zane Durant","DL","Penn State"],[127,"Harold Perkins","LB","LSU"],[128,"Rayshaun Benny","DL","Michigan"],[129,"Eli Raridon","TE","Notre Dame"],[130,"Hezekiah Masses","CB","California"],[131,"VJ Payne","S","Kansas State"],[132,"Trey Zuhn III","OT","Texas A&M"],[133,"DeMonte Capehart","DL","Clemson"],[134,"Markel Bell","OT","Miami (FL)"],[135,"Cole Payton","QB","North Dakota State"],[136,"De'Zhaun Stribling","WR","Mississippi"],[137,"Parker Brailsford","IOL","Alabama"],[138,"Drew Shelton","OT","Penn State"],[139,"Austin Barber","OT","Florida"],[140,"Bryce Boettcher","LB","Oregon"],[141,"Matt Gulbin","IOL","Michigan State"],[142,"TJ Hall","CB","Iowa"],[143,"Nick Singleton","RB","Penn State"],[144,"Beau Stephens","IOL","Iowa"],[145,"Jaydn Ott","RB","Oklahoma"],[146,"Demond Claiborne","RB","Wake Forest"],[147,"Jack Endries","TE","Texas"],[148,"Ephesians Prysock","CB","Washington"],[149,"Jager Burton","IOL","Kentucky"],[150,"Isaiah World","OT","Oregon"],[151,"Josh Cameron","WR","Baylor"],[152,"Keagen Trost","IOL","Missouri"],[153,"Taylen Green","QB","Arkansas"],[154,"Kaytron Allen","RB","Penn State"],[155,"Keyshaun Elliott","LB","Arizona State"],[156,"Joe Royer","TE","Cincinnati"],[157,"Diego Pounds","OT","Mississippi"],[158,"Tim Keenan III","DL","Alabama"],[159,"Anthony Lucas","EDGE","USC"],[160,"Jadon Canady","CB","Oregon"],[161,"Jeff Caldwell","WR","Cincinnati"],[162,"Aiden Fisher","LB","Indiana"],[163,"Jeremiah Wright","IOL","Auburn"],[164,"Taurean York","LB","Texas A&M"],[165,"J.C. Davis","OT","Illinois"],[166,"Nate Boerkircher","TE","Texas A&M"],[167,"Max Llewellyn","EDGE","Iowa"],[168,"Kevin Coleman Jr.","WR","Missouri"],[169,"Seth McGowan","RB","Kentucky"],[170,"Jimmy Rolder","LB","Michigan"],[171,"George Gumbs Jr.","EDGE","Florida"],[172,"Cade Klubnik","QB","Clemson"],[173,"Albert Regis","DL","Texas A&M"],[174,"John Michael Gyllenborg","TE","Wyoming"],[175,"Tyler Onyedim","DL","Texas A&M"],[176,"Charles Demmings","CB","Stephen F. Austin"],[177,"Mikail Kamara","EDGE","Indiana"],[178,"Vincent Anthony Jr.","EDGE","Duke"],[179,"Caden Curry","EDGE","Ohio State"],[180,"Tyreak Sapp","EDGE","Florida"],[181,"Kaelon Black","RB","Indiana"],[182,"Michael Taaffe","S","Texas"],[183,"Landon Robinson","DL","Navy"],[184,"Marlin Klein","TE","Michigan"],[185,"Jack Kelly","LB","BYU"],[186,"Pat Coogan","IOL","Indiana"],[187,"Kendrick Law","WR","Kentucky"],[188,"Dallen Bentley","TE","Utah"],[189,"Reggie Virgil","WR","Texas Tech"],[190,"Eli Heidenreich","WR","Navy"],[191,"Cyrus Allen","WR","Cincinnati"],[192,"Nadame Tucker","EDGE","Western Michigan"],[193,"Trey Moore","EDGE","Texas"],[194,"Domani Jackson","CB","Alabama"],[195,"Devon Marshall","CB","NC State"],[196,"Anez Cooper","IOL","Miami (FL)"],[197,"Dae'Quan Wright","TE","Mississippi"],[198,"Aamil Wagner","OT","Notre Dame"],[199,"Jaeden Roberts","IOL","Alabama"],[200,"Adam Randall","RB","Clemson"],[201,"Ar'maj Reed-Adams","IOL","Texas A&M"],[202,"Jakobe Thomas","S","Miami (FL)"],[203,"Nick Barrett","DL","South Carolina"],[204,"Le'Veon Moss","RB","Texas A&M"],[205,"C.J. Daniels","WR","Miami (FL)"],[206,"Owen Heinecke","LB","Oklahoma"],[207,"Mason Reiger","EDGE","Wisconsin"],[208,"Tanner Koziol","TE","Houston"],[209,"Eric Rivers","WR","Georgia Tech"],[210,"D.J. Campbell","IOL","Texas"],[211,"Thaddeus Dixon","CB","North Carolina"],[212,"Sawyer Robertson","QB","Baylor"],[213,"Will Kacmarek","TE","Ohio State"],[214,"Fa'alili Fa'amoe","OT","Wake Forest"],[215,"Red Murdock","LB","Buffalo"],[216,"J'Mari Taylor","RB","Virginia"],[217,"Alex Harkey","OT","Oregon"],[218,"Eric McAlister","WR","TCU"],[219,"J. Michael Sturdivant","WR","Florida"],[220,"Febechi Nwaiwu","IOL","Oklahoma"],[221,"Lorenzo Styles Jr.","CB","Ohio State"],[222,"Logan Taylor","IOL","Boston College"],[223,"Matthew Hibner","TE","SMU"],[224,"Bishop Fitzgerald","S","USC"],[225,"Cole Wisniewski","S","Texas Tech"],[226,"Josh Cuevas","TE","Alabama"],[227,"Lander Barton","LB","Utah"],[228,"Bryson Eason","DL","Tennessee"],[229,"Roman Hemby","RB","Indiana"],[230,"Robert Spears-Jennings","S","Oklahoma"],[231,"Skyler Gill-Howard","DL","Texas Tech"],[232,"Justin Jefferson","LB","Alabama"],[233,"Kaden Wetjen","WR","Iowa"],[234,"Luke Altmyer","QB","Illinois"],[235,"Jalen Huskey","CB","Maryland"],[236,"Quintayvious Hutchins","EDGE","Boston College"],[237,"Desmond Reid","RB","Pittsburgh"],[238,"Carver Willis","OT","Washington"],[239,"Tyren Montgomery","WR","John Carroll"],[240,"Eric Gentry","LB","USC"],[241,"Aaron Anderson","WR","LSU"],[242,"Louis Moore","S","Indiana"],[243,"Travis Burke","OT","Memphis"],[244,"Micah Morris","IOL","Georgia"],[245,"Fernando Carmona","IOL","Arkansas"],[246,"Chase Roberts","WR","BYU"],[247,"Andre Fuller","CB","Toledo"],[248,"Cameron Ball","DL","Arkansas"],[249,"Jeremiah Williams","EDGE","Texas A&M"],[250,"Jordan van den Berg","DL","Georgia Tech"],[251,"Caleb Douglas","WR","Texas Tech"],[252,"Ethan Burke","EDGE","Texas"],[253,"Barion Brown","WR","LSU"],[254,"Nolan Rucci","OT","Penn State"],[255,"Jamarion Miller","RB","Alabama"],[256,"Toriano Pride","CB","Missouri"],[257,"Logan Fano","EDGE","Utah"],[258,"Wesley Williams","DL","Duke"],[259,"Deven Eastern","DL","Minnesota"],[260,"Jack Pyburn","EDGE","LSU"],[261,"Collin Wright","CB","Stanford"],[262,"Patrick Payton","EDGE","LSU"],[263,"Robert Henry Jr.","RB","UTSA"],[264,"Dillon Bell","WR","Georgia"],[265,"Xavian Sorey Jr.","LB","Arkansas"],[266,"Rahsul Faison","RB","South Carolina"],[267,"Riley Nowakowski","TE","Indiana"],[268,"Marcus Allen","CB","North Carolina"],[269,"Lance Mason","TE","Wisconsin"],[270,"Zavion Thomas","WR","LSU"],[271,"James Thompson Jr.","DL","Illinois"],[272,"Brandon Cleveland","DL","NC State"],[273,"DJ Rogers","TE","TCU"],[274,"Ahmaad Moses","S","SMU"],[275,"Jalon Daniels","QB","Kansas"],[276,"Avery Smith","CB","Toledo"],[277,"Brett Thorson","P","Georgia"],[278,"Max Bredeson","RB","Michigan"],[279,"Brent Austin","CB","California"],[280,"C.J. Donaldson","RB","Ohio State"],[281,"Isaiah Nwokobia","S","SMU"],[282,"Nyjalik Kelly","EDGE","UCF"],[283,"Devonta Smith","CB","Notre Dame"],[284,"Behren Morton","QB","Texas Tech"],[285,"R.J. Maryland","TE","SMU"],[286,"David Gusta","DL","Kentucky"],[287,"DeShon Singleton","S","Nebraska"],[288,"Ceyair Wright","CB","Nebraska"],[289,"Marvin Jones Jr.","EDGE","Oklahoma"],[290,"Miles Kitselman","TE","Tennessee"],[291,"Caullin Lacy","WR","Louisville"],[292,"Haynes King","QB","Georgia Tech"],[293,"Jaylon Guilbeau","CB","Texas"],[294,"Trey Smack","K","Florida"],[295,"Vinny Anthony II","WR","Wisconsin"],[296,"Jackson Kuwatch","EDGE","Miami (OH)"],[297,"Cian Slone","EDGE","NC State"],[298,"Dalton Johnson","S","Arizona"],[299,"Noah Whittington","RB","Oregon"],[300,"Jordan Hudson","WR","SMU"],[301,"Enrique Cruz Jr.","OT","Kansas"],[302,"Noah Thomas","WR","Georgia"],[303,"Chris Adams","IOL","Memphis"],[304,"Michael Heldman","EDGE","Central Michigan"],[305,"Tommy Doman","P","Florida"],[306,"Dominic Zvada","K","Michigan"],[307,"Harrison Wallace III","WR","Mississippi"],[308,"Jalen Stroman","S","Notre Dame"],[309,"Dan Villari","TE","Syracuse"],[310,"Kendal Daniels","S","Oklahoma"],[311,"Jaden Dugger","LB","Louisiana-Lafayette"],[312,"Malik Benson","WR","Oregon"],[313,"Lake McRee","TE","USC"],[314,"Riley Mahlman","OT","Wisconsin"],[315,"Lewis Bond","WR","Boston College"],[316,"Joe Fagnano","QB","UConn"],[317,"Chip Trayanum","RB","Toledo"],[318,"Colbie Young","WR","Georgia"],[319,"Xavier Nwankpa","S","Iowa"],[320,"Alan Herron","IOL","Maryland"],[321,"Joey Aguilar","QB","Tennessee"],[322,"Mark Gronowski","QB","Iowa"],[323,"Bauer Sharp","TE","LSU"],[324,"Micah Pettus","OT","Florida State"],[325,"Wydett Williams Jr.","S","Mississippi"],[326,"Athan Kaliakmanis","QB","Rutgers"],[327,"James Brockermeyer","IOL","Miami (FL)"],[328,"Ethan Onianwa","OT","Ohio State"],[329,"Terion Stewart","RB","Virginia Tech"],[330,"Joshua Braun","IOL","Kentucky"],[331,"Rene Konga","DL","Louisville"],[332,"Jaren Kanak","TE","Oklahoma"],[333,"Wade Woodaz","LB","Clemson"],[334,"Dean Connors","RB","Houston"],[335,"Devan Boykin","S","Indiana"],[336,"Diego Pavia","QB","Vanderbilt"],[337,"Miles Scott","S","Illinois"],[338,"Bryce Foster","IOL","Kansas"],[339,"Caden Barnett","OT","Wyoming"],[340,"Josh Moten","CB","Southern Miss"],[341,"Aidan Hubbard","EDGE","Northwestern"],[342,"Jeffrey M'ba","DL","SMU"],[343,"Trebor Pena","WR","Penn State"],[344,"Dayon Hayes","EDGE","Texas A&M"],[345,"Tanner Arkin","TE","Illinois"],[346,"Dane Key","WR","Nebraska"],[347,"Aaron Hall","DL","Duke"],[348,"Tristan Leigh","OT","Clemson"],[349,"Jamal Haynes","RB","Georgia Tech"],[350,"Wesley Bissainthe","LB","Miami (FL)"],[351,"Skyler Thomas","S","Oregon State"],[352,"Jack Velling","TE","Michigan State"],[353,"Luke Basso","LS","Oregon"],[354,"Beau Gardner","LS","Georgia"],[355,"Will Ferrin","K","BYU"],[356,"DJ Harvey","CB","USC"],[357,"Connor Tollison","IOL","Missouri"],[358,"Tyre West","EDGE","Tennessee"],[359,"Miller Moss","QB","Louisville"],[360,"Donaven Mcculley","WR","Michigan"],[361,"Will Pauling","WR","Notre Dame"],[362,"Drew Stevens","K","Iowa"],[363,"Kam Dewberry","IOL","Alabama"],[364,"Delby Lemieux","IOL","Dartmouth"],[365,"Carsen Ryan","TE","BYU"],[366,"Josh Thompson","IOL","LSU"],[367,"Max Tomzcak","WR","Youngstown State"],[368,"Eric O'Neill","EDGE","Rutgers"],[369,"Emmanuel Henderson","WR","Kansas"],[370,"Aaron Graves","DL","Iowa"],[371,"Kobe Baynes","IOL","Kansas"],[372,"Bobby Jamison-Travis","DL","Auburn"],[373,"Romello Brinson","WR","SMU"],[374,"Derek Simmons","OT","Oklahoma"],[375,"Tyreek Chappell","CB","Texas A&M"],[376,"TJ Guy","EDGE","Michigan"],[377,"Ahmari Harvey","CB","Georgia Tech"],[378,"Rohan Jones","TE","Arkansas"],[379,"Jalil Farooq","WR","Maryland"],[380,"Jalen Catalon","S","Missouri"],[381,"Kejon Owens","RB","Florida International"],[382,"Chris Hilton","WR","LSU"],[383,"Jameson Geers","TE","Minnesota"],[384,"Austin Brown","S","Wisconsin"],[385,"Caden Fordham","LB","NC State"],[386,"Giovanni El-Hadi","IOL","Michigan"],[387,"Tyler Duzansky","LS","Penn State"],[388,"Declan Williams","LB","Incarnate Word"],[389,"Kentrel Bullock","RB","South Alabama"],[390,"David Blay","DL","Miami (FL)"],[391,"James Neal","IOL","Iowa State"],[392,"Isaiah Jatta","OT","BYU"],[393,"Alex Wollschlaeger","OT","Kentucky"],[394,"Bernard Gooden","DL","LSU"],[395,"O'Mega Blake","WR","Arkansas"],[396,"Cole Brevard","DL","Texas"],[397,"Rocco Spindler","IOL","Nebraska"],[398,"Zach Durfee","EDGE","Washington"],[399,"Garrison Grimes","LS","BYU"],[400,"Karson Sharar","LB","Iowa"],[401,"Keyshawn James-Newby","EDGE","New Mexico"],[402,"Uar Bernard","DL","Nigeria"],[403,"Ethan Hurkett","EDGE","Iowa"],[404,"Al'zillion Hamilton","CB","Fresno State"],[405,"Dominic Deluca","LB","Penn State"],[406,"Garrett DiGiorgio","OT","UCLA"],[407,"Pete Nygra","IOL","Louisville"],[408,"Evan Beerntsen","IOL","Northwestern"],[409,"Ricardo Hallman","CB","Wisconsin"],[410,"Kaidon Salter","QB","Colorado"],[411,"Jalen Logan-Redding","DL","Minnesota"],[412,"Davion Carter","IOL","Texas Tech"],[413,"Nick Andersen","S","Wake Forest"],[414,"Namdi Obiazor","LB","TCU"],[415,"Jayden Williams","OT","Mississippi"],[416,"Dillon Wade","IOL","Auburn"],[417,"Preston Hodge","CB","Colorado"],[418,"Dariel Djabome","LB","Rutgers"],[419,"Jackie Marshall","DL","Baylor"],[420,"Devin Voisin","WR","South Alabama"],[421,"Kapena Gushiken","S","Mississippi"],[422,"Cash Jones","RB","Georgia"],[423,"Gavin Gerhardt","IOL","Cincinnati"],[424,"Khalil Dinkins","TE","Penn State"],[425,"Karon Prunty","CB","Wake Forest"],[426,"Keeshawn Silver","DL","USC"],[427,"TJ Quinn","S","Louisville"],[428,"Hunter Zambrano","IOL","Texas Tech"],[429,"Jake Retzlaff","QB","Tulane"],[430,"Fred Davis II","CB","Northwestern"],[431,"Jarod Washington","CB","South Carolina State"],[432,"Kolbey Taylor","CB","Vanderbilt"],[433,"E.J. Williams","WR","Indiana"],[434,"Jaren Kump","IOL","Utah"],[435,"A.J. Pena","EDGE","Rhode Island"],[436,"Tomas Rimac","IOL","Virginia Tech"],[437,"Trevonte Sylvester","OT","Louisville"],[438,"Kyron Drones","QB","Virginia Tech"],[439,"Christian Jones","OT","San Diego State"],[440,"Jalen Walthall","WR","Incarnate Word"],[441,"Gabriel Rubio","DL","Notre Dame"],[442,"Jaden Keller","LB","Virginia Tech"],[443,"Rara Thomas","WR","Troy"],[444,"Seydou Traore","TE","Mississippi State"],[445,"Thomas Castellanos","QB","Florida State"],[446,"Joe Cooper","OT","Slippery Rock"],[447,"Jack Stonehouse","P","Syracuse"],[448,"Maverick McIvor","QB","Western Kentucky"],[449,"Dequan Finn","QB","Miami (OH)"],[450,"Jacob De Jesus","WR","California"],[451,"Nick Degennaro","WR","James Madison"],[452,"Zaylin Wood","DL","Vanderbilt"],[453,"Michael Wortham","WR","Montana"],[454,"Rasheed Miller","OT","Louisville"],[455,"Darryl Peterson III","EDGE","Wisconsin"],[456,"Shadrach Banks","LB","UTSA"],[457,"Rashad Battle","CB","Pittsburgh"],[458,"Josh Gesky","IOL","Illinois"],[459,"Latrell McCutchin","CB","Houston"],[460,"Omari Evans","WR","Washington"],[461,"Nyzier Fourqurean","CB","Wisconsin"],[462,"Walker Parks","IOL","Clemson"],[463,"Tony Grimes","CB","Purdue"],[464,"Austin Leausa","IOL","BYU"],[465,"Jalen Jones","CB","William & Mary"],[466,"Rocco Underwood","LS","Florida"],[467,"Kevorian Barnes","RB","TCU"],[468,"D.Q. Smith","S","South Carolina"],[469,"Gary Smith III","DL","UCLA"],[470,"Jaffer Murphy","K","UTSA"],[471,"Joshua Weru","EDGE","Kenya"],[472,"Kansei Matsuzawa","K","Hawaii"],[473,"Eli Blakey","S","Miami (OH)"],[474,"Hank Beatty","WR","Illinois"],[475,"Jeadyn Lukus","CB","Clemson"],[476,"Byron Cardwell","RB","San Diego State"],[477,"Keelan Marion","WR","Miami (FL)"],[478,"Bryan Thomas Jr.","EDGE","South Carolina"],[479,"Jacob Thomas","S","James Madison"],[480,"West Weeks","LB","LSU"],[481,"Ryan Eckley","P","Michigan State"],[482,"Reuben Unije","OT","UCLA"],[483,"Clay Patterson","DL","Stanford"],[484,"Bakyne Coly","OT","Purdue"],[485,"Jalen McMurray","CB","Tennessee"],[486,"Myles Rowser","S","Arizona State"],[487,"Dontae Balfour","CB","Texas Tech"],[488,"Terry Webb","DL","SMU"],[489,"Curtis Allen","RB","Virginia Union"],[490,"Blake Cotton","CB","Utah"],[491,"Ka'ena Decambra","IOL","Arizona"],[492,"Kalil Alexander","EDGE","Texas State"],[493,"Izavion Miller","OT","Auburn"],[494,"P.J. Williams","OT","SMU"],[495,"Jakari Foster","S","Louisiana Tech"],[496,"Jaybron Harvey","EDGE","North Carolina"],[497,"Markee Anderson","IOL","South Carolina"],[498,"Calvin Simpson-Hunt","CB","Baylor"],[499,"Samuel M'Pemba","EDGE","Texas A&M"],[500,"Jaylon Braxton","CB","Mississippi"],[501,"Ayden Williams","WR","Mississippi State"],[502,"Raymond Cottrell","WR","West Alabama"],[503,"Jason Moore","DL","Ohio State"],[504,"Shamurad Umarov","OT","Tennessee"],[505,"Braylon James","WR","TCU"],[506,"Makari Vickers","CB","Colorado"],[507,"Brenan Vernon","DL","Notre Dame"],[508,"Joshua Padilla","IOL","Ohio State"],[509,"Derion Gullette","EDGE","Mississippi State"],[510,"Bravion Rogers","CB","Texas A&M"],[511,"Lewis Carter","LB","UCF"],[512,"Troy Bowles","LB","Michigan"],[513,"Jaiden Ausberry","LB","Notre Dame"],[514,"Ryan Niblett","WR","Texas"],[515,"Bai Jobe","EDGE","Miami (OH)"],[516,"Nathan Leacock","WR","North Carolina"],[517,"Jameial Lyons","EDGE","Penn State"],[518,"Calvin Clements","OT","Kansas"],[519,"James Durand","IOL","Western Illinois"],[520,"Sedrick Alexander","RB","Vanderbilt"],[521,"Grayson Loftis","QB","Charlotte"],[522,"A'Marion McCoy","CB","Boise State"],[523,"Davin Stoffel","TE","Illinois"],[524,"Denver Harris","CB","UNLV"],[525,"Travis Shaw","DL","Texas"],[526,"Collin Sadler","OT","Clemson"],[527,"Dasan McCullough","EDGE","Nebraska"],[528,"J.Q. Hardaway","CB","Kentucky"],[529,"Khurtiss Perry","DL","Jacksonville State"],[530,"Jayden Virgin-Morgan","EDGE","Boise State"],[531,"Kyion Grayes","WR","California"],[532,"Tobias Merriweather","WR","Utah"],[533,"Popeye Williams","EDGE","Western Michigan"],[534,"Antonio Gates Jr.","WR","Delaware State"],[535,"Jaylon Glover","RB","UNLV"],[536,"Maalik Murphy","QB","Oregon State"],[537,"Cam Miller","CB","Rutgers"],[538,"Keaten Wade","EDGE","Colorado"],[539,"Justice Finkley","EDGE","Kansas"],[540,"Holden Staes","TE","Indiana"],[541,"C.J. Williams","WR","Stanford"],[542,"Kaleb Brown","WR","UAB"],[543,"Kobe Prentice","WR","Baylor"],[544,"TreVonte Citizen","RB","McNeese State"],[545,"Shawn Murphy","LB","South Carolina"],[546,"Jamari Lyons","DL","Florida"],[547,"Jacolby Spells","CB","West Virginia"],[548,"Malick Sylla","EDGE","Mississippi State"],[549,"Zion Branch","S","Georgia"],[550,"Cole Hutson","IOL","Texas"],[551,"Dayne Shor","OT","Akron"],[552,"Braylin Presley","WR","Tulsa"],[553,"Julian Armella","IOL","UCLA"],[554,"Amari Niblack","TE","Texas A&M"],[555,"Nate Johnson","QB","Utah"],[556,"Jahiem Lawson","EDGE","Clemson"],[557,"Savion Red","RB","Sacramento State"],[558,"Wendell Moe Jr.","IOL","Tennessee"],[559,"Jerry Wilson","CB","Florida State"],[560,"Cade McConnell","IOL","Vanderbilt"],[561,"Pichon Wimbley","IOL","Georgia Southern"],[562,"Squirrel White","WR","Florida State"],[563,"Malik Spencer","S","Michigan State"],[564,"Van Wells","IOL","Oregon State"],[565,"John Bock II","IOL","Tulane"],[566,"Richard Reese","RB","Stephen F. Austin"],[567,"Justus Ross-Simmons","WR","Syracuse"],[568,"Owen McCown","QB","UTSA"],[569,"Andrew Paul","RB","Jacksonville State"],[570,"Eddie Kelly","DL","West Virginia"],[571,"Gavin Gibson","CB","North Carolina"],[572,"Deshaun Lee","CB","Iowa"],[573,"Kyron Barnes","OT","Nicholls"],[574,"Jeremiah Earby","CB","Boise State"],[575,"Damonic Williams","DL","Oklahoma"],[576,"Kam Olds","EDGE","Kentucky"],[577,"Braxton Fely","DL","Boise State"],[578,"Cameron Robertson","EDGE","SMU"],[579,"Darren Agu","EDGE","New Mexico"],[580,"Tyler Perkins","P","Iowa State"],[581,"Josh Kattus","TE","Kentucky"],[582,"Bryan McCoy","LB","Oklahoma State"],[583,"Jackson Lee","LS","Florida Atlantic"],[584,"Jordan Pollard","LB","San Jose State"],[585,"Lance St. Louis","LS","Texas"],[586,"Liam Becher","IOL","North Dakota"],[587,"Desmeal Leigh","OT","Youngstown State"],[588,"Quinten Christensen","IOL","South Dakota State"],[589,"Maurice Westmoreland","EDGE","Tulane"],[590,"Omar Aigbedion","IOL","Baylor"],[591,"Damon Payne","DL","Michigan"],[592,"Korey Foreman","EDGE","Fresno State"],[593,"Sage Ryan","S","Mississippi"],[594,"Ethan Calvert","LB","Cal Poly"],[595,"David Daniel-Sisavanh","S","Troy"],[596,"Kyron Ware-Hudson","WR","Penn State"],[597,"Trevion Cooley","RB","Troy"],[598,"Malik McClain","WR","Arizona State"],[599,"Reuben Fatheree II","OT","Texas A&M"],[600,"Avante Dickerson","CB","Arkansas State"],[601,"Bram Walden","IOL","Arizona State"],[602,"J.P. Benzschawel","IOL","Wisconsin"],[603,"Clayton Smith","EDGE","Arizona State"],[604,"JoJo Earle","WR","UNLV"],[605,"Cade Denhoff","EDGE","Clemson"],[606,"Damarius McGhee","CB","Florida Atlantic"],[607,"Jayden Ballard","WR","Wisconsin"],[608,"Zen Michalski","OT","Indiana"],[609,"Nyland Green","CB","Arizona State"],[610,"Reid Carrico","LB","West Virginia"],[611,"Zaire Patterson","EDGE","Clemson"],[612,"Kadarius Calloway","RB","New Mexico State"],[613,"Terrence Ferguson II","IOL","Syracuse"],[614,"L.J. Johnson Jr.","RB","California"],[615,"Bryce Carter","DL","Texas State"],[616,"Deion Colzie","WR","Miami (OH)"],[617,"Prince Kollie","LB","Vanderbilt"],[618,"Preston Stone","QB","Northwestern"],[619,"Teddy Prochazka","OT","Nebraska"],[620,"Ty Thompson","TE","Tulane"],[621,"Raesjon Davis","LB","Oregon State"],[622,"Christian Leary","WR","Western Michigan"],[623,"Savion Byrd","IOL","SMU"],[624,"Armoni Goodwin","RB","UT Martin"],[625,"Jaylin Davies","CB","Oklahoma State"],[626,"Jonathan Jefferson","DL","SMU"],[627,"Keanu Koht","EDGE","Vanderbilt"],[628,"Tywone Malone","DL","Ohio State"],[629,"Dacari Collins","WR","Louisville"],[630,"Kelvin Gilliam","DL","Virginia Tech"],[631,"Raheem Anderson","IOL","Western Michigan"],[632,"Keli Lawson","LB","UCF"],[633,"Elliot Donald","DL","Pittsburgh"],[634,"Marcus Burris","DL","Memphis"],[635,"Jordan Favors","S","Appalachian State"],[636,"Barika Kpeenu","RB","North Dakota State"],[637,"Ryan Mosesso","OT","UMass"],[638,"Mason Murphy","OT","Auburn"],[639,"Logan Diggs","RB","Mississippi"],[640,"Dorion Strawn","OT","Texas State"],[641,"Shyheim Brown","S","Florida State"],[642,"Joseph Manjack IV","WR","TCU"],[643,"Tiaoalii Savea","DL","Arizona"],[644,"Jared Brown","WR","South Carolina"],[645,"Jason Henderson","LB","Old Dominion"],[646,"Daylan Carnell","S","Missouri"],[647,"Jayden Thomas","WR","Virginia"],[648,"Devean Deal","EDGE","TCU"],[649,"Alton McCaskill IV","RB","Sam Houston State"],[650,"Andrel Anthony","WR","Duke"],[651,"Jerand Bradley","WR","Kansas State"],[652,"Sean Brown","LB","NC State"],[653,"Dylan Rosiek","LB","Illinois"],[654,"Khordae Sydnor","EDGE","Vanderbilt"],[655,"Chamon Metayer","TE","Arizona State"],[656,"Darian Chestnut","CB","Syracuse"],[657,"Roy Williams","EDGE","Northern Illinois"],[658,"Cade Zimmerly","IOL","Bowling Green"],[659,"Ashton Grable","IOL","Florida A&M"],[660,"Bruno Onwuazor","OT","Virginia State"],[661,"Kamryn Waites","IOL","Florida"],[662,"Ross James","P","Oregon"],[663,"Bert Auburn","K","Miami (FL)"],[664,"Jeff Sims","QB","Arizona State"],[665,"Xavion Alford","S","Arizona State"],[666,"Bangally Kamara","LB","Kansas"],[667,"Chad Lindberg","IOL","North Carolina"],[668,"Zykeivous Walker","DL","Auburn"],[669,"Reggie Grimes","EDGE","Memphis"],[670,"Stephen Dix Jr.","LB","Arkansas"],[671,"Dominic Bailey","EDGE","Tennessee"],[672,"E.J. Smith","RB","Texas A&M"],[673,"Tosh Baker","OT","Notre Dame"],[674,"Aki Ogunbiyi","IOL","Colorado"],[675,"Demon Clowney","EDGE","South Carolina"],[676,"Roydell Williams","RB","Florida State"],[677,"Drew Pyne","QB","Bowling Green"],[678,"Key Lawrence","CB","UCLA"],[679,"Turner Corcoran","IOL","Nebraska"],[680,"Tyler Van Dyke","QB","SMU"],[681,"Malcolm Greene","S","UMass"],[682,"Jalen Berger","RB","UCLA"],[683,"Cam Porter","RB","Northwestern"],[684,"Jahmeer Carter","DL","Virginia"],[685,"Ja'Mori Maclin","WR","Kentucky"],[686,"Nick Dawkins","IOL","Penn State"],[687,"Jordan White","IOL","Vanderbilt"],[688,"Payton Zdroik","DL","Air Force"],[689,"D.J. Graham","CB","Kansas"],[690,"Ben Bell","EDGE","Virginia Tech"],[691,"Nate Rutchena","TE","UC Davis"],[692,"Leon Lowery Jr.","LB","Illinois"],[693,"Gilber Edmond","EDGE","South Carolina"],[694,"Courtland Ford","OT","UCLA"],[695,"Dominic Richardson","RB","Tulsa"],[696,"Jimari Butler","EDGE","LSU"],[697,"Devin Neal","S","Virginia"],[698,"Will Shaffer","LB","Abilene Christian"],[699,"Luke Petitbon","IOL","Florida State"],[700,"Stefon Thompson","LB","Florida State"],[701,"Xavier Hill","IOL","Colorado"],[702,"Tyree Skipper","S","Louisiana-Lafayette"],[703,"Tay Yanta II","IOL","North Texas"],[704,"Matthew Sluka","QB","James Madison"],[705,"Sabastian Harsh","DL","NC State"],[706,"Cade McNamara","QB","East Tennessee State"],[707,"Donavon Greene","WR","Virginia Tech"],[708,"Ja'Varrius Johnson","WR","UCF"],[709,"Zach Calzada","QB","Kentucky"],[710,"Antonio Clary","S","Virginia"],[711,"Isheem Young","S","Memphis"],[712,"Ben Coleman","IOL","Arizona State"],[713,"Matthew Bedford","OT","Oregon"],
];

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log("🏈 Fetching CFBD stats...\n");

  // Step 1: Pull all player stats for each year (4 API calls total)
  const allStatsByYear = {};
  for (const year of YEARS) {
    console.log(`📅 Fetching ${year} season stats...`);
    const data = await apiFetch(`/stats/player/season?year=${year}`);
    if (data) {
      allStatsByYear[year] = data;
      console.log(`   ✓ ${data.length.toLocaleString()} stat rows`);
    }
    await sleep(RATE_MS);
  }

  // Step 2: Also fetch usage stats (for targets, snaps, etc.)
  const usageByYear = {};
  for (const year of YEARS) {
    console.log(`📊 Fetching ${year} usage stats...`);
    const data = await apiFetch(`/player/usage?year=${year}`);
    if (data) {
      usageByYear[year] = data;
      console.log(`   ✓ ${data.length.toLocaleString()} usage rows`);
    }
    await sleep(RATE_MS);
  }

  // Step 3: Build player stat lookup: normName+normSchool → {year → {category: {statType: value}}}
  console.log("\n🔧 Building stat index...");
  const statIndex = {}; // key: `${normName}|${normSchool}` → {year → {cat:type:val}}

  for (const [year, rows] of Object.entries(allStatsByYear)) {
    for (const row of rows) {
      if (!row.player || !row.team) continue;
      const key = `${normName(row.player)}|${normName(row.team)}`;
      if (!statIndex[key]) statIndex[key] = {};
      if (!statIndex[key][year]) statIndex[key][year] = {};
      const cat = row.category || "misc";
      const type = row.statType || "stat";
      if (!statIndex[key][year][cat]) statIndex[key][year][cat] = {};
      statIndex[key][year][cat][type] = row.stat;
    }
  }

  // Build usage index
  const usageIndex = {};
  for (const [year, rows] of Object.entries(usageByYear)) {
    for (const row of rows) {
      if (!row.player || !row.team) continue;
      const key = `${normName(row.player)}|${normName(row.team)}`;
      if (!usageIndex[key]) usageIndex[key] = {};
      usageIndex[key][year] = row;
    }
  }

  console.log(`   ✓ ${Object.keys(statIndex).length.toLocaleString()} unique players indexed\n`);

  // Step 4: Match each prospect and build their stats object
  console.log("🎯 Matching prospects...");
  const results = {};
  let matched = 0;
  let skipped = 0;

  for (const [rank, name, pos, school] of PROSPECTS) {
    if (FCS_SCHOOLS.has(school)) {
      console.log(`  ⚠️  FCS skip: ${name} (${school})`);
      skipped++;
      continue;
    }

    const cfbSchool = cfbdSchool(school);
    const key = `${normName(name)}|${normName(cfbSchool)}`;
    const altKey = `${normName(name)}|${normName(school)}`;

    const yearStats = statIndex[key] || statIndex[altKey] || null;
    const yearUsage = usageIndex[key] || usageIndex[altKey] || null;

    if (!yearStats) {
      // Try partial name match (e.g. "T.J." vs "TJ")
      const firstName = normName(name).split(" ")[0];
      const lastName = normName(name).split(" ").slice(-1)[0];
      const schoolNorm = normName(cfbSchool);
      const fuzzyKey = Object.keys(statIndex).find(
        (k) => k.includes(`|${schoolNorm}`) && k.includes(lastName) && k.includes(firstName.slice(0, 3))
      );
      if (fuzzyKey) {
        const fuzzyStats = statIndex[fuzzyKey];
        const fuzzyUsage = usageIndex[fuzzyKey];
        // Take most recent year with data
        const latestYear = YEARS.slice().reverse().find((y) => fuzzyStats[y]);
        if (latestYear) {
          results[String(rank)] = buildProspectStats(fuzzyStats, fuzzyUsage, pos, name, school);
          console.log(`  ~ fuzzy match: ${name} → ${fuzzyKey.split("|")[0]} (${school})`);
          matched++;
          continue;
        }
      }

      // Final fallback: match by last name + school only (handles abbreviated first names)
      const lastNameOnlyKey = Object.keys(statIndex).find(
        (k) => k.includes(`|${schoolNorm}`) && k.split("|")[0].split(" ").slice(-1)[0] === lastName
      );
      if (lastNameOnlyKey) {
        const fallbackStats = statIndex[lastNameOnlyKey];
        const fallbackUsage = usageIndex[lastNameOnlyKey];
        const latestYear = YEARS.slice().reverse().find((y) => fallbackStats[y]);
        if (latestYear) {
          results[String(rank)] = buildProspectStats(fallbackStats, fallbackUsage, pos, name, school);
          console.log(`  ~ last-name fallback: ${name} → ${lastNameOnlyKey.split("|")[0]} (${school})`);
          matched++;
          continue;
        }
      }

      console.log(`  ✗ no match: ${name} (${school})`);
      skipped++;
      continue;
    }

    results[String(rank)] = buildProspectStats(yearStats, yearUsage, pos, name, school);
    matched++;
  }

  console.log(`\n✅ Matched: ${matched} | Skipped/not found: ${skipped}`);

  // Step 5: Save output
  fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
  console.log(`\n💾 Saved to ${OUT}`);
  console.log(`   ${Object.keys(results).length} prospects with stats`);
}

function buildProspectStats(yearStats, yearUsage, pos, name, school) {
  // Take all years available, most recent first
  const years = YEARS.slice()
    .reverse()
    .filter((y) => yearStats[y]);

  if (years.length === 0) return null;

  const statsByYear = {};
  for (const y of years) {
    const s = yearStats[y] || {};
    const u = yearUsage?.[y] || null;
    statsByYear[y] = parseStats(s, u, pos);
  }

  // Career totals (sum across years)
  const career = sumCareer(statsByYear, pos);

  return { statsByYear, career, mostRecentYear: years[0] };
}

function parseStats(s, usage, pos) {
  const get = (cat, type) => {
    const v = s[cat]?.[type];
    return v !== undefined ? Number(v) : null;
  };

  const off = { ...s.passing, ...s.rushing, ...s.receiving };
  const def = { ...s.defensive };
  const kit = { ...s.kicking, ...s.punting };

  switch (pos) {
    case "QB":
      return {
        gp: get("passing", "GP"),
        completions: get("passing", "COMPLETIONS"),
        attempts: get("passing", "ATT"),
        yards: get("passing", "YDS"),
        tds: get("passing", "TD"),
        ints: get("passing", "INT"),
        pct: get("passing", "PCT"),
        ypa: get("passing", "YPA"),
        long: get("passing", "LONG"),
        rush_att: get("rushing", "CAR"),
        rush_yds: get("rushing", "YDS"),
        rush_tds: get("rushing", "TD"),
      };
    case "RB":
      return {
        gp: get("rushing", "GP"),
        carries: get("rushing", "CAR"),
        rush_yds: get("rushing", "YDS"),
        rush_tds: get("rushing", "TD"),
        rush_avg: get("rushing", "YPC"),
        long: get("rushing", "LONG"),
        receptions: get("receiving", "REC"),
        rec_yds: get("receiving", "YDS"),
        rec_tds: get("receiving", "TD"),
      };
    case "WR":
    case "TE":
      return {
        gp: get("receiving", "GP"),
        receptions: get("receiving", "REC"),
        rec_yds: get("receiving", "YDS"),
        rec_tds: get("receiving", "TD"),
        rec_avg: get("receiving", "YPR"),
        long: get("receiving", "LONG"),
        targets: usage?.total?.totalOpportunities ?? null,
      };
    case "OT":
    case "IOL":
      // Offensive linemen — no tracked stats in CFBD; return gp only
      return { gp: null, note: "OL stats not tracked by CFBD" };
    case "EDGE":
    case "DL":
    case "LB":
    case "CB":
    case "S":
      return {
        gp: get("defensive", "GP"),
        tackles: get("defensive", "TOT"),
        solo: get("defensive", "SOLO"),
        tfl: get("defensive", "TFL"),
        sacks: get("defensive", "SACKS"),
        ints: get("defensive", "INT"),
        pbu: get("defensive", "PD"),
        forced_fumbles: get("defensive", "FF"),
        fumbles_recovered: get("defensive", "FR"),
        td: get("defensive", "TD"),
        qb_hurries: get("defensive", "QB HUR"),
      };
    case "K":
      return {
        gp: get("kicking", "GP"),
        fgm: get("kicking", "FGM"),
        fga: get("kicking", "FGA"),
        fg_pct: get("kicking", "PCT"),
        long: get("kicking", "LONG"),
        xpm: get("kicking", "XPM"),
        xpa: get("kicking", "XPA"),
      };
    case "P":
      return {
        gp: get("punting", "GP"),
        punts: get("punting", "NO"),
        yds: get("punting", "YDS"),
        avg: get("punting", "YPP"),
        long: get("punting", "LONG"),
        inside_20: get("punting", "In 20"),
        touchbacks: get("punting", "TB"),
      };
    default:
      return s;
  }
}

function sumCareer(statsByYear, pos) {
  const years = Object.keys(statsByYear);
  if (years.length === 0) return null;

  const sumFields = [
    "completions","attempts","yards","tds","ints","rush_att","rush_yds","rush_tds",
    "carries","receptions","rec_yds","rec_tds","targets",
    "tackles","solo","tfl","sacks","pbu","forced_fumbles","fumbles_recovered","td","qb_hurries",
    "fgm","fga","xpm","xpa","punts","yds","gp",
  ];
  const avgFields = ["pct","ypa","rush_avg","rec_avg","fg_pct","avg","long"];

  const career = {};
  for (const f of sumFields) {
    const vals = years.map((y) => statsByYear[y][f]).filter((v) => v !== null && v !== undefined);
    if (vals.length > 0) career[f] = vals.reduce((a, b) => a + b, 0);
  }
  for (const f of avgFields) {
    const vals = years.map((y) => statsByYear[y][f]).filter((v) => v !== null && v !== undefined);
    if (vals.length > 0) career[f] = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  }
  career.seasons = years.length;
  return career;
}

main().catch(console.error);
