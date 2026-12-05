// Builds Pinkout.pptx and STORYBOARD.md (single source for the spoken script).
// Run from deck/:  npm install && NODE_PATH=./node_modules node build_pptx.js
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const SKILL = "/Users/moorthy/.claude/skills/synced/ee30dabd-ebd4-49d4-8f55-de0bb31f1cc7_91f3a213-1cb6-4602-88f2-558f8735f4c4/pptx";
const { applyTheme } = require(SKILL + "/scripts/apply_theme.js");
const JSZip = require(require.resolve("jszip", { paths: [require.resolve("pptxgenjs")] }));

const OUT = path.join(__dirname, "Pinkout.pptx");

const THEME = {
	name: "Pinkout",
	headFontFace: "Arial Rounded MT Bold",
	bodyFontFace: "Arial",
	colors: {
		dk1: "3B0A45", lt1: "FFFFFF", dk2: "3B0A45", lt2: "FFBAFF",
		accent1: "F23DCB", accent2: "FFE27A", accent3: "FF9EEA",
		accent4: "5FA8FF", accent5: "6FD884", accent6: "FFA94F",
		hlink: "F23DCB", folHlink: "3B0A45",
	},
};

// ---------------------------------------------------------------- script
const SCRIPT = [
	{
		t: "0:00 – 0:10", secs: 10, name: "Title",
		screen: "PINKOUT wordmark, the tagline card “A first-person paint brawl for the whole room.”, a white-ringed crosshair over a hot-pink orb with paint splats, “Draki Pink Hackathon · Dec 4, 2026”.",
		say: "Hi, I'm NarasingaMoorthy. This is Pinkout. A first-person paint brawl for the whole room. Get your phones out. You'll need them in a minute.",
	},
	{
		t: "0:10 – 0:25", secs: 15, name: "The problem",
		screen: "A card full of little phones on the left. Three crossed-out cards on the right: needs a TV, needs an install or account, stops at about 8 players.",
		say: "Every hackathon, meetup and classroom starts the same way. A room full of strangers, staring at their phones. Party games could fix that. But they need a TV. They need an install or an account. And they usually stop at about eight players.",
	},
	{
		t: "0:25 – 0:37", secs: 12, name: "The idea",
		screen: "Huge words: “Scan. Turn. Aim. Splat.” Under them: “The whole room in one first-person arena.” A gold “45 seconds” badge and an “Up to 500 players per room” pill.",
		say: "Pinkout needs only the phones in your hands. Scan. Turn. Aim. Splat. A round is forty-five seconds. And the whole room, up to five hundred players, is in one first-person arena.",
	},
	{
		t: "0:37 – 0:52", secs: 15, name: "How it plays",
		screen: "Four numbered step cards: host shows a QR, everyone scans and is standing in the arena, turn your body to aim and tap to splat, podium plus rematch.",
		say: "The host shows a QR code. Everyone scans. Seconds later you are standing in the same pink arena. Turn your body to aim. Tap to splat orbs, and each other. Then a podium, and an instant rematch.",
	},
	{
		t: "0:52 – 2:02", secs: 70, name: "LIVE DEMO",
		screen: "Huge text: “Scan the QR on my phone. Let's play.” next to a QR-style placeholder. The real QR is on your phone. This slide stays up for the whole round.",
		say: "Enough slides. Scan the QR on my phone. Just point your camera at it. No install, no account. When it asks for motion access, tap allow. [Hold the phone out to each judge. Wait until they are in the lobby, about 15 seconds.] Everyone in? Stand up if you can. Starting now. [Tap Start. The round is 45 seconds. Talk over it:] Turn your whole body to aim. Tap anywhere to fire. Pink orbs are a hundred. Gold orbs are three hundred. The orbs are shared, so be first. Splat a person for one fifty. If your screen goes pink, somebody got you. Your rank is at the top. [Round ends.] And there's the podium. That line about the winner came from an AI shoutcaster.",
	},
	{
		t: "2:02 – 2:15", secs: 13, name: "What makes it addictive",
		screen: "Four chunky cards: Shared orbs, Splat your friends, Live rank, Instant rematch.",
		say: "Here's why you were all spinning. The orbs are shared, so you race the room for every one. You can splat your friends. Your rank is live the whole time. And one tap restarts the whole room.",
	},
	{
		t: "2:15 – 2:28", secs: 13, name: "Pink is the game, not the paint",
		screen: "Three cards: The world (#FFBAFF sky, fog, arena, UI), The paint (every shot is pink), The win (turn everyone else's screen pink).",
		say: "The rules say pink must be the primary colour. Here, pink is the game, not the paint. It's the sky and the arena. It's what you fire. And you win by turning everyone else's screen pink.",
	},
	{
		t: "2:28 – 2:43", secs: 15, name: "Under the hood",
		screen: "Architecture diagram: Phones ↔ WebSocket ↔ Node.js game server → optional LLM shoutcaster. Three stat cards: 29 checks, 40 simulated phones, 0 build steps.",
		say: "Under the hood it's one Node server and WebSockets. The client is one HTML file plus three.js. No build step. Each phone reports its shot. The server owns every orb, score and splat. Twenty-nine automated checks pass, with forty simulated phones.",
	},
	{
		t: "2:43 – 2:53", secs: 10, name: "Where it could go next",
		screen: "An “ideas, not built yet” tag and three cards: event icebreaker, brandable arenas, team modes.",
		say: "Where could it go next? An icebreaker for events, classrooms and offsites. Arenas in any brand's colour. And team modes. None of that is built yet.",
	},
	{
		t: "2:53 – 3:00", secs: 7, name: "Close",
		screen: "“Splat the room pink.”, github.com/vnmoorthy/pinkout, thank you, and the crosshair-and-orb one last time.",
		say: "Pinkout. Built with Cursor in one evening. Go splat the room pink. Thank you.",
	},
];

// ---------------------------------------------------------------- deck
const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625 in
pres.title = "Pinkout";
pres.author = "NarasingaMoorthy";
pres.subject = "Draki Pink Hackathon pitch deck";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

const C = pres.SchemeColor;
const PLUM = C.text1, WHITE = C.background1, PINK = C.background2;
const HOT = C.accent1, GOLD = C.accent2, OFF = C.accent3;
const HEAD = "+mj-lt"; // theme heading font = Arial Rounded MT Bold
const RR = pres.ShapeType.roundRect;
const ST = pres.ShapeType;

const footer = () => ({ text: { text: "PINKOUT", options: { x: 0.5, y: 5.17, w: 2, h: 0.28, fontSize: 10, fontFace: HEAD, color: PLUM, margin: 0, charSpacing: 2 } } });
const slideNo = () => ({ x: 8.9, y: 5.17, w: 0.6, h: 0.28, fontSize: 10, fontFace: "Arial", color: "3B0A45", align: "right", margin: 0 });
const titlePh = (o) => ({ placeholder: { options: Object.assign({ name: "title", type: "title", bold: false, color: PLUM, align: "left", margin: 0 }, o), text: "" } });

pres.defineSlideMaster({ title: "TITLE", background: { color: PINK }, objects: [titlePh({ x: 0.5, y: 0.7, w: 5.6, h: 1.35, fontSize: 80, valign: "middle" })] });
pres.defineSlideMaster({ title: "CONTENT", background: { color: PINK }, slideNumber: slideNo(), objects: [footer(), titlePh({ x: 0.5, y: 0.35, w: 9, h: 0.75, fontSize: 32, valign: "middle" })] });
pres.defineSlideMaster({ title: "STATEMENT", background: { color: PINK }, slideNumber: slideNo(), objects: [footer(), titlePh({ x: 0.5, y: 1.05, w: 5.7, h: 2.9, fontSize: 40, valign: "top" })] });
pres.defineSlideMaster({ title: "DEMO", background: { color: PINK }, slideNumber: slideNo(), objects: [footer(), titlePh({ x: 0.5, y: 1.05, w: 5.5, h: 2.95, fontSize: 54, valign: "top" })] });

// ---------------------------------------------------------------- helpers
function T(s, text, o) {
	s.addText(text, Object.assign({ isTextBox: true, margin: 0, color: PLUM, fontSize: 14, valign: "middle", align: "left" }, o));
}
// neo-brutalist card: hard offset shadow + 3pt plum outline
function card(s, x, y, w, h, o = {}) {
	const r = o.r === undefined ? 0.16 : o.r, off = o.off === undefined ? 0.07 : o.off;
	s.addShape(RR, { x: x + off, y: y + off, w, h, rectRadius: r, fill: { color: o.shadow || PLUM }, line: { color: o.shadow || PLUM, width: 3 }, objectName: (o.name || "Card") + " shadow" });
	s.addShape(RR, { x, y, w, h, rectRadius: r, fill: { color: o.fill || WHITE }, line: { color: PLUM, width: 3 }, objectName: o.name || "Card" });
}
function dot(s, x, y, d, fill, text, o = {}) {
	s.addShape(ST.ellipse, { x: x + 0.04, y: y + 0.04, w: d, h: d, fill: { color: PLUM }, line: { color: PLUM, width: 2 }, objectName: "Badge shadow" });
	s.addShape(ST.ellipse, { x, y, w: d, h: d, fill: { color: fill }, line: { color: PLUM, width: 2.5 }, objectName: "Badge" });
	if (text) T(s, text, Object.assign({ x, y, w: d, h: d, align: "center", fontFace: HEAD, fontSize: 16, color: WHITE }, o));
}
function phone(s, x, y, w, h, screen) {
	s.addShape(RR, { x, y, w, h, rectRadius: w * 0.22, fill: { color: PLUM }, line: { color: PLUM, width: 1 }, objectName: "Phone" });
	s.addShape(RR, { x: x + w * 0.12, y: y + h * 0.1, w: w * 0.76, h: h * 0.8, rectRadius: w * 0.1, fill: { color: screen || OFF }, line: { color: PLUM, width: 0.5 }, objectName: "Phone screen" });
}
// ---- the motif: paint splats, a faceted hot-pink orb with a plum outline, a white-ringed crosshair
function splat(s, cx, cy, r, color) {
	s.addShape(ST.irregularSeal2, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill: { color: color || OFF }, line: { color: PLUM, width: r > 0.45 ? 3 : 1.5 }, objectName: "Paint splat" });
}
function drop(s, cx, cy, r, color) {
	s.addShape(ST.ellipse, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill: { color: color || OFF }, line: { color: PLUM, width: r > 0.1 ? 2.5 : 1.5 }, objectName: "Paint drop" });
}
function orb(s, cx, cy, r, color) {
	const lw = r > 0.6 ? 3 : 2;
	s.addShape(ST.decagon, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, fill: { color: color || HOT }, line: { color: PLUM, width: lw }, objectName: "Orb" });
	s.addShape(ST.hexagon, { x: cx - 0.62 * r, y: cy - 0.55 * r, w: 1.24 * r, h: 1.1 * r, fill: { color: WHITE, transparency: 72 }, line: { color: PLUM, width: lw / 2 }, objectName: "Orb facet" });
	s.addShape(ST.diamond, { x: cx - 0.3 * r, y: cy - 0.3 * r, w: 0.6 * r, h: 0.6 * r, fill: { color: WHITE, transparency: 50 }, line: { color: PLUM, width: lw / 2 }, objectName: "Orb facet" });
}
function crosshair(s, cx, cy, rr) {
	const big = rr > 0.5, under = big ? 9 : 5, over = big ? 4.5 : 2.5;
	[[PLUM, under], [WHITE, over]].forEach(([col, w]) => {
		s.addShape(ST.ellipse, { x: cx - rr, y: cy - rr, w: 2 * rr, h: 2 * rr, fill: { color: WHITE, transparency: 100 }, line: { color: col, width: w }, objectName: "Crosshair ring" });
		const a = rr * 0.7, b = rr * 1.38;
		[-1, 1].forEach((d) => {
			s.addShape(ST.line, { x: d < 0 ? cx - b : cx + a, y: cy, w: b - a, h: 0, line: { color: col, width: w }, objectName: "Crosshair tick" });
			s.addShape(ST.line, { x: cx, y: d < 0 ? cy - b : cy + a, w: 0, h: b - a, line: { color: col, width: w }, objectName: "Crosshair tick" });
		});
	});
	const dr = rr * 0.1;
	s.addShape(ST.ellipse, { x: cx - dr, y: cy - dr, w: 2 * dr, h: 2 * dr, fill: { color: WHITE }, line: { color: PLUM, width: big ? 2 : 1 }, objectName: "Crosshair dot" });
}
function motif(s, cx, cy, r) {
	splat(s, cx - 0.72 * r, cy - 0.8 * r, 0.62 * r, OFF);
	splat(s, cx + 0.85 * r, cy + 0.8 * r, 0.5 * r, WHITE);
	drop(s, cx + 1.25 * r, cy - 0.75 * r, 0.13 * r, OFF);
	drop(s, cx - 1.3 * r, cy + 0.55 * r, 0.1 * r, WHITE);
	drop(s, cx - 1.05 * r, cy + 0.95 * r, 0.06 * r, OFF);
	orb(s, cx, cy, r);
	crosshair(s, cx, cy, r * 0.62);
}
// QR-style placeholder (NOT a real code): white card, plum modules, three corner finders
function qr(s, x, y, size, n) {
	const big = size > 2, pad = size * 0.09, cell = (size - 2 * pad) / n, m = cell * 0.82;
	card(s, x, y, size, size, { shadow: HOT, r: size * 0.09, off: big ? 0.1 : 0.05, name: "QR placeholder" });
	const inFinder = (i, j) => (i < 3 && j < 3) || (i < 3 && j >= n - 3) || (i >= n - 3 && j < 3);
	const mid = (n - 1) / 2;
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
		if (inFinder(i, j) || (Math.abs(i - mid) <= 1 && Math.abs(j - mid) <= 1)) continue;
		if ((i * 7 + j * 13 + i * j) % 5 > 1) continue;
		s.addShape(RR, { x: x + pad + j * cell, y: y + pad + i * cell, w: m, h: m, rectRadius: m * 0.2, fill: { color: PLUM }, line: { color: PLUM, width: 0.5 }, objectName: "QR module" });
	}
	[[0, 0], [0, n - 3], [n - 3, 0]].forEach(([i, j]) => {
		const fx = x + pad + j * cell, fy = y + pad + i * cell, f = cell * 2 + m;
		s.addShape(RR, { x: fx, y: fy, w: f, h: f, rectRadius: f * 0.2, fill: { color: PLUM }, line: { color: PLUM, width: 0.5 }, objectName: "QR finder" });
		s.addShape(RR, { x: fx + f * 0.2, y: fy + f * 0.2, w: f * 0.6, h: f * 0.6, rectRadius: f * 0.1, fill: { color: WHITE }, line: { color: WHITE, width: 0.5 }, objectName: "QR finder" });
		s.addShape(RR, { x: fx + f * 0.34, y: fy + f * 0.34, w: f * 0.32, h: f * 0.32, rectRadius: f * 0.06, fill: { color: HOT }, line: { color: HOT, width: 0.5 }, objectName: "QR finder" });
	});
	orb(s, x + size / 2, y + size / 2, cell * 1.25);
}

const add = (i, masterName) => {
	const s = pres.addSlide({ masterName });
	s.addNotes(SCRIPT[i].say);
	return s;
};

// ------------------------------------------------ 1. Title
{
	const s = add(0, "TITLE");
	s.addText("PINKOUT", { placeholder: "title" });
	card(s, 0.5, 2.2, 5.2, 1.15, { name: "Tagline card" });
	T(s, "A first-person paint brawl\nfor the whole room.", { x: 0.75, y: 2.2, w: 4.8, h: 1.15, fontFace: HEAD, fontSize: 22 });
	T(s, "Scan. Turn. Aim. Splat everyone pink in 45 seconds.", { x: 0.5, y: 3.6, w: 5.6, h: 0.36, fontSize: 15, bold: true });
	T(s, "Draki Pink Hackathon · Dec 4, 2026", { x: 0.5, y: 4.15, w: 5.4, h: 0.4, fontSize: 17, bold: true });
	T(s, "San Francisco · Built by NarasingaMoorthy", { x: 0.5, y: 4.55, w: 5.4, h: 0.35, fontSize: 14 });
	motif(s, 7.75, 2.45, 1.25);
	card(s, 6.45, 4.42, 2.6, 0.48, { fill: GOLD, r: 0.24, off: 0.05, name: "Controls tag" });
	T(s, "Turn to aim. Tap to splat.", { x: 6.45, y: 4.42, w: 2.6, h: 0.48, align: "center", fontSize: 13, bold: true });
}

// ------------------------------------------------ 2. Problem
{
	const s = add(1, "CONTENT");
	s.addText("A room of strangers stays awkward", { placeholder: "title" });
	card(s, 0.5, 1.4, 4.1, 3.3, { name: "Room of phones" });
	for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) phone(s, 0.88 + c * 0.7, 1.72 + r * 1.0, 0.44, 0.8, (r + c) % 3 === 0 ? WHITE : OFF);
	T(s, "Hackathons, meetups, classrooms, offsites, parties", { x: 0.8, y: 3.75, w: 3.5, h: 0.75, fontSize: 14, bold: true, align: "center" });
	["Needs a TV or big screen", "Needs an install or an account", "Stops at about 8 players"].forEach((p, i) => {
		const y = 1.4 + i * 1.2;
		card(s, 5.0, y, 4.5, 0.9, { name: "Problem card" });
		dot(s, 5.2, y + 0.2, 0.5, HOT, "×", { fontSize: 22 });
		T(s, p, { x: 5.9, y, w: 3.5, h: 0.9, fontFace: HEAD, fontSize: 17 });
	});
}

// ------------------------------------------------ 3. Idea
{
	const s = add(2, "DEMO");
	s.addText("Scan. Turn.\nAim. Splat.", { placeholder: "title" });
	T(s, "The whole room in one first-person arena.", { x: 0.5, y: 3.05, w: 5.6, h: 0.45, fontFace: HEAD, fontSize: 18 });
	T(s, "No app install. No account. Only phones.", { x: 0.5, y: 4.2, w: 5.4, h: 0.4, fontSize: 16, bold: true });
	s.addShape(ST.ellipse, { x: 6.6, y: 0.95, w: 2.6, h: 2.6, fill: { color: PLUM }, line: { color: PLUM, width: 3 }, objectName: "Timer shadow" });
	s.addShape(ST.ellipse, { x: 6.5, y: 0.85, w: 2.6, h: 2.6, fill: { color: GOLD }, line: { color: PLUM, width: 3 }, objectName: "Timer badge" });
	T(s, "45", { x: 6.5, y: 1.15, w: 2.6, h: 1.4, align: "center", fontFace: HEAD, fontSize: 88 });
	T(s, "seconds", { x: 6.5, y: 2.5, w: 2.6, h: 0.45, align: "center", fontFace: HEAD, fontSize: 20 });
	card(s, 6.1, 3.95, 3.4, 0.65, { r: 0.32, name: "Capacity pill" });
	T(s, "Up to 500 players per room", { x: 6.1, y: 3.95, w: 3.4, h: 0.65, align: "center", fontSize: 15, bold: true });
}

// ------------------------------------------------ 4. How it plays
{
	const s = add(3, "CONTENT");
	s.addText("How it plays", { placeholder: "title" });
	const steps = [
		["Host shows QR", "Plus a 4-letter room code"],
		["Everyone scans", "And is standing in the arena"],
		["Turn, aim, splat", "Turn your body, tap to hit orbs and people"],
		["Podium + rematch", "The whole room restarts"],
	];
	steps.forEach(([h, sub], i) => {
		const x = 0.5 + i * 2.333, y = 1.5, w = 2.0;
		card(s, x, y, w, 3.2, { name: "Step " + (i + 1) });
		const vy = y + 0.42; // visual zone: 1.3 tall
		if (i === 0) qr(s, x + 0.4, vy, 1.2, 9);
		if (i === 1) [0, 1, 2].forEach((k) => phone(s, x + 0.3 + k * 0.5, vy + 0.15 + (k === 1 ? -0.12 : 0), 0.42, 0.85, k === 1 ? PINK : OFF));
		if (i === 2) { splat(s, x + 0.55, vy + 0.3, 0.32, OFF); orb(s, x + 1.0, vy + 0.65, 0.5); crosshair(s, x + 1.0, vy + 0.65, 0.31); }
		if (i === 3) {
			[[0, 0.7, WHITE, "2"], [1, 1.1, GOLD, "1"], [2, 0.5, OFF, "3"]].forEach(([k, hh, col, n]) => {
				s.addShape(RR, { x: x + 0.35 + k * 0.45, y: vy + 1.25 - hh, w: 0.4, h: hh, rectRadius: 0.06, fill: { color: col }, line: { color: PLUM, width: 2 }, objectName: "Podium step" });
				T(s, n, { x: x + 0.35 + k * 0.45, y: vy + 1.25 - hh, w: 0.4, h: 0.4, align: "center", fontFace: HEAD, fontSize: 14 });
			});
		}
		dot(s, x - 0.14, y - 0.16, 0.5, HOT, String(i + 1));
		T(s, h, { x: x + 0.05, y: y + 1.95, w: w - 0.1, h: 0.45, align: "center", fontFace: HEAD, fontSize: 14 });
		T(s, sub, { x: x + 0.15, y: y + 2.4, w: w - 0.3, h: 0.65, align: "center", fontSize: 12, valign: "top" });
	});
}

// ------------------------------------------------ 5. Live demo
{
	const s = add(4, "DEMO");
	card(s, 0.5, 0.4, 1.9, 0.48, { fill: HOT, r: 0.24, off: 0.05, name: "Live demo tag" });
	T(s, "LIVE DEMO", { x: 0.5, y: 0.4, w: 1.9, h: 0.48, align: "center", fontFace: HEAD, fontSize: 15, color: WHITE });
	s.addText("Scan the QR\non my phone.\nLet's play.", { placeholder: "title" });
	T(s, "Allow motion · Turn your body to aim · Tap to fire", { x: 0.5, y: 4.2, w: 5.5, h: 0.4, fontSize: 16, bold: true });
	qr(s, 6.1, 0.95, 3.4, 9);
	T(s, "The real QR is on my phone", { x: 6.1, y: 4.5, w: 3.4, h: 0.3, align: "center", fontSize: 12, bold: true });
}

// ------------------------------------------------ 6. Addictive
{
	const s = add(5, "CONTENT");
	s.addText("What makes it addictive", { placeholder: "title" });
	const cards = [
		["300", GOLD, PLUM, "Shared orbs", "First hit takes it. Pink is 100, gold is 300."],
		["150", HOT, WHITE, "Splat your friends", "Their screen goes pink for 1.5 seconds"],
		["#3", PLUM, PINK, "Live rank", "#3 of 42, with the top 3 on screen all round"],
		["GO", OFF, PLUM, "Instant rematch", "One tap restarts the whole room"],
	];
	cards.forEach(([g, fill, ink, h, body], i) => {
		const x = 0.5 + (i % 2) * 4.65, y = 1.4 + Math.floor(i / 2) * 1.8;
		card(s, x, y, 4.35, 1.5, { name: h + " card" });
		s.addShape(RR, { x: x + 0.25, y: y + 0.25, w: 1.0, h: 1.0, rectRadius: 0.18, fill: { color: fill }, line: { color: PLUM, width: 3 }, objectName: h + " badge" });
		T(s, g, { x: x + 0.25, y: y + 0.25, w: 1.0, h: 1.0, align: "center", fontFace: HEAD, fontSize: 24, color: ink });
		T(s, h, { x: x + 1.5, y: y + 0.22, w: 2.75, h: 0.45, fontFace: HEAD, fontSize: 20 });
		T(s, body, { x: x + 1.5, y: y + 0.7, w: 2.7, h: 0.6, fontSize: 14, valign: "top" });
	});
}

// ------------------------------------------------ 7. Pink is the game
{
	const s = add(6, "CONTENT");
	s.addText("Pink is the game, not the paint", { placeholder: "title" });
	const trio = [
		["The world", "#FFBAFF is the sky, the fog, the arena and the UI"],
		["The paint", "Every shot you fire is pink"],
		["The win", "Turn everyone else's screen pink"],
	];
	trio.forEach(([h, body], i) => {
		const x = 0.5 + i * 3.1, y = 1.4;
		card(s, x, y, 2.8, 2.95, { name: h + " card" });
		if (i === 0) {
			s.addShape(RR, { x: x + 0.4, y: y + 0.25, w: 2.0, h: 1.2, rectRadius: 0.14, fill: { color: PINK }, line: { color: PLUM, width: 3 }, objectName: "Mini arena" });
			[[0.55, 0.3, 0.45], [0.95, 0.3, 0.7], [1.4, 0.35, 0.35], [1.85, 0.3, 0.55]].forEach(([dx, bw, bh], k) =>
				s.addShape(RR, { x: x + dx, y: y + 1.12 - bh, w: bw, h: bh, rectRadius: 0.04, fill: { color: k % 2 ? WHITE : OFF }, line: { color: PLUM, width: 1.5 }, objectName: "Skyline block" }));
			s.addShape(ST.line, { x: x + 0.45, y: y + 1.12, w: 1.9, h: 0, line: { color: PLUM, width: 2 }, objectName: "Arena floor" });
		}
		if (i === 1) { splat(s, x + 1.4, y + 0.85, 0.6, HOT); drop(s, x + 0.65, y + 0.5, 0.11, HOT); drop(s, x + 2.2, y + 1.25, 0.08, HOT); drop(s, x + 0.9, y + 1.3, 0.06, HOT); }
		if (i === 2) { phone(s, x + 1.05, y + 0.2, 0.7, 1.3, PINK); splat(s, x + 1.4, y + 0.85, 0.3, HOT); }
		T(s, h, { x: x + 0.15, y: y + 1.65, w: 2.5, h: 0.45, align: "center", fontFace: HEAD, fontSize: 18 });
		T(s, body, { x: x + 0.25, y: y + 2.1, w: 2.3, h: 0.7, align: "center", fontSize: 13, valign: "top" });
	});
	T(s, "Pink is the world, the ammo and the win.", { x: 0.5, y: 4.6, w: 9, h: 0.4, fontSize: 16, bold: true });
}

// ------------------------------------------------ 8. Under the hood
{
	const s = add(7, "CONTENT");
	s.addText("Under the hood", { placeholder: "title" });
	const y = 1.35, h = 2.05;
	card(s, 0.5, y, 1.9, h, { name: "Phones" });
	[0, 1, 2].forEach((k) => phone(s, 0.78 + k * 0.48, y + 0.2, 0.34, 0.62, k === 1 ? PINK : OFF));
	T(s, "Phones", { x: 0.6, y: y + 0.9, w: 1.7, h: 0.35, align: "center", fontFace: HEAD, fontSize: 16 });
	T(s, "three.js first-person client, gyroscope + touch", { x: 0.65, y: y + 1.27, w: 1.6, h: 0.65, align: "center", fontSize: 10.5, valign: "top" });

	T(s, "WebSocket", { x: 2.47, y: y + 0.5, w: 1.03, h: 0.3, align: "center", fontSize: 11, bold: true });
	s.addShape(ST.line, { x: 2.6, y: y + 0.97, w: 0.85, h: 0, line: { color: PLUM, width: 3, beginArrowType: "triangle", endArrowType: "triangle" }, objectName: "WebSocket link" });

	card(s, 3.5, y, 3.1, h, { fill: PLUM, shadow: HOT, name: "Node.js game server" });
	T(s, "Node.js game server", { x: 3.6, y: y + 0.13, w: 2.9, h: 0.4, align: "center", fontFace: HEAD, fontSize: 17, color: PINK });
	["Rooms + seats", "Orbs + scores", "Splats + shields", "Bots"].forEach((chip, i) => {
		const cx = 3.68 + (i % 2) * 1.4, cy = y + 0.62 + Math.floor(i / 2) * 0.5;
		s.addShape(RR, { x: cx, y: cy, w: 1.32, h: 0.4, rectRadius: 0.1, fill: { color: i % 3 === 0 ? OFF : PINK }, line: { color: WHITE, width: 1 }, objectName: "Server part" });
		T(s, chip, { x: cx, y: cy, w: 1.32, h: 0.4, align: "center", fontSize: 10, bold: true });
	});
	T(s, "Authoritative · tick every 400 ms", { x: 3.6, y: y + 1.62, w: 2.9, h: 0.3, align: "center", fontSize: 10, bold: true, color: WHITE });

	T(s, "optional", { x: 6.67, y: y + 0.5, w: 0.83, h: 0.3, align: "center", fontSize: 11, bold: true });
	s.addShape(ST.line, { x: 6.75, y: y + 0.97, w: 0.7, h: 0, line: { color: PLUM, width: 3, dashType: "dash", endArrowType: "triangle" }, objectName: "Optional LLM link" });

	card(s, 7.5, y, 2.0, h, { fill: GOLD, name: "LLM shoutcaster" });
	T(s, "LLM shoutcaster", { x: 7.58, y: y + 0.2, w: 1.84, h: 0.4, align: "center", fontFace: HEAD, fontSize: 14 });
	T(s, "OpenAI-compatible API\nOpenAI / TrustedRouter", { x: 7.58, y: y + 0.7, w: 1.84, h: 0.55, align: "center", fontSize: 10.5, bold: true });
	T(s, "No key? Built-in lines.", { x: 7.58, y: y + 1.35, w: 1.84, h: 0.4, align: "center", fontSize: 10.5 });

	const stats = [["29", "end-to-end checks,\nall passing"], ["40", "simulated phones\nin the test run"], ["0", "build steps:\nHTML + three.js"]];
	stats.forEach(([n, lab], i) => {
		const x = 0.5 + i * 3.1;
		card(s, x, 3.8, 2.8, 0.95, { name: "Stat card" });
		T(s, n, { x: x + 0.1, y: 3.8, w: 1.0, h: 0.95, align: "center", fontFace: HEAD, fontSize: 36, color: HOT });
		T(s, lab, { x: x + 1.15, y: 3.8, w: 1.6, h: 0.95, fontSize: 11, bold: true });
	});
}

// ------------------------------------------------ 9. Where it goes
{
	const s = add(8, "CONTENT");
	s.addText("Where it could go next", { placeholder: "title" });
	card(s, 0.5, 1.22, 2.6, 0.42, { fill: GOLD, r: 0.21, off: 0.05, name: "Not built yet tag" });
	T(s, "Ideas, not built yet", { x: 0.5, y: 1.22, w: 2.6, h: 0.42, align: "center", fontSize: 13, bold: true });
	const next = [
		["Event icebreaker", "Events, classrooms and offsites"],
		["Brandable arenas", "An arena in any brand's colour"],
		["Team modes", "Splat as a team"],
	];
	next.forEach(([h, body], i) => {
		const x = 0.5 + i * 3.1, y = 1.95;
		card(s, x, y, 2.8, 2.75, { name: h + " card" });
		if (i === 0) [0, 1, 2, 3].forEach((k) => phone(s, x + 0.5 + k * 0.48, y + 0.3, 0.38, 0.85, k % 2 ? PINK : OFF));
		if (i === 1) [C.accent4, C.accent5, C.accent6].forEach((col, k) => orb(s, x + 0.6 + k * 0.8, y + 0.75, 0.34, col));
		if (i === 2) {
			[0, 1].forEach((k) => phone(s, x + 0.35 + k * 0.45, y + 0.3, 0.38, 0.85, PINK));
			T(s, "vs", { x: x + 1.2, y: y + 0.3, w: 0.4, h: 0.85, align: "center", fontFace: HEAD, fontSize: 16 });
			[0, 1].forEach((k) => phone(s, x + 1.65 + k * 0.45, y + 0.3, 0.38, 0.85, GOLD));
		}
		T(s, h, { x: x + 0.15, y: y + 1.45, w: 2.5, h: 0.45, align: "center", fontFace: HEAD, fontSize: 17 });
		T(s, body, { x: x + 0.25, y: y + 1.9, w: 2.3, h: 0.65, align: "center", fontSize: 13, valign: "top" });
	});
}

// ------------------------------------------------ 10. Close
{
	const s = add(9, "STATEMENT");
	s.addText("Splat the room pink.", { placeholder: "title" });
	card(s, 0.5, 2.7, 5.2, 0.85, { name: "GitHub card" });
	T(s, "github.com/vnmoorthy/pinkout", { x: 0.5, y: 2.7, w: 5.2, h: 0.85, align: "center", fontFace: HEAD, fontSize: 20 });
	T(s, "Thank you", { x: 0.5, y: 3.85, w: 5.2, h: 0.5, fontFace: HEAD, fontSize: 28, color: HOT });
	T(s, "Built with Cursor in one evening · NarasingaMoorthy", { x: 0.5, y: 4.4, w: 5.4, h: 0.35, fontSize: 13, bold: true });
	motif(s, 7.9, 2.6, 1.2);
}

// ---------------------------------------------------------------- write
(async () => {
	await pres.writeFile({ fileName: OUT });
	await applyTheme(OUT, THEME);

	// slide transitions (pptxgenjs has no API for them): fade on first/last, push on the rest
	const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
	const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
	for (const f of slides) {
		const n = Number(f.match(/slide(\d+)\.xml/)[1]);
		const tr = n === 1 || n === slides.length ? '<p:transition spd="med"><p:fade/></p:transition>' : '<p:transition spd="med"><p:push dir="l"/></p:transition>';
		let xml = await zip.file(f).async("string");
		if (!xml.includes("<p:transition")) {
			if (!xml.includes("</p:clrMapOvr>")) throw new Error("no clrMapOvr in " + f);
			xml = xml.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + tr);
		}
		zip.file(f, xml);
	}
	// repack without folder entries (they trip some cloud viewers)
	const out = new JSZip();
	for (const f of Object.keys(zip.files)) if (!zip.files[f].dir) out.file(f, await zip.files[f].async("nodebuffer"), { createFolders: false });
	fs.writeFileSync(OUT, await out.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));

	// storyboard from the same script
	const total = SCRIPT.reduce((a, b) => a + b.secs, 0);
	if (total !== 180) throw new Error("storyboard must sum to 180s, got " + total);
	let md = "# Pinkout: 3-minute presenter storyboard\n\n";
	md += "**THE ONE THING: on slide 5, hold your phone out, get every judge to scan the QR with their own phone, and play one live 45-second round with them. Tell them to allow motion access and to turn their bodies to aim. Have “Host a room” already open on your phone before you walk up.**\n\n";
	md += "Total: 3:00 (180 seconds). Ten slides. Arrow keys or space to advance.\n\n";
	md += "| # | Slide | Window | Length |\n|---|---|---|---|\n";
	SCRIPT.forEach((x, i) => (md += `| ${i + 1} | ${x.name} | ${x.t} | ${x.secs}s |\n`));
	md += "| | **Total** | **0:00 – 3:00** | **180s** |\n\n";
	SCRIPT.forEach((x, i) => {
		md += `## Slide ${i + 1}: ${x.name} (${x.t}, ${x.secs}s)\n\n`;
		md += `**On screen:** ${x.screen}\n\n`;
		md += `**Say:** ${x.say}\n\n`;
	});
	md += "## If something goes wrong on slide 5\n\n";
	md += "- **A judge cannot scan:** show them the 4-letter room code on your phone so they can join with that.\n";
	md += "- **Motion does not work on a phone:** tell them to tap the Motion / Drag toggle and drag to look instead.\n";
	md += "- **Wi-Fi or server trouble:** tap “Play now vs bots” on your phone and hold the screen up. Say: “It also works alone, against five bots.”\n";
	md += "- **Someone joins late:** keep going. Say: “Late joiners enter the next round.” Then tap “Rematch now”.\n";
	md += "- **Running long:** cut slide 9 to one sentence. Never cut the live round.\n";
	fs.writeFileSync(path.join(__dirname, "STORYBOARD.md"), md);
	console.log("wrote", OUT, "and STORYBOARD.md");
})();
