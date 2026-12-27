/* Interface Aube.
   Le téléphone parle au ESP32 par WebSocket. Le firmware reste la source de vérité. */

const BRI_MAX = 4095;
const DAY_KEYS = ["L", "M", "Me", "J", "V", "S", "D"];
const DAY_FROM_JS = ["D", "L", "M", "Me", "J", "V", "S"];
const PARIS = { lat: 48.8566, lon: 2.3522 };

const I18N = {
  fr: {
    nextDawn: "Prochaine alarme",
    noAlarm: "Aucune alarme active",
    openNext: "Ouvrir la prochaine aube",
    brightness: "Intensité",
    temp: "Temp.",
    modes: "Modes",
    modeDay: "Jour",
    modeNight: "Nuit",
    modeRead: "Lecture",
    modeAmbSlow: "Ambiance lente",
    modeAmbFast: "Ambiance rapide",
    modeBreathSlow: "Respiration lente",
    modeBreathFast: "Respiration rapide",
    alarms: "Alarmes",
    add: "Ajouter",
    addAlarm: "+ Alarme",
    autoOff: "Extinction",
    settings: "Réglages",
    language: "Langue",
    appearance: "Apparence",
    themeAuto: "Auto",
    themeLight: "Clair",
    themeDark: "Sombre",
    briScale: "Échelle intensité",
    briScaleHint: "1,0 = linéaire. Plus haut = plus de course en basse lumière.",
    timezone: "Fuseau",
    refresh: "Actualiser",
    clockDrift: "Heure non synchronisée",
    wifiScan: "Rechercher",
    wifiJoin: "Connecter",
    wifiPass: "Mot de passe",
    wifiWait: "Connexion…",
    wifiOk: "Connecté",
    wifiFail: "Échec",
    navLamp: "Lampe",
    title: "Titre",
    ramp: "Montée T",
    hold: "Maintien E",
    curve: "Courbe",
    save: "Enregistrer",
    delete: "Supprimer",
    close: "Fermer",
    linear: "Linéaire",
    dawnNow: "Aube en cours",
    running: "En cours",
    sunrise: "Lever",
    sunset: "Coucher",
    alarm: "Alarme",
    weekdays: "Lun–Ven",
    weekend: "Sam–Dim",
    days: { L: "Lun", M: "Mar", Me: "Mer", J: "Jeu", V: "Ven", S: "Sam", D: "Dim" },
    pills: { L: "L", M: "M", Me: "M", J: "J", V: "V", S: "S", D: "D" },
    locale: "fr-FR",
  },
  en: {
    nextDawn: "Next alarm",
    noAlarm: "No alarm on",
    openNext: "Open the next dawn",
    brightness: "Brightness",
    temp: "Temp.",
    modes: "Modes",
    modeDay: "Day",
    modeNight: "Night",
    modeRead: "Read",
    modeAmbSlow: "Ambience slow",
    modeAmbFast: "Ambience fast",
    modeBreathSlow: "Breath slow",
    modeBreathFast: "Breath fast",
    alarms: "Alarms",
    add: "Add",
    addAlarm: "+ Alarm",
    autoOff: "Off",
    settings: "Settings",
    language: "Language",
    appearance: "Appearance",
    themeAuto: "Auto",
    themeLight: "Light",
    themeDark: "Dark",
    briScale: "Brightness scale",
    briScaleHint: "1.0 = linear. Higher = more travel at low light.",
    timezone: "Zone",
    refresh: "Refresh",
    clockDrift: "Time not synchronized",
    wifiScan: "Scan",
    wifiJoin: "Connect",
    wifiPass: "Password",
    wifiWait: "Connecting…",
    wifiOk: "Connected",
    wifiFail: "Failed",
    navLamp: "Lamp",
    title: "Title",
    ramp: "Rise T",
    hold: "Hold E",
    curve: "Curve",
    save: "Save",
    delete: "Delete",
    close: "Close",
    linear: "Linear",
    dawnNow: "Dawn running",
    running: "Running",
    sunrise: "Sunrise",
    sunset: "Sunset",
    alarm: "Alarm",
    weekdays: "Mon–Fri",
    weekend: "Sat–Sun",
    days: { L: "Mon", M: "Tue", Me: "Wed", J: "Thu", V: "Fri", S: "Sat", D: "Sun" },
    pills: { L: "M", M: "T", Me: "W", J: "T", V: "F", S: "S", D: "S" },
    locale: "en-GB",
  },
  de: {
    nextDawn: "Nächster Alarm",
    noAlarm: "Kein Alarm aktiv",
    openNext: "Nächste Dämmerung öffnen",
    brightness: "Helligkeit",
    temp: "Temp.",
    modes: "Modi",
    modeDay: "Tag",
    modeNight: "Nacht",
    modeRead: "Lesen",
    modeAmbSlow: "Ambiente langsam",
    modeAmbFast: "Ambiente schnell",
    modeBreathSlow: "Atmen langsam",
    modeBreathFast: "Atmen schnell",
    alarms: "Alarme",
    add: "Hinzufügen",
    addAlarm: "+ Alarm",
    autoOff: "Aus",
    settings: "Einstellungen",
    language: "Sprache",
    appearance: "Darstellung",
    themeAuto: "Auto",
    themeLight: "Hell",
    themeDark: "Dunkel",
    briScale: "Helligkeitsskala",
    briScaleHint: "1,0 = linear. Höher = mehr Weg bei wenig Licht.",
    timezone: "Zone",
    refresh: "Aktualisieren",
    clockDrift: "Uhrzeit nicht synchronisiert",
    wifiScan: "Suchen",
    wifiJoin: "Verbinden",
    wifiPass: "Passwort",
    wifiWait: "Verbinde…",
    wifiOk: "Verbunden",
    wifiFail: "Fehler",
    navLamp: "Lampe",
    title: "Titel",
    ramp: "Anstieg T",
    hold: "Halten E",
    curve: "Kurve",
    save: "Speichern",
    delete: "Löschen",
    close: "Schließen",
    linear: "Linear",
    dawnNow: "Dämmerung läuft",
    running: "Läuft",
    sunrise: "Aufgang",
    sunset: "Untergang",
    alarm: "Alarm",
    weekdays: "Mo–Fr",
    weekend: "Sa–So",
    days: { L: "Mo", M: "Di", Me: "Mi", J: "Do", V: "Fr", S: "Sa", D: "So" },
    pills: { L: "M", M: "D", Me: "M", J: "D", V: "F", S: "S", D: "S" },
    locale: "de-DE",
  },
};

const root = document.documentElement;
const phone = document.getElementById("phone");
const bri = document.getElementById("bri");
const cct = document.getElementById("cct");
const briVal = document.getElementById("briVal");
const cctVal = document.getElementById("cctVal");
const btnPower = document.getElementById("btnPower");
const powerLabel = document.getElementById("powerLabel");
const lampControls = document.getElementById("lampControls");
const modeGrid = document.getElementById("modeGrid");
const alarmList = document.getElementById("alarmList");
const sheet = document.getElementById("alarmSheet");
const sheetTime = document.getElementById("sheetTime");
const sheetBri = document.getElementById("sheetBri");
const sheetBriVal = document.getElementById("sheetBriVal");
const sheetCct = document.getElementById("sheetCct");
const sheetCctVal = document.getElementById("sheetCctVal");
const sheetRampUp = document.getElementById("sheetRampUp");
const sheetHold = document.getElementById("sheetHold");
const sheetCurveExp = document.getElementById("sheetCurveExp");
const sheetCurve = document.getElementById("sheetCurve");
const curveCtx = sheetCurve.getContext("2d");
const offEnabled = document.getElementById("offEnabled");
const offTime = document.getElementById("offTime");

const lamp = { on: false, bri: 0.42, cct: 3200, mode: 0 };
let alarms = [];
let nextId = 1;
let dawnActive = false;
let dawnAlarmId = 0;
let lampViewBri = 0;
let lampViewCct = 3200;
let applyingRemote = false;
let socket = null;
let lampTimer = 0;
let alarmsTimer = 0;
let offTimer = 0;
let editingId = null;
let briScale = 1.6;
let lang = "fr";
let deviceMs = 0;
let deviceSync = 0;
let lampNtp = false;
let lampHasTime = false;
let curveGeom = null;
let curveDrag = null;
let timeAtCenter = 7 * 60;
let displayMin = 7 * 60;
let panLastX = 0;
let panVelMin = 0;
let panCoastRaf = 0;

function t(key) {
  return I18N[lang][key] || I18N.fr[key] || key;
}

function decimalSep() {
  return lang === "en" ? "." : ",";
}

/* Affiche un exposant comme dans les alarmes : Linéaire ou ×1,6. */
function formatExp(value) {
  const n = Number(value);
  if (n <= 1.01) return t("linear");
  return "×" + n.toFixed(1).replace(".", decimalSep());
}

function formatBri(level) {
  return ((Number(level) / BRI_MAX) * 100).toFixed(1) + "%";
}

function briSliderToLevel(pos, allowZero) {
  const p = Number(pos);
  if (allowZero && p <= 0) return 0;
  const x = Math.min(1, Math.max(0, p / BRI_MAX));
  if (x <= 0) return allowZero ? 0 : 1;
  return Math.max(1, Math.round(BRI_MAX * Math.pow(x, briScale)));
}

function briLevelToSlider(level, allowZero) {
  const lv = Number(level);
  if (allowZero && lv <= 0) return 0;
  const clamped = Math.min(BRI_MAX, Math.max(1, lv));
  return Math.max(1, Math.round(Math.pow(clamped / BRI_MAX, 1 / briScale) * BRI_MAX));
}

function alarmBriLevel(value) {
  return Math.max(1, Math.min(BRI_MAX, Math.round(Number(value) || 1895)));
}

function applyLanguage(next) {
  lang = I18N[next] ? next : "fr";
  localStorage.setItem("aube-lang", lang);
  root.lang = I18N[lang].locale;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === lang);
  });
  document.querySelectorAll("#dayPills .day-pill").forEach((pill) => {
    pill.textContent = I18N[lang].pills[pill.dataset.day];
  });
  syncBriScaleUi();
  renderAlarms();
  updateNextDawn();
  paintClock();
  paintSunLabels();
}

function getThemePref() {
  const pref = localStorage.getItem("aube-theme");
  return pref === "light" || pref === "dark" || pref === "auto" ? pref : "auto";
}

function applyTheme(pref) {
  const dark = pref === "dark" || (pref !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.setAttribute("data-bs-theme", dark ? "dark" : "light");
  root.style.colorScheme = dark ? "dark" : "light";
  document.querySelectorAll("[data-theme-pref]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themePref === pref);
  });
  if (sheet.classList.contains("open")) drawSheetCurve();
}

function lerp(a, b, x) {
  return a + (b - a) * x;
}

function colorFromKelvin(k) {
  const x = Math.min(1, Math.max(0, (k - 3000) / 3000));
  return { r: Math.round(255 - x * 55), g: Math.round(148 + x * 70), b: Math.round(48 + x * 200) };
}

/* Le fond suit la température et l'intensité réellement affichées. */
function syncGradientColors() {
  const cctNow = lamp.on ? lamp.cct : lampViewCct;
  const x = Math.min(1, Math.max(0, (cctNow - 3000) / 3000));
  const i = lamp.on ? lamp.bri : lampViewBri;
  const colors = [
    ["--color1", [lerp(255, 80, x), lerp(130, 170, x), lerp(40, 255, x)]],
    ["--color2", [lerp(255, 120, x), lerp(80, 140, x), lerp(30, 255, x)]],
    ["--color3", [lerp(255, 180, x), lerp(190, 220, x), lerp(110, 255, x)]],
    ["--color4", [lerp(255, 60, x), lerp(150, 200, x), lerp(70, 240, x)]],
    ["--color5", [lerp(240, 140, x), lerp(170, 190, x), lerp(90, 255, x)]],
    ["--color-interactive", [lerp(255, 160, x), lerp(160, 180, x), lerp(80, 255, x)]],
  ];
  const lift = lamp.on || lampViewBri > 0 ? 0.35 + i * 0.65 : 0.2;
  colors.forEach(([name, rgb]) => {
    root.style.setProperty(name, rgb.map((c) => Math.round(c * lift)).join(", "));
  });
  if (lamp.on || lampViewBri > 0) {
    root.style.setProperty("--color-bg1", `rgb(${Math.round(lerp(48, 30, x) + i * 20)}, ${Math.round(lerp(24, 36, x) + i * 10)}, ${Math.round(lerp(18, 70, x) + i * 8)})`);
    root.style.setProperty("--color-bg2", `rgb(${Math.round(lerp(28, 12, x) + i * 12)}, ${Math.round(lerp(22, 40, x) + i * 14)}, ${Math.round(lerp(40, 90, x) + i * 18)})`);
  } else {
    root.style.setProperty("--color-bg1", "rgb(28, 32, 40)");
    root.style.setProperty("--color-bg2", "rgb(18, 22, 30)");
  }
  phone.classList.toggle("is-off", !(lamp.on || lampViewBri > 0));
}

function syncBriScaleUi() {
  const input = document.getElementById("briScale");
  if (input) input.value = String(Math.round(briScale * 10));
  document.getElementById("briScaleVal").textContent = formatExp(briScale);
  document.getElementById("briScaleHint").textContent = t("briScaleHint");
}

function applyBriScale(next, persist) {
  const homeLevel = briSliderToLevel(bri.value, true);
  const sheetLevel = briSliderToLevel(sheetBri.value, false);
  briScale = Math.min(2.2, Math.max(1, next));
  if (persist) localStorage.setItem("aube-bri-scale", String(briScale));
  syncBriScaleUi();
  bri.value = String(briLevelToSlider(homeLevel, true));
  briVal.textContent = formatBri(homeLevel);
  sheetBri.value = String(briLevelToSlider(sheetLevel, false));
  sheetBriVal.textContent = formatBri(sheetLevel);
  if (sheet.classList.contains("open")) drawSheetCurve();
}

function sendJson(payload) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

function pushLamp() {
  if (applyingRemote) return;
  sendJson({
    t: "lamp",
    on: lamp.on,
    bri: Math.round(lamp.bri * BRI_MAX),
    cct: lamp.cct,
    mode: lamp.mode || 0,
  });
}

function scheduleLampPush() {
  if (applyingRemote) return;
  clearTimeout(lampTimer);
  lampTimer = setTimeout(pushLamp, 30);
}

function pushAlarms() {
  if (applyingRemote) return;
  clearTimeout(alarmsTimer);
  alarmsTimer = setTimeout(() => sendJson({ t: "alarms", alarms }), 40);
}

function pushOff() {
  if (applyingRemote) return;
  clearTimeout(offTimer);
  offTimer = setTimeout(() => {
    sendJson({ t: "off", on: offEnabled.checked, time: offTime.value || "23:00" });
  }, 40);
}

function applyPowerUi() {
  btnPower.classList.toggle("is-off", !lamp.on);
  btnPower.setAttribute("aria-pressed", String(lamp.on));
  powerLabel.textContent = lamp.on ? "On" : dawnActive ? t("dawnNow") : "Off";
  bri.disabled = !lamp.on;
  cct.disabled = !lamp.on;
  lampControls.classList.toggle("is-locked", !lamp.on);
  modeGrid.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.disabled = false;
    btn.classList.toggle("active", lamp.on && Number(btn.dataset.mode) === Number(lamp.mode));
  });
}

function pullControls() {
  if (sliderScrollLocked(bri) || sliderScrollLocked(cct)) return;
  lamp.mode = 0;
  const level = briSliderToLevel(bri.value, true);
  lamp.bri = level / BRI_MAX;
  lamp.cct = Number(cct.value);
  briVal.textContent = formatBri(level);
  cctVal.textContent = cct.value + " K";
  applyPowerUi();
  syncGradientColors();
  scheduleLampPush();
}

function showView(view) {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.nav === view);
  });
  document.querySelectorAll(".view").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.view === view);
  });
  if (view === "home") layoutSunCurve();
  if (view === "settings") scanWifi();
  document.querySelector(".app-scroll").scrollTop = 0;
}

function escapeHtml(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function normalizeTime24(raw) {
  const match = String(raw || "").trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function wrapDayMin(min) {
  return ((min % 1440) + 1440) % 1440;
}

function minutesToHm(total) {
  const min = wrapDayMin(total);
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

function hmToMinutes(hm) {
  const n = normalizeTime24(hm) || "00:00";
  const [h, m] = n.split(":").map(Number);
  return h * 60 + m;
}

function formatDays(days) {
  if (!days.length) return "1×";
  const week = ["L", "M", "Me", "J", "V"];
  const weekend = ["S", "D"];
  if (week.every((d) => days.includes(d)) && days.length === 5) return t("weekdays");
  if (weekend.every((d) => days.includes(d)) && days.length === 2) return t("weekend");
  return days.map((d) => I18N[lang].days[d]).join(" · ");
}

function formatAlarmMeta(alarm) {
  return `${formatDays(alarm.days)}<br>↑${alarm.rampUp}′ · →${alarm.hold}′ · ${formatExp(alarm.curve / 10)} · ${formatBri(alarm.bri)}`;
}

function nowDate() {
  if (!deviceMs) return new Date();
  return new Date(deviceMs + (Date.now() - deviceSync));
}

function minutesUntilNext(alarm, now) {
  if (!alarm.on || !alarm.days.length) return null;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const target = hmToMinutes(alarm.time);
  for (let offset = 0; offset < 7; offset++) {
    const key = DAY_FROM_JS[(now.getDay() + offset) % 7];
    if (!alarm.days.includes(key)) continue;
    if (offset === 0 && nowMin >= target + Number(alarm.hold || 0)) continue;
    return offset * 1440 - nowMin + target;
  }
  return null;
}

function findNextDawn(now) {
  let best = null;
  alarms.forEach((alarm) => {
    const until = minutesUntilNext(alarm, now);
    if (until == null) return;
    if (!best || until < best.until) best = { alarm, until };
  });
  return best;
}

/* Accueil : seulement le libellé, l'heure et le nom de la prochaine alarme. */
function updateNextDawn() {
  const block = document.getElementById("statusBlock");
  const timeEl = document.getElementById("statusTime");
  const metaEl = document.getElementById("statusMeta");
  const kicker = document.getElementById("statusKicker");
  kicker.textContent = t("nextDawn");
  const current = dawnActive ? alarms.find((alarm) => alarm.id === dawnAlarmId) : null;
  const next = current ? { alarm: current } : findNextDawn(nowDate());
  if (!next) {
    block.disabled = true;
    block.dataset.alarmId = "";
    timeEl.textContent = "—";
    metaEl.textContent = "";
    return;
  }
  block.disabled = false;
  block.dataset.alarmId = String(next.alarm.id);
  timeEl.textContent = next.alarm.time;
  metaEl.textContent = next.alarm.name || "";
}

function paintClock() {
  const sync = document.getElementById("clockSync");
  sync.hidden = lampNtp;
  sync.setAttribute("aria-hidden", lampNtp ? "true" : "false");
  if (!lampHasTime) {
    document.getElementById("clockTime").textContent = "--:--:--";
    document.getElementById("clockDate").textContent = "—";
    return;
  }
  const now = nowDate();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  document.getElementById("clockTime").textContent = `${hh}:${mm}:${ss}`;
  document.getElementById("clockDate").textContent = now.toLocaleDateString(I18N[lang].locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

let sunRiseText = "—";
let sunSetText = "—";

function paintSunLabels() {
  document.getElementById("sunRise").textContent = sunRiseText;
  document.getElementById("sunSet").textContent = sunSetText;
}

/* Trait pointillé du coin haut-droit du soleil au coin haut-gauche de la lune. */
function layoutSunCurve() {
  const arc = document.querySelector(".sun-arc");
  const svg = document.querySelector(".sun-curve");
  const path = svg && svg.querySelector("path");
  const sun = document.querySelector(".sun-side:first-of-type .sun-icon");
  const moon = document.querySelector(".sun-side:last-of-type .sun-icon");
  if (!arc || !svg || !path || !sun || !moon) return;
  const box = arc.getBoundingClientRect();
  if (box.width < 8 || box.height < 8) return;
  const sunBox = sun.getBoundingClientRect();
  const moonBox = moon.getBoundingClientRect();
  const gap = 2;
  const x1 = sunBox.right - box.left + gap;
  const y1 = sunBox.top - box.top;
  const x2 = moonBox.left - box.left - gap;
  const y2 = moonBox.top - box.top;
  const cx = (x1 + x2) / 2;
  const cy = Math.max(2, Math.min(y1, y2) - 20);
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  path.setAttribute("d", `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
}

function localHm(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/* Lever / coucher du soleil. Paris par défaut, position du téléphone si elle est autorisée. */
function loadSun(lat, lon) {
  const url = `https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lon}&formatted=0`;
  fetch(url)
    .then((res) => res.json())
    .then((data) => {
      if (!data || data.status !== "OK") return;
      sunRiseText = localHm(data.results.sunrise);
      sunSetText = localHm(data.results.sunset);
      paintSunLabels();
    })
    .catch(() => {});
}

function startSun() {
  loadSun(PARIS.lat, PARIS.lon);
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => loadSun(pos.coords.latitude, pos.coords.longitude),
    () => {},
    { maximumAge: 6 * 3600 * 1000, timeout: 8000 }
  );
}

function applyRemoteState(data) {
  if (!data || data.t !== "state") return;
  applyingRemote = true;
  lampNtp = !!data.ntp;
  if (data.now) {
    deviceMs = new Date(data.now.replace(" ", "T")).getTime();
    deviceSync = Date.now();
    lampHasTime = true;
  } else {
    deviceMs = 0;
    lampHasTime = false;
  }
  dawnActive = !!data.dawn;
  dawnAlarmId = Number(data.dawnId || 0);
  lampViewBri = dawnActive && !data.lamp?.on ? Number(data.outBri || 0) / BRI_MAX : 0;
  lampViewCct = Number(data.outCct || data.lamp?.cct || 3200);
  if (data.lamp) {
    lamp.on = !!data.lamp.on;
    lamp.mode = Number(data.lamp.mode || 0);
    const live = lamp.on && lamp.mode >= 4;
    const shownBri = live ? Number(data.outBri || data.lamp.bri || 0) : Number(data.lamp.bri || 0);
    const shownCct = live ? Number(data.outCct || data.lamp.cct || 3200) : Number(data.lamp.cct || 3200);
    lamp.bri = shownBri / BRI_MAX;
    lamp.cct = shownCct;
    bri.value = String(briLevelToSlider(Math.round(lamp.bri * BRI_MAX), true));
    cct.value = String(lamp.cct);
    briVal.textContent = formatBri(Math.round(lamp.bri * BRI_MAX));
    cctVal.textContent = lamp.cct + " K";
    applyPowerUi();
    syncGradientColors();
  }
  if (Array.isArray(data.alarms)) {
    alarms = data.alarms.map((alarm) => ({
      id: Number(alarm.id),
      name: alarm.name || t("alarm"),
      time: alarm.time || "07:00",
      days: Array.isArray(alarm.days) ? alarm.days : [],
      rampUp: Math.min(30, Math.max(1, Number(alarm.rampUp || 30))),
      hold: Math.min(30, Math.max(1, Number(alarm.hold || 15))),
      curve: Math.min(60, Math.max(10, Number(alarm.curve || 50))),
      bri: alarmBriLevel(alarm.bri),
      cct: Number(alarm.cct || 3200),
      on: !!alarm.on,
    }));
    nextId = alarms.reduce((max, alarm) => Math.max(max, alarm.id), 0) + 1;
    renderAlarms();
  }
  if (data.off) {
    offEnabled.checked = !!data.off.on;
    offTime.value = data.off.time || "23:00";
  }
  if (data.wifi || "wifiOn" in data) {
    const nextWifi = data.wifi || lampWifi;
    const nextOn = data.wifiOn === true;
    const changed = nextWifi !== lampWifi || nextOn !== lampWifiOn;
    lampWifi = nextWifi;
    lampWifiOn = nextOn;
    paintWifiStatus();
    if (changed && wifiNetworks.length) renderWifiList(wifiNetworks);
  }
  if (data.fw) document.getElementById("settingsFw").textContent = data.fw;
  applyingRemote = false;
  paintClock();
  updateNextDawn();
}

function connectDevice() {
  socket = new WebSocket(`ws://${location.hostname}:81/`);
  socket.addEventListener("message", (event) => {
    try { applyRemoteState(JSON.parse(event.data)); } catch (_) {}
  });
  socket.addEventListener("close", () => setTimeout(connectDevice, 1000));
}

function formatCurve(tenths) {
  return formatExp(Math.min(60, Math.max(10, Number(tenths) || 50)) / 10);
}

function intensityAtOffset(offsetMin, rise, hold, curveTenths) {
  if (offsetMin < -rise || offsetMin > hold) return 0;
  if (offsetMin <= 0) {
    if (rise <= 0) return 1;
    const x = (offsetMin + rise) / rise;
    return Math.pow(x, Math.min(60, Math.max(10, Number(curveTenths) || 50)) / 10);
  }
  return 1;
}

function cssVar(name, fallback) {
  return getComputedStyle(root).getPropertyValue(name).trim() || fallback;
}

function parseRgb(raw, fallback) {
  const parts = String(raw || "").split(",").map((x) => Number(x.trim()));
  if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
    return { r: parts[0], g: parts[1], b: parts[2] };
  }
  return fallback;
}

function mixRgb(a, b, x) {
  return {
    r: Math.round(a.r + (b.r - a.r) * x),
    g: Math.round(a.g + (b.g - a.g) * x),
    b: Math.round(a.b + (b.b - a.b) * x),
  };
}

function placeCurveLabels(startPct, peakPct, endPct, start, peak, end) {
  const startEl = document.getElementById("curveLabelStart");
  const peakEl = document.getElementById("curveLabelPeak");
  const endEl = document.getElementById("curveLabelEnd");
  startEl.textContent = start;
  peakEl.textContent = peak;
  endEl.textContent = end;
  startEl.classList.toggle("is-hidden", start === peak);
  endEl.classList.toggle("is-hidden", end === peak);
  peakEl.style.left = Math.min(92, Math.max(8, peakPct)) + "%";
  if (start !== peak) startEl.style.left = Math.min(92, Math.max(8, startPct)) + "%";
  if (end !== peak) endEl.style.left = Math.min(92, Math.max(8, endPct)) + "%";
}

function syncTimeAtCenterFromInput() {
  timeAtCenter = hmToMinutes(normalizeTime24(sheetTime.value) || "07:00");
  displayMin = timeAtCenter;
}

function writeSheetTime(minValue) {
  const hm = minutesToHm(minValue);
  if (sheetTime.value !== hm) sheetTime.value = hm;
}

/* Dessine la montée, le plateau et les poignées de l'alarme ouverte. */
function drawSheetCurve() {
  if (!sheetCurve || !curveCtx) return;
  const rise = Math.min(30, Math.max(1, Number(sheetRampUp.value)));
  const hold = Math.min(30, Math.max(1, Number(sheetHold.value)));
  const curveTenths = Math.min(60, Math.max(10, Number(sheetCurveExp.value) || 50));
  const briTarget = briSliderToLevel(sheetBri.value, false) / BRI_MAX;
  const leftBound = -45;
  const span = 90;
  const start = minutesToHm(wrapDayMin(displayMin - rise));
  const peak = minutesToHm(wrapDayMin(displayMin));
  const end = minutesToHm(wrapDayMin(displayMin + hold));
  const pct = (offset) => ((offset - leftBound) / span) * 100;
  placeCurveLabels(pct(-rise), pct(0), pct(hold), start, peak, end);

  const cssW = sheetCurve.clientWidth || 300;
  const cssH = 120;
  if (cssW < 2) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  sheetCurve.width = Math.round(cssW * dpr);
  sheetCurve.height = Math.round(cssH * dpr);
  curveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const pad = { l: 10, r: 10, t: 14, b: 12 };
  const w = cssW - pad.l - pad.r;
  const ht = cssH - pad.t - pad.b;
  const bg = parseRgb(cssVar("--curve-bg"), { r: 247, g: 250, b: 252 });
  const lampColor = colorFromKelvin(Number(sheetCct.value));
  const xAt = (offset) => pad.l + ((offset - leftBound) / span) * w;

  curveCtx.clearRect(0, 0, cssW, cssH);
  for (let tick = Math.ceil((timeAtCenter + leftBound) / 15) * 15; tick <= timeAtCenter + 45; tick += 15) {
    const x = xAt(tick - timeAtCenter);
    curveCtx.beginPath();
    curveCtx.moveTo(x, pad.t);
    curveCtx.lineTo(x, pad.t + ht);
    curveCtx.strokeStyle = tick % 60 === 0 ? cssVar("--curve-grid-strong", "#ccc") : cssVar("--curve-grid", "#ddd");
    curveCtx.stroke();
  }

  const points = [];
  for (let i = 0; i <= 120; i++) {
    const offset = leftBound + (span * i) / 120;
    const yNorm = intensityAtOffset(offset, rise, hold, curveTenths) * briTarget;
    points.push({ x: xAt(offset), y: pad.t + ht * (1 - yNorm), yNorm });
  }
  curveCtx.beginPath();
  curveCtx.moveTo(points[0].x, pad.t + ht);
  points.forEach((p) => curveCtx.lineTo(p.x, p.y));
  curveCtx.lineTo(points[points.length - 1].x, pad.t + ht);
  curveCtx.closePath();
  curveCtx.fillStyle = `rgba(${lampColor.r},${lampColor.g},${lampColor.b},0.18)`;
  curveCtx.fill();
  curveCtx.strokeStyle = `rgb(${lampColor.r},${lampColor.g},${lampColor.b})`;
  curveCtx.lineWidth = 3;
  curveCtx.beginPath();
  points.forEach((p, i) => (i ? curveCtx.lineTo(p.x, p.y) : curveCtx.moveTo(p.x, p.y)));
  curveCtx.stroke();

  const peakY = pad.t + ht * (1 - briTarget);
  const baseY = pad.t + ht;
  const handles = {
    start: { x: xAt(-rise), y: baseY },
    peak: { x: xAt(0), y: peakY },
    end: { x: xAt(hold), y: baseY },
  };
  Object.values(handles).forEach((h) => {
    curveCtx.beginPath();
    curveCtx.arc(h.x, h.y, 8, 0, Math.PI * 2);
    curveCtx.fillStyle = cssVar("--curve-handle", "#555");
    curveCtx.fill();
  });
  curveGeom = { pad, w, ht, leftBound, span, pxPerMin: w / span, handles };
}

function hitCurveHandle(x, y) {
  if (!curveGeom) return null;
  let best = null;
  let bestD = 18;
  ["peak", "start", "end"].forEach((key) => {
    const h = curveGeom.handles[key];
    const d = Math.hypot(x - h.x, y - h.y);
    if (d <= bestD) {
      bestD = d;
      best = key;
    }
  });
  return best;
}

function localCurveXY(event) {
  const rect = sheetCurve.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function stopPanCoast() {
  if (panCoastRaf) cancelAnimationFrame(panCoastRaf);
  panCoastRaf = 0;
}

function settleTime() {
  stopPanCoast();
  timeAtCenter = wrapDayMin(Math.round(timeAtCenter));
  displayMin = timeAtCenter;
  panVelMin = 0;
  writeSheetTime(displayMin);
}

function applyCurveDrag(x, y) {
  if (!curveDrag || !curveGeom) return;
  if (curveDrag === "pan") {
    const dx = x - panLastX;
    timeAtCenter -= dx / curveGeom.pxPerMin;
    displayMin = wrapDayMin(Math.round(timeAtCenter));
    writeSheetTime(displayMin);
    panLastX = x;
    drawSheetCurve();
    return;
  }
  if (curveDrag === "peak") {
    const yNorm = 1 - (y - curveGeom.pad.t) / curveGeom.ht;
    const level = Math.max(1, Math.round(Math.min(1, Math.max(0, yNorm)) * BRI_MAX));
    sheetBri.value = String(briLevelToSlider(level, false));
    sheetBriVal.textContent = formatBri(level);
    drawSheetCurve();
    return;
  }
  const offset = curveGeom.leftBound + ((x - curveGeom.pad.l) / curveGeom.w) * curveGeom.span;
  if (curveDrag === "start") {
    const rise = Math.round(Math.min(30, Math.max(1, -offset)));
    sheetRampUp.value = String(rise);
    document.getElementById("rampUpVal").textContent = rise + "′";
  } else {
    const hold = Math.round(Math.min(30, Math.max(1, offset)));
    sheetHold.value = String(hold);
    document.getElementById("holdVal").textContent = hold + "′";
  }
  drawSheetCurve();
}

function closeAllSwipes(except) {
  alarmList.querySelectorAll(".alarm-swipe.open").forEach((row) => {
    if (row !== except) row.classList.remove("open");
  });
}

function bindRowInteractions(row) {
  const item = row.querySelector(".alarm-item");
  let startX = 0;
  let startY = 0;
  let dx = 0;
  let pending = false;
  let swiping = false;

  item.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".form-switch, .alarm-time-wrap, .alarm-time-input, .alarm-delete")) return;
    pending = true;
    swiping = false;
    startX = event.clientX;
    startY = event.clientY;
    dx = row.classList.contains("open") ? -88 : 0;
  });
  item.addEventListener("pointermove", (event) => {
    if (!pending) return;
    const mx = event.clientX - startX;
    const my = event.clientY - startY;
    if (!swiping) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      if (Math.abs(my) > Math.abs(mx)) return;
      swiping = true;
      item.style.transition = "none";
    }
    dx = Math.min(0, Math.max(-88, (row.classList.contains("open") ? -88 : 0) + mx));
    item.style.transform = `translateX(${dx}px)`;
  });
  item.addEventListener("pointerup", (event) => {
    if (!pending) return;
    pending = false;
    item.style.transition = "";
    if (swiping) {
      row.classList.toggle("open", dx < -44);
      if (dx < -44) closeAllSwipes(row);
      item.style.transform = "";
      swiping = false;
      return;
    }
    if (Math.hypot(event.clientX - startX, event.clientY - startY) > 14) return;
    if (row.classList.contains("open")) {
      row.classList.remove("open");
      return;
    }
    openSheetEdit(Number(row.dataset.id));
  });
  item.addEventListener("click", (event) => {
    if (event.target.closest(".form-switch, .alarm-time-wrap, .alarm-time-input, .alarm-delete")) return;
    if (row.classList.contains("open") || swiping) return;
    openSheetEdit(Number(row.dataset.id));
  });
}

function renderAlarms() {
  alarmList.innerHTML = "";
  alarms.forEach((alarm) => {
    const row = document.createElement("div");
    row.className = "alarm-swipe";
    row.dataset.id = String(alarm.id);
    row.innerHTML = `
      <button type="button" class="alarm-delete">${t("delete")}</button>
      <div class="alarm-item${alarm.on ? "" : " is-disabled"}">
        <div class="alarm-time-wrap">
          <span class="alarm-time-label">${alarm.time}</span>
          <input type="time" class="alarm-time-input" value="${alarm.time}" step="60" />
        </div>
        <div class="form-check form-switch">
          <input class="form-check-input alarm-toggle" type="checkbox" role="switch" ${alarm.on ? "checked" : ""} />
        </div>
        <div class="alarm-name">${escapeHtml(alarm.name || t("alarm"))}</div>
        <div class="alarm-days">${formatAlarmMeta(alarm)}</div>
      </div>`;
    const timeInput = row.querySelector(".alarm-time-input");
    timeInput.addEventListener("change", () => {
      const current = alarms.find((item) => item.id === alarm.id);
      const next = normalizeTime24(timeInput.value);
      if (!current || !next) return;
      current.time = next;
      row.querySelector(".alarm-time-label").textContent = next;
      updateNextDawn();
      pushAlarms();
    });
    alarmList.appendChild(row);
    bindRowInteractions(row);
  });
  updateNextDawn();
}

function setSheetDays(days) {
  document.querySelectorAll("#dayPills .day-pill").forEach((pill) => {
    pill.classList.toggle("on", days.includes(pill.dataset.day));
  });
}

function fillSheet(alarm) {
  document.getElementById("sheetName").value = alarm.name || "";
  sheetTime.value = alarm.time;
  syncTimeAtCenterFromInput();
  document.getElementById("sheetEnabled").checked = alarm.on;
  setSheetDays(alarm.days);
  sheetRampUp.value = alarm.rampUp;
  document.getElementById("rampUpVal").textContent = alarm.rampUp + "′";
  sheetHold.value = alarm.hold;
  document.getElementById("holdVal").textContent = alarm.hold + "′";
  sheetCurveExp.value = String(alarm.curve || 50);
  document.getElementById("curveVal").textContent = formatCurve(sheetCurveExp.value);
  sheetBri.value = String(briLevelToSlider(alarmBriLevel(alarm.bri), false));
  sheetBriVal.textContent = formatBri(alarmBriLevel(alarm.bri));
  sheetCct.value = alarm.cct;
  sheetCctVal.textContent = alarm.cct + " K";
  drawSheetCurve();
}

function openSheetCreate() {
  editingId = null;
  fillSheet({ name: "", time: "07:00", on: true, days: ["L", "M", "Me", "J", "V"], rampUp: 30, hold: 15, curve: 50, bri: 1895, cct: 3200 });
  document.getElementById("btnSaveAlarm").textContent = t("add");
  document.getElementById("btnDeleteAlarm").hidden = true;
  sheet.classList.add("open");
  requestAnimationFrame(() => requestAnimationFrame(drawSheetCurve));
}

function openSheetEdit(id) {
  const alarm = alarms.find((item) => item.id === id);
  if (!alarm) return;
  editingId = id;
  fillSheet(alarm);
  document.getElementById("btnSaveAlarm").textContent = t("save");
  document.getElementById("btnDeleteAlarm").hidden = false;
  sheet.classList.add("open");
  requestAnimationFrame(() => requestAnimationFrame(drawSheetCurve));
}

function closeSheet() {
  stopPanCoast();
  curveDrag = null;
  const panel = document.getElementById("alarmSheetPanel");
  panel.classList.remove("is-dragging");
  panel.style.transform = "";
  sheet.classList.remove("open");
  editingId = null;
}

function deleteAlarm(id) {
  alarms = alarms.filter((alarm) => alarm.id !== id);
  closeSheet();
  renderAlarms();
  pushAlarms();
}

/* Fond animé : une bulle suit le doigt. */
function startBackgroundFollow() {
  const bubble = document.getElementById("gradInteractive");
  let curX = 0;
  let curY = 0;
  let aimX = 0;
  let aimY = 0;
  phone.addEventListener("pointermove", (event) => {
    const rect = phone.getBoundingClientRect();
    aimX = event.clientX - rect.left;
    aimY = event.clientY - rect.top;
  });
  function step() {
    curX += (aimX - curX) / 18;
    curY += (aimY - curY) / 18;
    bubble.style.transform = `translate(${Math.round(curX)}px, ${Math.round(curY)}px)`;
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function bindUi() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.nav));
  });
  document.querySelector(".theme-seg").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-theme-pref]");
    if (!btn) return;
    localStorage.setItem("aube-theme", btn.dataset.themePref);
    applyTheme(btn.dataset.themePref);
  });
  document.querySelector(".lang-seg").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-lang]");
    if (btn) applyLanguage(btn.dataset.lang);
  });
  document.getElementById("briScale").addEventListener("input", (event) => {
    if (sliderScrollLocked(event.target)) return;
    applyBriScale(Number(event.target.value) / 10, true);
  });
  bri.addEventListener("input", pullControls);
  cct.addEventListener("input", pullControls);
  btnPower.addEventListener("click", () => {
    lamp.on = !lamp.on;
    applyPowerUi();
    syncGradientColors();
    pushLamp();
  });
  modeGrid.addEventListener("click", (event) => {
    const btn = event.target.closest(".mode-btn");
    if (!btn) return;
    lamp.on = true;
    lamp.mode = Number(btn.dataset.mode);
    applyPowerUi();
    syncGradientColors();
    pushLamp();
  });
  document.querySelectorAll("[data-add-alarm]").forEach((btn) => btn.addEventListener("click", openSheetCreate));
  document.getElementById("btnCancelAlarm").addEventListener("click", closeSheet);
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) closeSheet();
  });
  document.getElementById("dayPills").addEventListener("click", (event) => {
    const pill = event.target.closest(".day-pill");
    if (pill) pill.classList.toggle("on");
  });
  sheetRampUp.addEventListener("input", () => {
    if (sliderScrollLocked(sheetRampUp)) return;
    document.getElementById("rampUpVal").textContent = sheetRampUp.value + "′";
    drawSheetCurve();
  });
  sheetHold.addEventListener("input", () => {
    if (sliderScrollLocked(sheetHold)) return;
    document.getElementById("holdVal").textContent = sheetHold.value + "′";
    drawSheetCurve();
  });
  sheetCurveExp.addEventListener("input", () => {
    if (sliderScrollLocked(sheetCurveExp)) return;
    document.getElementById("curveVal").textContent = formatCurve(sheetCurveExp.value);
    drawSheetCurve();
  });
  sheetBri.addEventListener("input", () => {
    if (sliderScrollLocked(sheetBri)) return;
    sheetBriVal.textContent = formatBri(briSliderToLevel(sheetBri.value, false));
    drawSheetCurve();
  });
  sheetCct.addEventListener("input", () => {
    if (sliderScrollLocked(sheetCct)) return;
    sheetCctVal.textContent = sheetCct.value + " K";
    drawSheetCurve();
  });
  sheetTime.addEventListener("change", () => {
    syncTimeAtCenterFromInput();
    drawSheetCurve();
  });
  document.getElementById("btnSaveAlarm").addEventListener("click", () => {
    const payload = {
      name: (document.getElementById("sheetName").value || "").trim() || t("alarm"),
      time: normalizeTime24(sheetTime.value) || "07:00",
      days: [...document.querySelectorAll("#dayPills .day-pill.on")].map((pill) => pill.dataset.day),
      rampUp: Number(sheetRampUp.value),
      hold: Number(sheetHold.value),
      curve: Number(sheetCurveExp.value),
      bri: briSliderToLevel(sheetBri.value, false),
      cct: Number(sheetCct.value),
      on: document.getElementById("sheetEnabled").checked,
    };
    if (editingId == null) alarms.push({ id: nextId++, ...payload });
    else Object.assign(alarms.find((alarm) => alarm.id === editingId) || {}, payload);
    renderAlarms();
    closeSheet();
    pushAlarms();
  });
  document.getElementById("btnDeleteAlarm").addEventListener("click", () => {
    if (editingId != null) deleteAlarm(editingId);
  });
  document.getElementById("statusBlock").addEventListener("click", () => {
    const id = Number(document.getElementById("statusBlock").dataset.alarmId);
    if (!id) return;
    showView("alarms");
    openSheetEdit(id);
  });
  alarmList.addEventListener("change", (event) => {
    if (!event.target.matches(".alarm-toggle")) return;
    const id = Number(event.target.closest(".alarm-swipe").dataset.id);
    const alarm = alarms.find((item) => item.id === id);
    if (alarm) alarm.on = event.target.checked;
    event.target.closest(".alarm-item").classList.toggle("is-disabled", !event.target.checked);
    updateNextDawn();
    pushAlarms();
  });
  alarmList.addEventListener("click", (event) => {
    const del = event.target.closest(".alarm-delete");
    if (del) deleteAlarm(Number(del.closest(".alarm-swipe").dataset.id));
  });
  offEnabled.addEventListener("change", pushOff);
  offTime.addEventListener("change", pushOff);
  document.getElementById("btnRefresh").addEventListener("click", () => location.reload());
  document.getElementById("btnWifiScan").addEventListener("click", scanWifi);
  document.getElementById("btnWifiJoin").addEventListener("click", joinWifi);

  sheetCurve.addEventListener("pointerdown", (event) => {
    const { x, y } = localCurveXY(event);
    curveDrag = hitCurveHandle(x, y) || "pan";
    panLastX = x;
    sheetCurve.setPointerCapture(event.pointerId);
  });
  sheetCurve.addEventListener("pointermove", (event) => {
    if (!curveDrag) return;
    const { x, y } = localCurveXY(event);
    applyCurveDrag(x, y);
  });
  sheetCurve.addEventListener("pointerup", () => {
    if (curveDrag === "pan") settleTime();
    curveDrag = null;
    drawSheetCurve();
  });
}

const rangeGesture = new WeakMap();

function sliderScrollLocked(input) {
  const gesture = rangeGesture.get(input);
  if (!gesture || gesture.axis !== "y") return false;
  input.value = gesture.value;
  return true;
}

/* Un geste vertical sur un curseur doit faire défiler la page, pas changer la valeur. */
function restoreRangeAfterScroll(input, gesture) {
  input.value = gesture.value;
  if (input === bri || input === cct) {
    lamp.mode = gesture.mode;
    lamp.bri = gesture.lampBri;
    lamp.cct = gesture.lampCct;
    bri.value = gesture.briValue;
    cct.value = gesture.cctValue;
    const level = briSliderToLevel(bri.value, true);
    briVal.textContent = formatBri(level);
    cctVal.textContent = cct.value + " K";
    applyPowerUi();
    syncGradientColors();
    if (gesture.changed) scheduleLampPush();
    return;
  }
  if (input.id === "briScale") {
    applyBriScale(Number(input.value) / 10, true);
    return;
  }
  if (input === sheetRampUp) document.getElementById("rampUpVal").textContent = input.value + "′";
  if (input === sheetHold) document.getElementById("holdVal").textContent = input.value + "′";
  if (input === sheetCurveExp) document.getElementById("curveVal").textContent = formatCurve(input.value);
  if (input === sheetBri) sheetBriVal.textContent = formatBri(briSliderToLevel(input.value, false));
  if (input === sheetCct) sheetCctVal.textContent = input.value + " K";
  if (sheet.classList.contains("open")) drawSheetCurve();
}

function bindRangeScroll() {
  document.querySelectorAll("input.form-range").forEach((input) => {
    input.addEventListener("pointerdown", (event) => {
      rangeGesture.set(input, {
        x: event.clientX,
        y: event.clientY,
        value: input.value,
        axis: null,
        changed: false,
        mode: lamp.mode,
        lampBri: lamp.bri,
        lampCct: lamp.cct,
        briValue: bri.value,
        cctValue: cct.value,
      });
    });
    input.addEventListener("input", () => {
      const gesture = rangeGesture.get(input);
      if (gesture && input.value !== gesture.value) gesture.changed = true;
    });
    input.addEventListener("pointermove", (event) => {
      const gesture = rangeGesture.get(input);
      if (!gesture || gesture.axis) return;
      const dx = Math.abs(event.clientX - gesture.x);
      const dy = Math.abs(event.clientY - gesture.y);
      if (dx < 8 && dy < 8) return;
      gesture.axis = dy > dx ? "y" : "x";
      if (gesture.axis === "y") restoreRangeAfterScroll(input, gesture);
    });
    const endGesture = () => {
      const gesture = rangeGesture.get(input);
      if (gesture && gesture.axis === "y") restoreRangeAfterScroll(input, gesture);
      rangeGesture.delete(input);
    };
    input.addEventListener("pointerup", endGesture);
    input.addEventListener("pointercancel", endGesture);
  });
}

const TAB_ORDER = ["home", "alarms", "settings"];

function bindTabSwipe() {
  const area = document.querySelector(".app-scroll");
  let startX = 0;
  let startY = 0;
  let tracking = false;
  area.addEventListener("pointerdown", (event) => {
    if (sheet.classList.contains("open")) return;
    if (event.target.closest("input, button, .alarm-swipe, .form-range, .lang-seg, .theme-seg, .status-block")) {
      tracking = false;
      return;
    }
    tracking = true;
    startX = event.clientX;
    startY = event.clientY;
  });
  area.addEventListener("pointerup", (event) => {
    if (!tracking) return;
    tracking = false;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    const current = document.querySelector(".view.active").dataset.view;
    const index = TAB_ORDER.indexOf(current);
    const next = dx < 0 ? index + 1 : index - 1;
    if (next < 0 || next >= TAB_ORDER.length) return;
    showView(TAB_ORDER[next]);
  });
  area.addEventListener("pointercancel", () => {
    tracking = false;
  });
}

let wifiScanTimer = 0;
let pickedSsid = "";
let pickedSecure = true;
let lampWifi = "";
let lampWifiOn = false;
let wifiNetworks = [];

const WIFI_CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8.2 6.4 11.4 12.8 4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const WIFI_LOCK = '<svg viewBox="0 0 12 14" aria-hidden="true"><rect x="1.5" y="6" width="9" height="6.5" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3.6 6V4.3a2.4 2.4 0 0 1 4.8 0V6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

function paintWifiStatus() {
  document.getElementById("settingsWifi").textContent = lampWifiOn ? lampWifi : "—";
  document.getElementById("wifiNow").classList.toggle("is-on", lampWifiOn);
}

function wifiLevel(rssi) {
  const value = Number(rssi);
  if (value >= -55) return 3;
  if (value >= -67) return 2;
  return 1;
}

function renderWifiList(networks) {
  wifiNetworks = networks.slice().sort((a, b) => {
    const currentA = lampWifiOn && a.ssid === lampWifi;
    const currentB = lampWifiOn && b.ssid === lampWifi;
    if (currentA !== currentB) return currentA ? -1 : 1;
    return Number(b.rssi || -999) - Number(a.rssi || -999);
  });
  const list = document.getElementById("wifiList");
  list.innerHTML = "";
  wifiNetworks.forEach((network) => {
    const current = lampWifiOn && network.ssid === lampWifi;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "wifi-item" + (current ? " current" : "");
    btn.innerHTML = `<span class="wifi-mark">${current ? WIFI_CHECK : ""}</span><span class="wifi-name">${escapeHtml(network.ssid)}</span>${network.secure ? `<span class="wifi-lock">${WIFI_LOCK}</span>` : ""}<span class="wifi-bars" data-level="${wifiLevel(network.rssi)}" aria-hidden="true"><i></i><i></i><i></i></span>`;
    btn.addEventListener("click", () => {
      pickedSsid = network.ssid;
      pickedSecure = !!network.secure;
      document.getElementById("wifiPicked").textContent = network.ssid;
      document.getElementById("wifiPass").hidden = !pickedSecure;
      document.getElementById("wifiPass").value = "";
      document.getElementById("wifiStatus").textContent = "";
      document.getElementById("wifiStatus").className = "wifi-join-status";
      document.getElementById("wifiJoin").hidden = false;
    });
    list.appendChild(btn);
  });
}

async function pollWifiScan() {
  const data = await fetch("/api/wifi/scan").then((res) => res.json());
  if (!data.done) {
    wifiScanTimer = setTimeout(() => pollWifiScan().catch(() => {}), 400);
    return;
  }
  renderWifiList(Array.isArray(data.networks) ? data.networks : []);
}

async function scanWifi() {
  clearTimeout(wifiScanTimer);
  document.getElementById("wifiJoin").hidden = true;
  try {
    await fetch("/api/wifi/scan", { method: "POST" });
    await pollWifiScan();
  } catch (_) {}
}

async function joinWifi() {
  if (!pickedSsid) return;
  const status = document.getElementById("wifiStatus");
  status.className = "wifi-join-status";
  status.textContent = t("wifiWait");
  try {
    await fetch("/api/wifi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ssid: pickedSsid, pass: pickedSecure ? document.getElementById("wifiPass").value : "" }),
    });
  } catch (_) {
    status.className = "wifi-join-status is-fail";
    status.textContent = t("wifiFail");
    return;
  }
  const started = Date.now();
  const poll = async () => {
    try {
      const data = await fetch("/api/wifi").then((res) => res.json());
      if (data.join === "ok") {
        status.className = "wifi-join-status is-ok";
        status.textContent = t("wifiOk");
        lampWifi = data.ssid || pickedSsid;
        lampWifiOn = true;
        paintWifiStatus();
        renderWifiList(wifiNetworks);
        document.getElementById("wifiPass").value = "";
        return;
      }
      if (data.join === "fail" || Date.now() - started > 18000) {
        status.className = "wifi-join-status is-fail";
        status.textContent = t("wifiFail");
        return;
      }
    } catch (_) {
      if (Date.now() - started > 18000) {
        status.className = "wifi-join-status is-fail";
        status.textContent = t("wifiFail");
        return;
      }
    }
    setTimeout(poll, 500);
  };
  poll();
}

function bindSheetDismiss() {
  const panel = document.getElementById("alarmSheetPanel");
  const grab = document.getElementById("sheetGrab");
  let startY = 0;
  let dragging = false;

  grab.addEventListener("pointerdown", (event) => {
    dragging = true;
    startY = event.clientY;
    panel.classList.add("is-dragging");
    grab.setPointerCapture(event.pointerId);
  });
  grab.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dy = Math.max(0, event.clientY - startY);
    panel.style.transform = `translateY(${dy}px)`;
  });
  const finish = (event) => {
    if (!dragging) return;
    dragging = false;
    const dy = Math.max(0, event.clientY - startY);
    panel.classList.remove("is-dragging");
    panel.style.transform = "";
    if (dy > 88) closeSheet();
  };
  grab.addEventListener("pointerup", finish);
  grab.addEventListener("pointercancel", finish);
}

function boot() {
  const storedScale = Number(localStorage.getItem("aube-bri-scale"));
  briScale = Number.isFinite(storedScale) ? Math.min(2.2, Math.max(1, storedScale)) : 1.6;
  lang = localStorage.getItem("aube-lang") || "fr";
  applyTheme(getThemePref());
  applyBriScale(briScale, false);
  bri.value = String(briLevelToSlider(Number(bri.value), true));
  sheetBri.value = String(briLevelToSlider(Number(sheetBri.value), false));
  bindUi();
  bindRangeScroll();
  bindTabSwipe();
  bindSheetDismiss();
  startBackgroundFollow();
  applyLanguage(lang);
  applyPowerUi();
  syncGradientColors();
  paintClock();
  layoutSunCurve();
  startSun();
  window.addEventListener("resize", layoutSunCurve);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutSunCurve);
  fetch("/api/state").then((res) => res.json()).then(applyRemoteState).catch(() => {});
  connectDevice();
  setInterval(paintClock, 1000);
  setInterval(() => {
    if (socket && socket.readyState === WebSocket.OPEN) sendJson({ t: "get" });
  }, 15000);
}

boot();
