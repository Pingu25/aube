#include <WiFi.h>
#include <WebServer.h>
#include <WebSocketsServer.h>
#include <ESPmDNS.h>
#include <Preferences.h>
#include <ArduinoJson.h>
#include <math.h>
#include <time.h>
#include "esp_sntp.h"
#include "secrets.h"
#include "gui_gz.h"
#include "apple_touch_icon_png.h"
#include "icon_192_png.h"

static const char* AP_SSID = "Aube";
static const char* AP_PASS = "aubeaube";
static const char* FW_VERSION = "0.6.6";
static const char* TZ_PARIS = "CET-1CEST,M3.5.0,M10.5.0/3";

static const char MANIFEST[] PROGMEM =
  "{"
  "\"name\":\"Aube\","
  "\"short_name\":\"Aube\","
  "\"start_url\":\"./\","
  "\"scope\":\"./\","
  "\"display\":\"standalone\","
  "\"orientation\":\"portrait\","
  "\"background_color\":\"#1a2332\","
  "\"theme_color\":\"#1a2332\","
  "\"lang\":\"fr-FR\","
  "\"icons\":["
  "{\"src\":\"icon-192.png\",\"sizes\":\"192x192\",\"type\":\"image/png\"},"
  "{\"src\":\"apple-touch-icon.png\",\"sizes\":\"180x180\",\"type\":\"image/png\"}"
  "]"
  "}";

WebServer server(80);
WebSocketsServer webSocket(81);
Preferences prefs;

static const int PIN_WW = 3;
static const int PIN_CW = 4;
static const int PIN_LED = 8;
static const uint16_t LEVEL_MAX = 4095;
static const uint8_t PWM_BITS = 12;
static const uint8_t MAX_ALARMS = 8;
static const uint16_t STRIP_CCT_MIN = 3000;
static const uint16_t STRIP_CCT_MAX = 6000;
static const uint8_t RAMP_MIN = 1;
static const uint8_t RAMP_MAX = 30;
static const uint8_t HOLD_MIN = 1;
static const uint8_t HOLD_MAX = 30;
static const float SLEW_TAU_S = 0.12f;
static const uint32_t OFF_FADE_MS = 30000;
static const uint8_t MODE_MANUAL = 0;
static const uint8_t MODE_DAY = 1;
static const uint8_t MODE_NIGHT = 2;
static const uint8_t MODE_READ = 3;
static const uint8_t MODE_AMBIANCE_SLOW = 4;
static const uint8_t MODE_AMBIANCE_FAST = 5;
static const uint8_t MODE_BREATH_SLOW = 6;
static const uint8_t MODE_BREATH_FAST = 7;

struct Alarm {
  uint8_t id;
  char name[25];
  uint8_t hour;
  uint8_t minute;
  uint8_t days;
  uint8_t rampUp;
  uint8_t hold;
  uint8_t curve;
  uint16_t bri;
  uint16_t cct;
  bool on;
};

static float wwLevel = 0;
static float cwLevel = 0;
static float wwTarget = 0;
static float cwTarget = 0;
static bool lampOn = false;
static uint16_t lampBri = 459;
static uint16_t lampCct = 3200;
static uint8_t lampMode = MODE_MANUAL;
static Alarm alarms[MAX_ALARMS];
static uint8_t alarmCount = 0;
static uint8_t nextAlarmId = 1;
static bool timeReady = false;
static bool ntpSynced = false;
static bool ntpStarted = false;
static bool staWasConnected = false;
static volatile bool ntpPulse = false;
static uint32_t lastNtpOkMs = 0;
static uint32_t lastWifiRetryMs = 0;
static const uint32_t NTP_SYNC_INTERVAL_MS = 60000;
static const uint32_t NTP_STALE_MS = 150000;
static String wifiSsid;
static String wifiPass;
static bool wifiScanActive = false;
static bool wifiJoinPending = false;
static String pendingSsid;
static String pendingPass;
static uint32_t wifiJoinStartMs = 0;
static const char* wifiJoinStatus = "idle";
static bool dawnActive = false;
static uint8_t dawnAlarmId = 0;
static uint16_t outBri = 0;
static uint16_t outCct = 3200;
static uint32_t lastDawnMs = 0;
static uint32_t lastSlewMs = 0;
static uint32_t lastSaveMs = 0;
static bool savePending = false;

static bool offOn = false;
static uint8_t offHour = 23;
static uint8_t offMinute = 0;
static bool offFading = false;
static uint32_t offFadeStartMs = 0;
static float offFadeWw = 0;
static float offFadeCw = 0;
static int offDoneYday = -1;
static bool forceOff = false;
static int forceOffYday = -1;
static float forceOffMin = -1;

uint16_t clampU16(int value, int lo, int hi) {
  if (value < lo) return (uint16_t)lo;
  if (value > hi) return (uint16_t)hi;
  return (uint16_t)value;
}

uint16_t clampLevel(int value) {
  return clampU16(value, 0, LEVEL_MAX);
}

float kelvinToMired(float kelvin) {
  return 1000000.0f / kelvin;
}

float miredToKelvin(float mired) {
  return 1000000.0f / mired;
}

uint16_t levelToDuty(float level) {
  if (level <= 0.5f) return 0;
  uint16_t duty = (uint16_t)lroundf(level);
  if (duty > LEVEL_MAX) duty = LEVEL_MAX;
  return duty;
}

/* Ancienne échelle 0–1000 avec gamma, gardée seulement pour migrer la mémoire. */
uint16_t oldLevelToDuty(float level) {
  if (level <= 0.05f) return 0;
  const float x = fminf(1.0f, level / 1000.0f);
  uint16_t duty = (uint16_t)lroundf(powf(x, 2.2f) * 4096.0f);
  if (duty == 0) duty = 1;
  if (duty > LEVEL_MAX) duty = LEVEL_MAX;
  return duty;
}

uint16_t migrateOldBri(uint16_t oldBri, uint16_t cct);

void writePwm(float ww, float cw) {
  wwLevel = ww;
  cwLevel = cw;
  ledcWrite(PIN_WW, levelToDuty(wwLevel));
  ledcWrite(PIN_CW, levelToDuty(cwLevel));
  digitalWrite(PIN_LED, (wwLevel > 0.5f || cwLevel > 0.5f) ? LOW : HIGH);
}

void setChannelTargets(float ww, float cw) {
  wwTarget = ww;
  cwTarget = cw;
}

/* Mélange blanc chaud / blanc froid en mireds, pour coller à la perception. */
void mixCct(float bri, float cct, float* ww, float* cw) {
  const float k = fminf((float)STRIP_CCT_MAX, fmaxf((float)STRIP_CCT_MIN, cct));
  const float mWarm = kelvinToMired((float)STRIP_CCT_MIN);
  const float mCool = kelvinToMired((float)STRIP_CCT_MAX);
  const float m = kelvinToMired(k);
  const float wwFrac = (m - mCool) / (mWarm - mCool);
  *ww = bri * wwFrac;
  *cw = bri * (1.0f - wwFrac);
}

uint16_t migrateOldBri(uint16_t oldBri, uint16_t cct) {
  if (oldBri == 0) return 0;
  float ww = 0;
  float cw = 0;
  mixCct((float)oldBri, (float)cct, &ww, &cw);
  uint16_t sum = (uint16_t)(oldLevelToDuty(ww) + oldLevelToDuty(cw));
  if (sum < 1) sum = 1;
  if (sum > LEVEL_MAX) sum = LEVEL_MAX;
  return sum;
}

/* Courbe de montée : 1.0 linéaire, plus haut = plus lent au début. */
float rampProgress(float offsetMin, float rampMin, uint8_t curveTenths) {
  if (offsetMin >= 0) return 1;
  if (rampMin <= 0) return 1;
  const float x = (offsetMin + rampMin) / rampMin;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const float exponent = constrain(curveTenths, 10, 60) / 10.0f;
  return powf(x, exponent);
}

float cctAtProgress(float progress, uint16_t targetCct) {
  const float mStart = kelvinToMired((float)STRIP_CCT_MIN);
  const float target = fminf((float)STRIP_CCT_MAX, fmaxf((float)STRIP_CCT_MIN, (float)targetCct));
  const float mEnd = kelvinToMired(target);
  return miredToKelvin(mStart + progress * (mEnd - mStart));
}

void slewOutputs() {
  const uint32_t nowMs = millis();
  float dt = (nowMs - lastSlewMs) / 1000.0f;
  lastSlewMs = nowMs;
  if (dt <= 0) return;
  if (dt > 0.05f) dt = 0.05f;
  const float alpha = 1.0f - expf(-dt / SLEW_TAU_S);
  float ww = wwLevel + (wwTarget - wwLevel) * alpha;
  float cw = cwLevel + (cwTarget - cwLevel) * alpha;
  if (fabsf(wwTarget - ww) < 0.15f) ww = wwTarget;
  if (fabsf(cwTarget - cw) < 0.15f) cw = cwTarget;
  writePwm(ww, cw);
}

uint8_t dayBitFromTm(int tmWday) {
  static const uint8_t map[] = {6, 0, 1, 2, 3, 4, 5};
  return map[tmWday % 7];
}

bool alarmOnDay(const Alarm& a, int tmWday) {
  return a.days & (1 << dayBitFromTm(tmWday));
}

bool localNow(struct tm* out) {
  time_t now = time(nullptr);
  if (now < 1700000000) return false;
  localtime_r(&now, out);
  return true;
}

float minuteOfDay(const struct tm& now) {
  return now.tm_hour * 60.0f + now.tm_min + now.tm_sec / 60.0f;
}

void markSave() {
  savePending = true;
  lastSaveMs = millis();
}

void saveState() {
  prefs.putBool("lampOn", lampOn);
  prefs.putUShort("lampBri", lampBri);
  prefs.putUShort("lampCct", lampCct);
  prefs.putUChar("lampMode", lampMode);
  prefs.putUChar("nextId", nextAlarmId);
  prefs.putBool("offOn", offOn);
  prefs.putUChar("offHour", offHour);
  prefs.putUChar("offMinute", offMinute);

  JsonDocument doc;
  JsonArray arr = doc.to<JsonArray>();
  for (uint8_t i = 0; i < alarmCount; i++) {
    JsonObject o = arr.add<JsonObject>();
    o["id"] = alarms[i].id;
    o["name"] = alarms[i].name;
    char timeBuf[6];
    snprintf(timeBuf, sizeof(timeBuf), "%02u:%02u", alarms[i].hour, alarms[i].minute);
    o["time"] = timeBuf;
    o["days"] = alarms[i].days;
    o["rampUp"] = alarms[i].rampUp;
    o["hold"] = alarms[i].hold;
    o["curve"] = alarms[i].curve;
    o["bri"] = alarms[i].bri;
    o["cct"] = alarms[i].cct;
    o["on"] = alarms[i].on;
  }
  String json;
  serializeJson(doc, json);
  prefs.putString("alarms", json);
  prefs.putBool("briTenth", true);
  prefs.putBool("briPwm", true);
  savePending = false;
}

void loadDefaults() {
  alarmCount = 3;
  nextAlarmId = 4;
  alarms[0] = {1, "Semaine", 6, 45, 0b0011111, 30, 15, 50, 1895, 3200, true};
  alarms[1] = {2, "Week-end", 8, 30, 0b1100000, 30, 20, 50, 1010, 3500, true};
  alarms[2] = {3, "Sport", 5, 50, 0b0001010, 20, 10, 50, 1414, 4000, false};
}

void loadState() {
  lampOn = prefs.getBool("lampOn", false);
  lampBri = prefs.getUShort("lampBri", 459);
  lampCct = clampU16(prefs.getUShort("lampCct", 3200), STRIP_CCT_MIN, STRIP_CCT_MAX);
  lampMode = prefs.getUChar("lampMode", MODE_MANUAL);
  if (!prefs.getBool("modePair", false)) {
    if (lampMode == 5) lampMode = MODE_BREATH_SLOW;
    prefs.putUChar("lampMode", lampMode);
    prefs.putBool("modePair", true);
  }
  if (lampMode > MODE_BREATH_FAST) lampMode = MODE_MANUAL;
  nextAlarmId = prefs.getUChar("nextId", 1);
  offOn = prefs.getBool("offOn", false);
  offHour = prefs.getUChar("offHour", 23);
  offMinute = prefs.getUChar("offMinute", 0);

  const String json = prefs.getString("alarms", "");
  if (json.isEmpty()) {
    if (!prefs.getBool("briPwm", false)) lampBri = migrateOldBri(clampU16(lampBri, 0, 1000), lampCct);
    else lampBri = clampLevel(lampBri);
    loadDefaults();
    saveState();
    return;
  }

  JsonDocument doc;
  if (deserializeJson(doc, json) || !doc.is<JsonArray>()) {
    lampBri = clampLevel(lampBri);
    loadDefaults();
    return;
  }

  alarmCount = 0;
  for (JsonObject o : doc.as<JsonArray>()) {
    if (alarmCount >= MAX_ALARMS) break;
    Alarm& a = alarms[alarmCount++];
    a.id = o["id"] | nextAlarmId;
    strlcpy(a.name, o["name"] | "Alarme", sizeof(a.name));
    const char* t = o["time"] | "07:00";
    a.hour = (uint8_t)atoi(t);
    a.minute = (uint8_t)atoi(t + 3);
    a.days = o["days"] | 0;
    a.rampUp = clampU16(o["rampUp"] | 30, RAMP_MIN, RAMP_MAX);
    a.hold = clampU16(o["hold"] | 15, HOLD_MIN, HOLD_MAX);
    a.curve = clampU16(o["curve"] | 50, 10, 60);
    a.bri = clampU16(o["bri"] | 1895, 1, prefs.getBool("briPwm", false) ? LEVEL_MAX : 1000);
    if (!prefs.getBool("briTenth", false) && a.bri <= 100) a.bri = (uint16_t)(a.bri * 10);
    a.cct = clampU16(o["cct"] | 3200, STRIP_CCT_MIN, STRIP_CCT_MAX);
    if (!prefs.getBool("briPwm", false)) a.bri = migrateOldBri(a.bri, a.cct);
    a.on = o["on"] | false;
    if (a.id >= nextAlarmId) nextAlarmId = a.id + 1;
  }
  if (!prefs.getBool("briPwm", false)) {
    lampBri = migrateOldBri(clampU16(lampBri, 0, 1000), lampCct);
    prefs.putBool("briTenth", true);
    prefs.putBool("briPwm", true);
    saveState();
  } else {
    lampBri = clampLevel(lampBri);
  }
}

void fillState(JsonDocument& doc) {
  doc["t"] = "state";
  doc["fw"] = FW_VERSION;
  doc["wifi"] = WiFi.status() == WL_CONNECTED ? WiFi.SSID() : wifiSsid;
  doc["wifiOn"] = WiFi.status() == WL_CONNECTED;
  doc["timeReady"] = timeReady;
  doc["ntp"] = ntpSynced;
  JsonObject lamp = doc["lamp"].to<JsonObject>();
  lamp["on"] = lampOn;
  lamp["bri"] = lampBri;
  lamp["cct"] = lampCct;
  lamp["mode"] = lampMode;
  doc["dawn"] = dawnActive;
  doc["dawnId"] = dawnAlarmId;
  doc["outBri"] = outBri;
  doc["outCct"] = outCct;
  doc["ww"] = (uint16_t)lroundf(wwLevel);
  doc["cw"] = (uint16_t)lroundf(cwLevel);

  JsonObject off = doc["off"].to<JsonObject>();
  off["on"] = offOn;
  char offBuf[6];
  snprintf(offBuf, sizeof(offBuf), "%02u:%02u", offHour, offMinute);
  off["time"] = offBuf;

  struct tm now;
  if (localNow(&now)) {
    char buf[20];
    strftime(buf, sizeof(buf), "%Y-%m-%d %H:%M:%S", &now);
    doc["now"] = buf;
  }

  JsonArray arr = doc["alarms"].to<JsonArray>();
  for (uint8_t i = 0; i < alarmCount; i++) {
    JsonObject o = arr.add<JsonObject>();
    o["id"] = alarms[i].id;
    o["name"] = alarms[i].name;
    char timeBuf[6];
    snprintf(timeBuf, sizeof(timeBuf), "%02u:%02u", alarms[i].hour, alarms[i].minute);
    o["time"] = timeBuf;
    JsonArray days = o["days"].to<JsonArray>();
    static const char* keys[] = {"L", "M", "Me", "J", "V", "S", "D"};
    for (uint8_t b = 0; b < 7; b++) {
      if (alarms[i].days & (1 << b)) days.add(keys[b]);
    }
    o["rampUp"] = alarms[i].rampUp;
    o["hold"] = alarms[i].hold;
    o["curve"] = alarms[i].curve;
    o["bri"] = alarms[i].bri;
    o["cct"] = alarms[i].cct;
    o["on"] = alarms[i].on;
  }
}

void broadcastState() {
  JsonDocument doc;
  fillState(doc);
  String json;
  serializeJson(doc, json);
  webSocket.broadcastTXT(json);
}

void sendStateTo(uint8_t num) {
  JsonDocument doc;
  fillState(doc);
  String json;
  serializeJson(doc, json);
  webSocket.sendTXT(num, json);
}

uint8_t daysFromJson(JsonArray days) {
  uint8_t mask = 0;
  static const char* keys[] = {"L", "M", "Me", "J", "V", "S", "D"};
  for (JsonVariant v : days) {
    const char* d = v.as<const char*>();
    if (!d) continue;
    for (uint8_t i = 0; i < 7; i++) {
      if (strcmp(d, keys[i]) == 0) mask |= (1 << i);
    }
  }
  return mask;
}

void applyAlarmsJson(JsonArray arr) {
  alarmCount = 0;
  for (JsonObject o : arr) {
    if (alarmCount >= MAX_ALARMS) break;
    Alarm& a = alarms[alarmCount++];
    a.id = o["id"] | nextAlarmId++;
    if (a.id >= nextAlarmId) nextAlarmId = a.id + 1;
    strlcpy(a.name, o["name"] | "Alarme", sizeof(a.name));
    const char* t = o["time"] | "07:00";
    a.hour = clampU16(atoi(t), 0, 23);
    a.minute = clampU16(atoi(t + 3), 0, 59);
    if (o["days"].is<JsonArray>()) a.days = daysFromJson(o["days"].as<JsonArray>());
    else a.days = o["days"] | 0;
    a.rampUp = clampU16(o["rampUp"] | 30, RAMP_MIN, RAMP_MAX);
    a.hold = clampU16(o["hold"] | 15, HOLD_MIN, HOLD_MAX);
    a.curve = clampU16(o["curve"] | 50, 10, 60);
    a.bri = clampU16(o["bri"] | 1895, 1, LEVEL_MAX);
    a.cct = clampU16(o["cct"] | 3200, STRIP_CCT_MIN, STRIP_CCT_MAX);
    a.on = o["on"] | false;
  }
  prefs.putBool("briTenth", true);
  markSave();
}

void applyOffJson(JsonDocument& doc) {
  offOn = doc["on"] | false;
  const char* t = doc["time"] | "23:00";
  offHour = clampU16(atoi(t), 0, 23);
  offMinute = clampU16(atoi(t + 3), 0, 59);
  markSave();
}

void applyModePreset() {
  if (lampMode == MODE_DAY) {
    lampBri = LEVEL_MAX;
    lampCct = 5200;
  } else if (lampMode == MODE_NIGHT) {
    lampBri = 205;
    lampCct = 3000;
  } else if (lampMode == MODE_READ) {
    lampBri = 2048;
    lampCct = 4000;
  }
}

void setManualLamp(bool on, uint16_t bri, uint16_t cct, uint8_t mode) {
  lampOn = on;
  if (on) {
    forceOff = false;
    offFading = false;
  }
  lampMode = mode <= MODE_BREATH_FAST ? mode : MODE_MANUAL;
  if (lampMode == MODE_DAY || lampMode == MODE_NIGHT || lampMode == MODE_READ) {
    applyModePreset();
  } else if (lampMode == MODE_MANUAL) {
    lampBri = clampLevel(bri);
    lampCct = clampU16(cct, STRIP_CCT_MIN, STRIP_CCT_MAX);
  }
  markSave();
}

bool dynamicMode(uint8_t mode) {
  return mode >= MODE_AMBIANCE_SLOW && mode <= MODE_BREATH_FAST;
}

void modeOutput(float* bri, float* cct) {
  *bri = lampBri;
  *cct = lampCct;
  if (!dynamicMode(lampMode)) return;
  const float t = millis() / 1000.0f;
  const bool fast = lampMode == MODE_AMBIANCE_FAST || lampMode == MODE_BREATH_FAST;
  if (lampMode == MODE_AMBIANCE_SLOW || lampMode == MODE_AMBIANCE_FAST) {
    const float briPeriod = fast ? 9.0f : 42.0f;
    const float cctPeriod = fast ? 12.0f : 54.0f;
    const float briWave = 0.5f + 0.5f * sinf(2.0f * PI * t / briPeriod);
    const float cctWave = 0.5f + 0.5f * sinf(2.0f * PI * t / cctPeriod);
    *bri = 700.0f + 1400.0f * briWave;
    *cct = 3100.0f + 1100.0f * cctWave;
  } else {
    const float period = fast ? 5.0f : 28.0f;
    const float wave = 0.5f + 0.5f * sinf(2.0f * PI * t / period);
    *bri = 280.0f + 1500.0f * wave;
    *cct = 3000.0f;
  }
}

void applyManualTargets() {
  float bri = lampBri;
  float cct = lampCct;
  modeOutput(&bri, &cct);
  outBri = (uint16_t)lroundf(bri);
  outCct = (uint16_t)lroundf(cct);
  float ww = 0;
  float cw = 0;
  mixCct(bri, cct, &ww, &cw);
  setChannelTargets(ww, cw);
}

/* Une alarme allume la lampe de H-T jusqu'à H+E, selon sa courbe. */
bool alarmCommand(const Alarm& a, struct tm& now, float* ww, float* cw, float* briOut, float* startMin) {
  const float nowMin = minuteOfDay(now);
  float bestBri = -1;
  float bestWw = 0;
  float bestCw = 0;
  float bestStart = 0;

  for (int dayDelta = 0; dayDelta >= -1; dayDelta--) {
    const int wday = (now.tm_wday + dayDelta + 7) % 7;
    if (!alarmOnDay(a, wday)) continue;
    const float shiftedNow = nowMin - dayDelta * 24.0f * 60.0f;
    const float H = a.hour * 60.0f + a.minute;
    const float offset = shiftedNow - H;
    if (offset < -(float)a.rampUp || offset > (float)a.hold) continue;

    const float progress = rampProgress(offset, a.rampUp, a.curve);
    if (progress <= 0) continue;
    const float bri = progress * (float)a.bri;
    const float cct = (offset < 0) ? cctAtProgress(progress, a.cct) : (float)a.cct;
    float alarmWw = 0;
    float alarmCw = 0;
    mixCct(bri, cct, &alarmWw, &alarmCw);
    if (bri > bestBri) {
      bestBri = bri;
      bestWw = alarmWw;
      bestCw = alarmCw;
      bestStart = H + dayDelta * 24.0f * 60.0f - (float)a.rampUp;
    }
  }

  if (bestBri < 0) return false;
  *ww = bestWw;
  *cw = bestCw;
  *briOut = bestBri;
  if (startMin) *startMin = bestStart;
  return true;
}

void startOffFade(const struct tm& now) {
  offFading = true;
  offFadeStartMs = millis();
  offFadeWw = wwLevel;
  offFadeCw = cwLevel;
  offDoneYday = now.tm_yday;
  forceOff = true;
  forceOffYday = now.tm_yday;
  forceOffMin = minuteOfDay(now);
  lampOn = false;
  markSave();
}

/* Une alarme commencée après l'extinction peut rallumer la lampe. */
bool laterAlarmStarted(struct tm& now) {
  if (!forceOff) return false;
  for (uint8_t i = 0; i < alarmCount; i++) {
    Alarm& a = alarms[i];
    if (!a.on || a.days == 0) continue;
    float ww = 0, cw = 0, bri = 0, startMin = 0;
    if (!alarmCommand(a, now, &ww, &cw, &bri, &startMin)) continue;
    const bool sameDay = forceOffYday == now.tm_yday;
    if (!sameDay || startMin > forceOffMin + 0.01f) return true;
  }
  return false;
}

void tickDawn() {
  struct tm now;
  timeReady = localNow(&now);

  if (timeReady && offOn && !offFading && now.tm_yday != offDoneYday) {
    if (now.tm_hour == offHour && now.tm_min == offMinute) startOffFade(now);
  }

  if (offFading) {
    const uint32_t elapsed = millis() - offFadeStartMs;
    if (elapsed >= OFF_FADE_MS) {
      offFading = false;
      outBri = 0;
      setChannelTargets(0, 0);
    } else {
      const float left = 1.0f - (float)elapsed / (float)OFF_FADE_MS;
      setChannelTargets(offFadeWw * left, offFadeCw * left);
      outBri = (uint16_t)lroundf((offFadeWw + offFadeCw) * left);
    }
    dawnActive = false;
    dawnAlarmId = 0;
    return;
  }

  if (forceOff && timeReady && laterAlarmStarted(now)) forceOff = false;

  float ww = 0;
  float cw = 0;
  float bestBri = -1;
  uint8_t bestId = 0;

  if (timeReady && !forceOff) {
    for (uint8_t i = 0; i < alarmCount; i++) {
      Alarm& a = alarms[i];
      if (!a.on || a.days == 0) continue;
      float alarmWw = 0;
      float alarmCw = 0;
      float alarmBri = 0;
      if (!alarmCommand(a, now, &alarmWw, &alarmCw, &alarmBri, nullptr)) continue;
      if (alarmWw > ww) ww = alarmWw;
      if (alarmCw > cw) cw = alarmCw;
      if (alarmBri > bestBri) {
        bestBri = alarmBri;
        bestId = a.id;
      }
    }
  }

  const bool active = bestBri > 0;
  const bool changed = active != dawnActive || (active && bestId != dawnAlarmId);
  dawnActive = active;
  dawnAlarmId = active ? bestId : 0;

  if (lampOn) {
    applyManualTargets();
    if (changed) broadcastState();
    return;
  }

  outBri = active ? (uint16_t)lroundf(fminf((float)LEVEL_MAX, bestBri)) : 0;
  if (active) {
    const float sum = ww + cw;
    if (sum > 0.5f) {
      const float mWarm = kelvinToMired((float)STRIP_CCT_MIN);
      const float mCool = kelvinToMired((float)STRIP_CCT_MAX);
      const float wwFrac = ww / sum;
      outCct = (uint16_t)lroundf(miredToKelvin(mCool + wwFrac * (mWarm - mCool)));
    }
  }
  setChannelTargets(active ? ww : 0, active ? cw : 0);
  if (changed) broadcastState();
}

void sendGzip(PGM_P data, size_t len, const char* type) {
  server.sendHeader("Content-Encoding", "gzip");
  server.sendHeader("Cache-Control", "no-cache");
  server.send_P(200, type, data, len);
}

void sendPng(PGM_P data, size_t len) {
  server.sendHeader("Cache-Control", "max-age=86400");
  server.send_P(200, "image/png", data, len);
}

void loadWifi() {
  wifiSsid = prefs.getString("wifiSsid", "");
  wifiPass = prefs.getString("wifiPass", "");
  if (wifiSsid.isEmpty()) {
    wifiSsid = WIFI_SSID;
    wifiPass = WIFI_PASS;
    prefs.putString("wifiSsid", wifiSsid);
    prefs.putString("wifiPass", wifiPass);
  }
}

void sendJsonDoc(JsonDocument& doc) {
  String json;
  serializeJson(doc, json);
  server.sendHeader("Cache-Control", "no-cache");
  server.send(200, "application/json", json);
}

void handleWifiScanStart() {
  if (!wifiScanActive) {
    WiFi.scanDelete();
    WiFi.scanNetworks(true);
    wifiScanActive = true;
  }
  JsonDocument doc;
  doc["ok"] = true;
  sendJsonDoc(doc);
}

void handleWifiScanGet() {
  JsonDocument doc;
  const int found = WiFi.scanComplete();
  if (wifiScanActive && found == WIFI_SCAN_RUNNING) {
    doc["done"] = false;
    sendJsonDoc(doc);
    return;
  }

  doc["done"] = true;
  JsonArray networks = doc["networks"].to<JsonArray>();
  if (found > 0) {
    for (int i = 0; i < found; i++) {
      const String ssid = WiFi.SSID(i);
      if (ssid.isEmpty()) continue;
      bool known = false;
      for (JsonObject existing : networks) {
        if (ssid == existing["ssid"].as<const char*>()) {
          known = true;
          if (WiFi.RSSI(i) > existing["rssi"].as<int>()) existing["rssi"] = WiFi.RSSI(i);
          break;
        }
      }
      if (known || networks.size() >= 20) continue;
      JsonObject item = networks.add<JsonObject>();
      item["ssid"] = ssid;
      item["rssi"] = WiFi.RSSI(i);
      item["secure"] = WiFi.encryptionType(i) != WIFI_AUTH_OPEN;
    }
  }
  WiFi.scanDelete();
  wifiScanActive = false;
  sendJsonDoc(doc);
}

void handleWifiJoin() {
  JsonDocument doc;
  if (deserializeJson(doc, server.arg("plain"))) {
    server.send(400, "application/json", "{\"ok\":false}");
    return;
  }
  String ssid = doc["ssid"] | "";
  String pass = doc["pass"] | "";
  ssid.trim();
  if (ssid.isEmpty() || ssid.length() > 32 || pass.length() > 64) {
    server.send(400, "application/json", "{\"ok\":false}");
    return;
  }
  pendingSsid = ssid;
  pendingPass = pass;
  wifiJoinPending = true;
  wifiJoinStartMs = millis();
  wifiJoinStatus = "connecting";
  WiFi.begin(pendingSsid.c_str(), pendingPass.c_str());
  JsonDocument reply;
  reply["ok"] = true;
  reply["join"] = wifiJoinStatus;
  sendJsonDoc(reply);
}

void handleWifiStatus() {
  JsonDocument doc;
  doc["ssid"] = wifiSsid;
  doc["on"] = WiFi.status() == WL_CONNECTED;
  doc["join"] = wifiJoinStatus;
  sendJsonDoc(doc);
}

void tickWifiJoin() {
  if (!wifiJoinPending) return;
  if (WiFi.status() == WL_CONNECTED && WiFi.SSID() == pendingSsid) {
    wifiSsid = pendingSsid;
    wifiPass = pendingPass;
    prefs.putString("wifiSsid", wifiSsid);
    prefs.putString("wifiPass", wifiPass);
    wifiJoinPending = false;
    wifiJoinStatus = "ok";
    staWasConnected = false;
    broadcastState();
    return;
  }
  if (millis() - wifiJoinStartMs < 15000) return;
  wifiJoinPending = false;
  wifiJoinStatus = "fail";
  WiFi.begin(wifiSsid.c_str(), wifiPass.c_str());
  broadcastState();
}

void handleState() {
  JsonDocument doc;
  fillState(doc);
  String json;
  serializeJson(doc, json);
  server.sendHeader("Cache-Control", "no-cache");
  server.send(200, "application/json", json);
}

void webSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) {
    sendStateTo(num);
    return;
  }
  if (type != WStype_TEXT || length == 0) return;

  JsonDocument doc;
  if (deserializeJson(doc, payload, length)) return;

  const char* kind = doc["t"] | "";
  if (strcmp(kind, "lamp") == 0) {
    setManualLamp(doc["on"] | false, doc["bri"] | lampBri, doc["cct"] | lampCct, doc["mode"] | MODE_MANUAL);
    broadcastState();
    return;
  }
  if (strcmp(kind, "alarms") == 0 && doc["alarms"].is<JsonArray>()) {
    applyAlarmsJson(doc["alarms"].as<JsonArray>());
    saveState();
    broadcastState();
    return;
  }
  if (strcmp(kind, "off") == 0) {
    applyOffJson(doc);
    saveState();
    broadcastState();
    return;
  }
  if (strcmp(kind, "get") == 0) sendStateTo(num);
}

void handleNotFound() {
  if (server.method() == HTTP_GET) {
    sendGzip(reinterpret_cast<PGM_P>(INDEX_HTML_GZ), INDEX_HTML_GZ_LEN, "text/html; charset=utf-8");
    return;
  }
  server.send(404, "text/plain", "Not found");
}

void setup() {
  Serial.begin(115200);
  delay(400);
  Serial.println();
  Serial.println("Aube boot");

  pinMode(PIN_LED, OUTPUT);
  digitalWrite(PIN_LED, HIGH);
  if (!ledcAttach(PIN_WW, 1000, PWM_BITS) || !ledcAttach(PIN_CW, 1000, PWM_BITS)) {
    Serial.println("PWM attach failed");
  }

  prefs.begin("aube", false);
  loadState();
  loadWifi();
  lampCct = clampU16(lampCct, STRIP_CCT_MIN, STRIP_CCT_MAX);
  lastSlewMs = millis();
  writePwm(0, 0);
  tickDawn();

  WiFi.mode(WIFI_AP_STA);
  WiFi.setHostname("aube");
  WiFi.softAP(AP_SSID, AP_PASS);
  Serial.printf("AP %s  IP %s\n", AP_SSID, WiFi.softAPIP().toString().c_str());

  WiFi.begin(wifiSsid.c_str(), wifiPass.c_str());
  Serial.printf("STA connecting to %s", wifiSsid.c_str());
  const uint32_t t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < 20000) {
    delay(250);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("STA IP %s\n", WiFi.localIP().toString().c_str());
    startNtp();
    startMdns();
  } else {
    Serial.println("STA failed — AP only");
  }

  server.on("/", HTTP_GET, []() {
    sendGzip(reinterpret_cast<PGM_P>(INDEX_HTML_GZ), INDEX_HTML_GZ_LEN, "text/html; charset=utf-8");
  });
  server.on("/index.html", HTTP_GET, []() {
    sendGzip(reinterpret_cast<PGM_P>(INDEX_HTML_GZ), INDEX_HTML_GZ_LEN, "text/html; charset=utf-8");
  });
  server.on("/style.css", HTTP_GET, []() {
    sendGzip(reinterpret_cast<PGM_P>(STYLE_CSS_GZ), STYLE_CSS_GZ_LEN, "text/css; charset=utf-8");
  });
  server.on("/app.js", HTTP_GET, []() {
    sendGzip(reinterpret_cast<PGM_P>(APP_JS_GZ), APP_JS_GZ_LEN, "application/javascript; charset=utf-8");
  });
  server.on("/api/state", HTTP_GET, handleState);
  server.on("/api/wifi/scan", HTTP_POST, handleWifiScanStart);
  server.on("/api/wifi/scan", HTTP_GET, handleWifiScanGet);
  server.on("/api/wifi", HTTP_POST, handleWifiJoin);
  server.on("/api/wifi", HTTP_GET, handleWifiStatus);
  server.on("/manifest.webmanifest", HTTP_GET, []() {
    server.sendHeader("Cache-Control", "no-cache");
    server.send_P(200, "application/manifest+json", MANIFEST);
  });
  server.on("/apple-touch-icon.png", HTTP_GET, []() {
    sendPng(reinterpret_cast<PGM_P>(APPLE_TOUCH_ICON_PNG), APPLE_TOUCH_ICON_PNG_LEN);
  });
  server.on("/apple-touch-icon-precomposed.png", HTTP_GET, []() {
    sendPng(reinterpret_cast<PGM_P>(APPLE_TOUCH_ICON_PNG), APPLE_TOUCH_ICON_PNG_LEN);
  });
  server.on("/icon-192.png", HTTP_GET, []() {
    sendPng(reinterpret_cast<PGM_P>(ICON_192_PNG), ICON_192_PNG_LEN);
  });
  server.onNotFound(handleNotFound);
  server.begin();

  webSocket.begin();
  webSocket.onEvent(webSocketEvent);

  Serial.println("HTTP server on :80");
  Serial.println("WebSocket on :81");
}

void startMdns() {
  if (MDNS.begin("aube")) {
    MDNS.addService("http", "tcp", 80);
    Serial.println("mDNS http://aube.local/");
  } else {
    Serial.println("mDNS failed");
  }
}

void onNtpSync(struct timeval*) {
  ntpPulse = true;
}

/* NTP dès que la box répond. Sans sync récente, l'heure peut dériver. */
void startNtp() {
  sntp_set_time_sync_notification_cb(onNtpSync);
  configTzTime(TZ_PARIS, "pool.ntp.org", "time.nist.gov");
  sntp_set_sync_interval(NTP_SYNC_INTERVAL_MS);
  ntpStarted = true;
  staWasConnected = true;
}

void setNtpSynced(bool synced) {
  if (ntpSynced == synced) return;
  ntpSynced = synced;
  broadcastState();
}

void tickNetwork() {
  tickWifiJoin();
  const bool sta = WiFi.status() == WL_CONNECTED;
  if (!sta) {
    ntpStarted = false;
    staWasConnected = false;
    setNtpSynced(false);
    if (!wifiJoinPending && millis() - lastWifiRetryMs >= 15000) {
      lastWifiRetryMs = millis();
      WiFi.begin(wifiSsid.c_str(), wifiPass.c_str());
    }
    return;
  }

  if (!staWasConnected) {
    Serial.printf("STA IP %s\n", WiFi.localIP().toString().c_str());
    startNtp();
    startMdns();
  }

  const sntp_sync_status_t sync = sntp_get_sync_status();
  if (ntpPulse || sync == SNTP_SYNC_STATUS_COMPLETED || sync == SNTP_SYNC_STATUS_IN_PROGRESS) {
    ntpPulse = false;
    lastNtpOkMs = millis();
    setNtpSynced(true);
    return;
  }

  if (ntpSynced && millis() - lastNtpOkMs > NTP_STALE_MS) setNtpSynced(false);
}

void loop() {
  server.handleClient();
  webSocket.loop();
  tickNetwork();

  const uint32_t nowMs = millis();
  if (nowMs - lastDawnMs >= 20) {
    lastDawnMs = nowMs;
    tickDawn();
  }
  if (nowMs - lastSlewMs >= 8) {
    if (lampOn && dynamicMode(lampMode) && !offFading) applyManualTargets();
    slewOutputs();
  }
  static uint32_t lastDawnBroadcastMs = 0;
  const bool liveMode = lampOn && dynamicMode(lampMode);
  if ((dawnActive || liveMode || offFading) && nowMs - lastDawnBroadcastMs >= 2000) {
    lastDawnBroadcastMs = nowMs;
    broadcastState();
  }
  if (savePending && nowMs - lastSaveMs > 800) saveState();
}
