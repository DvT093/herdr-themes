// Emoji with Dutch and English search words, grouped like Notion's picker.
// suggest(name) picks the ones whose words match the space's name.

export const GROUPS = [
  ["Work", [
    ["💼", "werk work job business zakelijk kantoor office"],
    ["🎯", "doel target goal focus sourcing recruiting werving talent hunt"],
    ["🔍", "zoeken search sourcing onderzoek research find vinden"],
    ["🧲", "magneet magnet talent werving recruiting aantrekken attract"],
    ["🤝", "deal partner samenwerking collaboration klant client hire hiring"],
    ["👥", "team mensen people squad groep group users talent"],
    ["🧑‍💼", "recruiter manager talent kandidaat candidate hr"],
    ["📈", "groei growth stats data analytics kpi metrics"],
    ["📊", "dashboard rapport report data chart grafiek"],
    ["📋", "lijst list todo taken tasks checklist board planning"],
    ["🗂️", "map folder archief archive generic algemeen general"],
    ["📁", "folder map files bestanden"],
    ["📝", "notitie note notes schrijven write docs document"],
    ["📌", "pin vast belangrijk important"],
    ["📅", "agenda calendar planning datum date schedule"],
    ["⏱️", "tijd time timer timeline tijdlijn"],
    ["💬", "chat praten talk berichten messages generic algemeen general slack"],
    ["📣", "marketing aankondiging announce campagne campaign"],
    ["💡", "idee idea concept innovatie innovation"],
    ["🧭", "richting direction strategie strategy kompas compass navigatie"],
    ["🏢", "bedrijf company organisatie organization corporate"],
    ["💰", "geld money finance financien budget betalen pay"],
    ["🧾", "factuur invoice bon receipt administratie admin"],
    ["📦", "pakket package release ship product"],
    ["🚀", "launch lanceren release ship startup snel fast"],
    ["🏆", "winnen win prijs award succes success"],
    ["🧠", "brein brain denken think ai kennis knowledge"],
  ]],
  ["Design", [
    ["🎨", "design ontwerp kunst art kleur color squad visual"],
    ["✨", "experience ervaring magie magic nieuw new polish shine talent"],
    ["🌟", "ster star talent experience highlight"],
    ["🖌️", "kwast brush tekenen paint design"],
    ["✏️", "potlood pencil schets sketch wireframe"],
    ["📐", "layout grid meten measure spacing"],
    ["🧩", "puzzel puzzle component componenten onderdeel module"],
    ["🖼️", "beeld image picture frame artifact"],
    ["🪄", "toverstaf wand magic ai generate"],
    ["🧪", "test experiment lab prototype"],
    ["👀", "kijken look review feedback"],
    ["🎭", "theater persona rol role"],
  ]],
  ["Tech", [
    ["💻", "laptop code computer dev developer programmeren"],
    ["🖥️", "desktop scherm screen monitor"],
    ["⌨️", "toetsenbord keyboard typen terminal shell"],
    ["🛠️", "tools gereedschap bouwen build fix tooling"],
    ["🔧", "moersleutel wrench fix config instellingen settings"],
    ["⚙️", "tandwiel gear settings instellingen engine systeem system"],
    ["🐛", "bug fout error debug"],
    ["🤖", "robot ai agent bot claude automatisering automation"],
    ["🔌", "plugin stekker connect integratie integration api"],
    ["🌐", "web internet site website browser"],
    ["☁️", "cloud server vps hosting"],
    ["🗄️", "database data opslag storage"],
    ["🔒", "beveiliging security slot lock privé private"],
    ["🧬", "dna reverse engineering rea analyse analysis"],
    ["📱", "mobiel mobile app telefoon phone ios android"],
    ["🔗", "link url koppeling chain"],
  ]],
  ["Hobby", [
    ["🎮", "game gaming games spel spelen play controller xbox playstation rea"],
    ["🕹️", "joystick arcade retro game gaming"],
    ["👾", "alien retro game pixel gaming"],
    ["🎲", "dobbelsteen dice bordspel boardgame random"],
    ["🎬", "film movie video cinema bioscoop premiere"],
    ["🍿", "popcorn film movie serie series kijken watch"],
    ["🎵", "muziek music song audio"],
    ["🎧", "koptelefoon headphones podcast audio"],
    ["📚", "boeken books lezen read leren learn studie study"],
    ["📷", "camera foto photo fotografie photography"],
    ["⚽", "voetbal football soccer sport"],
    ["🏃", "rennen run hardlopen sport fitness"],
    ["🚴", "fietsen bike cycling fiets"],
    ["✈️", "reizen travel vliegen vakantie holiday trip"],
    ["🏕️", "kamperen camping vakantie holiday"],
    ["🌱", "plant tuin garden groei grow oogst"],
    ["🥕", "groente vegetable oogst harvest tuinderij"],
    ["🍳", "koken cook cooking eten food recept recipe"],
    ["☕", "koffie coffee pauze break"],
  ]],
  ["Home", [
    ["🏠", "huis home thuis house privé personal"],
    ["👶", "baby kind kinderen child kids"],
    ["❤️", "liefde love relatie relationship hart heart"],
    ["👨‍👩‍👧‍👦", "gezin family familie"],
    ["🚗", "auto car garage mini outlander"],
    ["🔋", "batterij battery energie energy warmtepomp"],
    ["🧹", "schoonmaken clean opruimen tidy"],
    ["🛒", "boodschappen shopping kopen buy aankoop purchase"],
    ["🩺", "dokter doctor huisarts gezondheid health zorg"],
    ["🎓", "school opleiding training cursus course leren learn"],
    ["🧑‍🏫", "les teach trainer training workshop"],
    ["✉️", "mail email post brief letter"],
  ]],
  ["Symbols", [
    ["🔥", "vuur fire hot urgent heet"],
    ["⚡", "snel fast bliksem lightning energie power"],
    ["⭐", "ster star favoriet favorite"],
    ["✅", "klaar done check af"],
    ["❓", "vraag question help"],
    ["💎", "diamant diamond premium waarde value"],
    ["🌈", "regenboog rainbow kleur color"],
    ["🌊", "golf wave zee sea flow"],
    ["🌙", "maan moon nacht night owls"],
    ["☀️", "zon sun dag day ochtend morning"],
    ["🦉", "uil owl night owls nacht"],
    ["🐝", "bij bee druk busy"],
    ["🦊", "vos fox slim clever"],
    ["🐙", "octopus github multi"],
    ["🍀", "geluk luck klaver"],
    ["🧊", "ijs ice cool koud"],
    ["🪴", "plant groen green calm rust"],
    ["🔴", "rood red"],
    ["🟠", "oranje orange"],
    ["🟡", "geel yellow"],
    ["🟢", "groen green"],
    ["🔵", "blauw blue"],
    ["🟣", "paars purple"],
  ]],
];

export const ALL = GROUPS.flatMap(([, list]) => list);

const words = (s) => (s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length >= 2);

// Best matches for a space's name, best first. A word in the name that equals
// a search word counts most; one that starts it counts less.
export function suggest(name, n = 6) {
  const ws = words(name);
  const scored = ALL.map(([e, keys], i) => {
    const ks = keys.split(" ");
    let score = 0;
    ws.forEach((w, at) => {
      const weight = at === 0 ? 1.5 : 1; // the first word says the most
      if (ks.includes(w)) score += 3 * weight;
      else if (w.length >= 3 && ks.some((k) => k.startsWith(w) || w.startsWith(k) && k.length >= 4)) score += 1 * weight;
    });
    return { e, score, i };
  }).filter((x) => x.score > 0);
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  const out = scored.slice(0, n).map((x) => x.e);
  for (const e of ["💬", "🗂️", "✨", "🚀", "💡", "🎯"]) if (out.length < n && !out.includes(e)) out.push(e);
  return out;
}

// Typed search: a pasted emoji is the answer itself; words search the
// hand-picked list first, then every emoji by its Dutch and English names.
const PASTED = /\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}\uFE0F?)*|[\u{1F1E6}-\u{1F1FF}]{2}/gu;
export function search(q, every = []) {
  const pasted = [...new Set(q.match(PASTED) ?? [])];
  if (pasted.length) return pasted;
  const ws = words(q);
  if (!ws.length) return null;
  const hit = (keys) => ws.every((w) => keys.split(" ").some((k) => k.startsWith(w)));
  const out = new Set(ALL.filter(([, keys]) => hit(keys)).map(([e]) => e));
  for (const [e, keys] of every) {
    if (out.size >= 120) break;
    if (hit(keys)) out.add(e);
  }
  return [...out];
}
