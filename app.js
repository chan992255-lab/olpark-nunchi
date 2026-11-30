/* 올팍 눈치게임 — 올림픽공원 주차 골든타임 추천 */
import PERF from './src/data/performances.js';

/* ------------------------------------------------------------------ *
 * 0. 상수 · 기준 데이터
 * ------------------------------------------------------------------ */
const API_URL = 'https://www.ksponco.or.kr/online/main/parkingorsApi.do?apiKey=PARKING21803504';
const CAPACITY = 2200;            // 동2·남2·북2문 전체 주차 가능 대수 (기관 공개값)
const PERSONS_PER_CAR = 2.4;      // 차량당 평균 탑승 인원(가정)
const PARK_SHARE = 0.35;          // 공연장 차량 중 동2·남2·북2문 주차장을 쓰는 비율(가정 · 남3·남4·서1·서2문·주변 유료주차장 분산 반영)

// 공연장 : 좌석 규모 · 가장 가까운 주차장 · 주 출입문
const VENUES = {
  'KSPO DOME': { seats: 14594, seatsNote: '공식', lots: 'P5', gates: ['북2', '동2', '남2'], cls: 'large' },
  '티켓링크 라이브 아레나': { seats: 5000, seatsNote: '추정', lots: 'P6', gates: ['동2', '북2', '남2'], cls: 'mid' },
  '티켓링크 라이브 아레나(핸드볼경기장)': { seats: 5000, seatsNote: '추정', lots: 'P6', gates: ['동2', '북2', '남2'], cls: 'mid' },
  '올림픽홀': { seats: 3000, seatsNote: '추정', lots: 'P2 · 올림픽홀 지하', gates: ['동2', '남2', '북2'], cls: 'mid' },
  '올림픽공원 우리금융아트홀': { seats: 1200, seatsNote: '추정', lots: 'P7', gates: ['남2', '동2', '북2'], cls: 'small' },
  '우리금융아트홀': { seats: 1200, seatsNote: '추정', lots: 'P7', gates: ['남2', '동2', '북2'], cls: 'small' },
  '뮤즈라이브': { seats: 700, seatsNote: '추정', lots: 'P7 인근', gates: ['남2', '동2', '북2'], cls: 'small' },
  'K-아트홀': { seats: 900, seatsNote: '추정', lots: 'P1', gates: ['남2', '동2', '북2'], cls: 'small' }
};

// 시설별 가장 가까운 주차장 (기관 '주차 안내' 원문)
const FACILITIES = [
  { key: 'kspo', name: 'KSPO DOME (올림픽체조경기장)', lot: 'P5', cap: 176, min: 1, gates: ['북2', '동2', '남2'] },
  { key: 'hall', name: '올림픽홀', lot: 'P2 · 올림픽홀 지하주차장', cap: 320, min: 2, gates: ['동2', '남2', '북2'] },
  { key: 'arena', name: '티켓링크 라이브 아레나 (핸드볼경기장)', lot: 'P6', cap: 167, min: 2, gates: ['동2', '북2', '남2'] },
  { key: 'art', name: '우리금융아트홀 (올림픽역도경기장)', lot: 'P7', cap: 137, min: 2, gates: ['남2', '동2', '북2'] },
  { key: 'kart', name: 'K-아트홀 (태권도공연장)', lot: 'P1', cap: 562, min: 4, gates: ['남2', '동2', '북2'] },
  { key: 'pool', name: '올림픽수영장', lot: 'P4', cap: 117, min: 1, gates: ['북2', '동2', '남2'] },
  { key: 'tennis', name: '올림픽테니스경기장', lot: 'P11', cap: 190, min: 2, gates: ['동2', '남2', '북2'] },
  { key: 'park', name: '공원 나들이 (88잔디마당·들꽃마루)', lot: 'P1B · P2 · P3', cap: null, min: 3, gates: ['동2', '남2', '북2'] }
];

const GATE_ZONES = [
  { gate: '북2문', lots: 'P4, P5', facilities: '서울백제어린이박물관 · 피크닉장 · 올림픽수영장 · 88호수수변무대 · KSPO DOME · 움집터전시관' },
  { gate: '동2문', lots: 'P1B, P2, P3, 테니스장, 그래피티의 벽', facilities: '올림픽테니스장 · 올림픽홀 · KSPO DOME · 티켓링크 라이브 아레나 · 만남의 광장 · 88잔디마당 · K-아트홀 · 장미광장 · 들꽃마루 · 한얼광장' },
  { gate: '남2문', lots: 'P1A, P6, P7', facilities: '벨로드롬 · 우리금융아트홀 · 스포츠비즈홀 · 티켓링크 라이브 아레나 · 뮤즈라이브 · 야생화단지' }
];

const TRANSIT = [
  { line: '5호선', cls: 'b5', station: '올림픽공원역', walk: '3·9호선 환승 없이 바로', desc: '동2문·남2문까지 도보 5~10분. KSPO DOME·올림픽홀 공연 때 가장 많이 쓰이는 역이에요.' },
  { line: '9호선', cls: 'b9', station: '올림픽공원역 / 한성백제역', walk: '급행 정차', desc: '한성백제역은 남3·남4문 쪽이라 소마미술관·몽촌토성 방문에 가깝습니다.' },
  { line: '8호선', cls: 'b8', station: '몽촌토성역', walk: '서1문 방면', desc: '국립스포츠박물관·평화의 광장 쪽으로 들어갈 때 편해요. 공연장과는 조금 멀어 덜 붐빕니다.' }
];

// 요일·시간대 기본 점유율(%) — 05시~23시, 정시 앵커
const BASE = {
  // 야간에도 월주차 등록 차량이 남아 약 30% 수준이 유지된다
  weekday: [31, 33, 38, 44, 49, 52, 54, 53, 52, 53, 55, 58, 61, 64, 66, 62, 54, 43, 33],
  sat:     [30, 31, 34, 39, 46, 54, 60, 63, 64, 64, 62, 59, 56, 53, 48, 41, 35, 31, 29],
  sun:     [30, 31, 33, 37, 43, 51, 58, 61, 62, 62, 61, 58, 55, 51, 46, 39, 33, 29, 27]
};
const HOUR_START = 5, HOUR_END = 23;

const WEATHER = {
  clear: { label: '맑음', icon: '☀️', park: 1.00, car: 1.00 },
  cloud: { label: '흐림', icon: '☁️', park: 0.95, car: 1.02 },
  rain:  { label: '비',   icon: '🌧️', park: 0.70, car: 1.18 },
  snow:  { label: '눈',   icon: '❄️', park: 0.55, car: 1.25 },
  dust:  { label: '미세먼지 나쁨', icon: '😷', park: 0.80, car: 1.10 }
};

// 없는 요소를 참조해도 화면이 멈추지 않도록 안전한 대체 객체를 돌려준다
function missingNode(sel) {
  if (!missingNode._warned) missingNode._warned = new Set();
  if (!missingNode._warned.has(sel)) { missingNode._warned.add(sel); console.warn('[olpark] 요소를 찾지 못했습니다:', sel); }
  return {
    innerHTML: '', textContent: '', value: '', disabled: false, dataset: {},
    style: new Proxy({}, { get: () => '', set: () => true }),
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    addEventListener() {}, removeEventListener() {}, appendChild() {}, removeChild() {},
    setAttribute() {}, getAttribute() { return null; }, focus() {}, querySelector() { return null; }
  };
}
const $ = (s, r = document) => r.querySelector(s) || missingNode(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ------------------------------------------------------------------ *
 * 1. 시간 · 날짜 유틸
 * ------------------------------------------------------------------ */
const pad = n => String(n).padStart(2, '0');
const hhmm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

function dayTypeOf(date) {
  const w = date.getDay();
  if (w === 0) return 'sun';
  if (w === 6) return 'sat';
  return 'weekday';
}
function baseCurve(dayType) {
  const arr = BASE[dayType] || BASE.weekday;
  const out = [];
  for (let m = HOUR_START * 60; m <= HOUR_END * 60; m += 30) {
    const h = Math.floor(m / 60), idx = h - HOUR_START;
    const frac = (m % 60) / 60;
    const a = arr[Math.min(idx, arr.length - 1)];
    const b = arr[Math.min(idx + 1, arr.length - 1)];
    out.push({ t: m, v: a + (b - a) * frac });
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * 2. 예측 모델
 * ------------------------------------------------------------------ */
function showsOn(dateStr) {
  return (PERF[dateStr] || []).filter(s => s.t);
}
function venueOf(show) {
  const p = (show.p || '').trim();
  return VENUES[p] || null;
}
// 공연 일정에서 '관람객 규모'와 '시작 시각'을 뽑는다
function showProfile(show) {
  const v = venueOf(show);
  const tm = show.tm || '';
  let start = null;
  const m = tm.match(/(\d{1,2})\s*(?:시|:)\s*(\d{1,2})?/);
  if (m) {
    let h = parseInt(m[1], 10);
    if (/오후|PM|pm/.test(tm) && h < 12) h += 12;
    if (/오전|AM|am/.test(tm) && h === 12) h = 0;
    if (h >= 5 && h <= 23) start = h * 60 + (m[2] ? parseInt(m[2], 10) : 0);
  }
  return {
    show, venue: v, seats: v ? v.seats : 3000, seatsNote: v ? v.seatsNote : '추정',
    start: start ?? 19 * 60
  };
}

/**
 * 하루 시간대별 예상 점유율(%) 시계열을 만든다.
 * @param {Date} date
 * @param {object} opt { events:[{seats,start,duration}], carShare, weather, calibration, nowMin }
 */
function buildSeries(date, opt = {}) {
  const dayType = dayTypeOf(date);
  const wx = WEATHER[opt.weather || 'clear'] || WEATHER.clear;
  const carShare = (opt.carShare ?? 30) / 100 * wx.car;

  // 기본 수요 (요일 프로파일 × 날씨 보정)
  let base = baseCurve(dayType).map(p => ({ t: p.t, v: p.v * (dayType === 'weekday' ? 1 : wx.park) }));

  // 공연 수요 — 그날 공연을 모두 더한다
  const events = (opt.events || []).filter(e => e && e.seats > 0 && e.start != null);
  if (events.length) {
    const flows = base.map(() => 0);
    events.forEach(ev => {
      const cars = ev.seats * carShare / PERSONS_PER_CAR * PARK_SHARE;
      const duration = ev.duration ?? 120;
      const arr = base.map(p => {
        const d = p.t - ev.start;
        return (d <= 10 && d >= -170) ? Math.exp(-Math.pow((d + 72) / 52, 2)) : 0;
      });
      const dep = base.map(p => {
        const de = p.t - (ev.start + duration);
        return (de >= 0 && de <= 90) ? Math.exp(-Math.pow((de - 40) / 38, 2)) : 0;
      });
      const sa = arr.reduce((a, b) => a + b, 0) || 1;
      const sd = dep.reduce((a, b) => a + b, 0) || 1;
      base.forEach((p, i) => { flows[i] += cars * (arr[i] / sa) - cars * (dep[i] / sd); });
    });
    let pool = 0;
    base = base.map((p, i) => {
      pool += flows[i];
      return { t: p.t, v: p.v + Math.max(0, pool) / CAPACITY * 100 };
    });
  }

  // 실시간 오차 보정 (현재 시각 기준, 3시간 감쇠)
  const cal = opt.calibration || 0;
  if (cal) {
    const nowMin = opt.nowMin ?? null;
    base = base.map(p => {
      if (nowMin == null) return p;
      const ahead = (p.t - nowMin) / 60;
      const w = ahead >= 0 ? Math.exp(-ahead / 3) : Math.exp(ahead / 1.5);
      return { t: p.t, v: p.v + cal * w };
    });
  }

  return base.map(p => ({ t: p.t, v: Math.max(0, Math.min(100, p.v)) }));
}

// 주차 성공 확률: 도착 시각의 예상 점유율 → 확률
function successProb(v) {
  if (v <= 70) return 0.99;
  const p = 1 / (1 + Math.exp((v - 93) / 3.2));
  return Math.max(0.03, Math.min(0.99, p));
}

function stateOf(v) {
  if (v >= 95) return { label: '만차', color: 'var(--full)', cls: 'full' };
  if (v >= 85) return { label: '매우 혼잡', color: 'var(--full)', cls: 'full' };
  if (v >= 70) return { label: '혼잡', color: 'var(--busy)', cls: 'busy' };
  if (v >= 50) return { label: '보통', color: 'var(--mid)', cls: 'mid' };
  return { label: '여유', color: 'var(--free)', cls: 'free' };
}
const colorOf = v => v >= 85 ? '#d92d20' : v >= 70 ? '#e8590c' : v >= 50 ? '#d99a00' : '#16a34a';

/* ------------------------------------------------------------------ *
 * 3. 문별 분산 모델
 * ------------------------------------------------------------------ */
const GATE_CAP = { '동2': 1000, '남2': 700, '북2': 500 }; // 전체 2,200대의 문별 배분(추정)
const GATE_BASE_SHARE = { '동2': 0.40, '남2': 0.35, '북2': 0.25 };

function gateBreakdown(date, timeMin, opt = {}) {
  const series = buildSeries(date, opt);
  const point = nearestPoint(series, timeMin);
  const total = point ? point.v : 0;
  const totalCars = total / 100 * CAPACITY;

  // 공연별 차량을 각 공연장의 주 출입문에 배분
  const add = { '동2': 0, '남2': 0, '북2': 0 };
  let extraCars = 0;
  (opt.shows || []).forEach(sp => {
    if (!sp.venue) return;
    const cars = sp.seats * ((opt.carShare ?? 30) / 100) / PERSONS_PER_CAR * PARK_SHARE;
    extraCars += cars;
    const w = [0.5, 0.3, 0.2];
    sp.venue.gates.forEach((g, i) => { if (add[g] != null) add[g] += cars * w[i]; });
  });

  const baseCars = Math.max(0, totalCars - extraCars);
  const out = {};
  ['동2', '남2', '북2'].forEach(g => {
    const cars = baseCars * GATE_BASE_SHARE[g] + add[g];
    out[g] = {
      gate: g,
      cars: Math.round(cars),
      cap: GATE_CAP[g],
      pct: Math.max(0, Math.min(100, cars / GATE_CAP[g] * 100))
    };
  });
  return out;
}

/* ------------------------------------------------------------------ *
 * 4. 실시간 주차 API
 * ------------------------------------------------------------------ */
const live = { cars: null, at: null, ok: false };

async function fetchLive() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${API_URL}&_=${Date.now()}`, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const row = Array.isArray(data) ? data[0] : data;
    const v = Number(row?.parking_sum);
    if (!Number.isFinite(v)) throw new Error('parking_sum 없음');
    live.cars = v; live.at = new Date(); live.ok = true;
  } catch (e) {
    live.ok = false;
    console.warn('실시간 주차 API 실패:', e.message);
  } finally {
    clearTimeout(timer);
  }
  return live;
}

/* ------------------------------------------------------------------ *
 * 5. 차트
 * ------------------------------------------------------------------ */
function nearestPoint(series, t) {
  let best = null, bd = Infinity;
  series.forEach(p => { const d = Math.abs(p.t - t); if (d < bd) { bd = d; best = p; } });
  return best;
}
const valueAt = (series, t) => (nearestPoint(series, t) || { v: 0 }).v;

function renderChart(el, series, opts = {}) {
  const W = 640, H = opts.height || 220, P = { l: 30, r: 12, t: 14, b: 24 };
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const t0 = series[0].t, t1 = series[series.length - 1].t;
  const x = t => P.l + (t - t0) / (t1 - t0) * iw;
  const y = v => P.t + ih - (v / 100) * ih;

  const path = series.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const area = `${path} L${x(t1).toFixed(1)},${(P.t + ih).toFixed(1)} L${x(t0).toFixed(1)},${(P.t + ih).toFixed(1)} Z`;

  // 구간별 색상 포인트
  const dots = series.map(p => {
    if (p.t % 60 !== 0) return '';
    return `<circle cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="2.6" fill="${colorOf(p.v)}" />`;
  }).join('');

  // 시간 눈금
  let ticks = '';
  for (let h = 6; h <= 22; h += 4) {
    ticks += `<text x="${x(h * 60).toFixed(1)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#94a3b8">${h}시</text>`;
  }
  // 기준선
  const grid = [50, 70, 85].map(v =>
    `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#eef2f8" stroke-width="1" />
     <text x="${P.l - 6}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#b6c2d2">${v}</text>`).join('');

  // 골든타임 구간 강조
  let bands = '';
  (opts.bands || []).forEach(b => {
    const x1 = x(Math.max(t0, b.from)), x2 = x(Math.min(t1, b.to));
    if (x2 > x1) bands += `<rect x="${x1.toFixed(1)}" y="${P.t}" width="${(x2 - x1).toFixed(1)}" height="${ih}" fill="rgba(22,163,74,.09)" />`;
  });

  // 지금 표시
  let nowMark = '';
  if (opts.nowMin != null && opts.nowMin >= t0 && opts.nowMin <= t1) {
    nowMark = `<line x1="${x(opts.nowMin).toFixed(1)}" x2="${x(opts.nowMin).toFixed(1)}" y1="${P.t}" y2="${P.t + ih}"
      stroke="#2563eb" stroke-width="1.5" stroke-dasharray="3 3" />
      <text x="${x(opts.nowMin).toFixed(1)}" y="${P.t - 3}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#2563eb">지금</text>`;
  }
  // 선택 시각
  let pickMark = '';
  if (opts.pickMin != null) {
    const v = valueAt(series, opts.pickMin);
    pickMark = `<circle cx="${x(opts.pickMin).toFixed(1)}" cy="${y(v).toFixed(1)}" r="5" fill="#fff" stroke="#0f172a" stroke-width="2.5" />`;
  }

  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="시간대별 예상 주차 점유율">
    <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2563eb" stop-opacity=".22"/>
      <stop offset="100%" stop-color="#2563eb" stop-opacity="0"/>
    </linearGradient></defs>
    ${bands}${grid}
    <path d="${area}" fill="url(#ga)"/>
    <path d="${path}" fill="none" stroke="#2563eb" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}${nowMark}${pickMark}${ticks}
  </svg>`;
}

/* ------------------------------------------------------------------ *
 * 6. 상태
 * ------------------------------------------------------------------ */
const state = {
  tab: 'now',
  arrive: 17 * 60,
  purpose: 'show',
  mode: 'car',
  date: ymd(new Date()),
  gateTime: 17 * 60,
  facility: 'kspo',
  sim: { weather: 'clear', scale: 8000, showTime: 19 * 60, carShare: 30, day: 'weekday' }
};

function todayStr() { return ymd(new Date()); }
function dateOf(str) { const [y, m, d] = str.split('-').map(Number); return new Date(y, m - 1, d); }
function purposeAudience(dateStr, purpose) {
  const shows = showsOn(dateStr);
  const events = [];
  shows.forEach(s => {
    const v = venueOf(s);
    if (!v) return;
    const dur = parseInt(String(s.dur || '').replace(/[^0-9]/g, ''), 10);
    events.push({
      seats: v.seats * (purpose === 'show' ? 1 : 0.5),
      start: showProfile(s).start,
      duration: Number.isFinite(dur) && dur > 0 ? dur : 120,
      show: s, venue: v
    });
  });
  return {
    events,
    audience: events.reduce((a, e) => a + e.seats, 0),
    shows: shows.map(s => ({ show: s, venue: venueOf(s), seats: venueOf(s)?.seats ?? 0 }))
  };
}

// 오늘 실시간 보정값
function liveCalibration() {
  if (!live.ok || live.cars == null) return { offset: 0, text: '실시간 미연결' };
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const livePct = Math.min(100, live.cars / CAPACITY * 100);
  const model = buildSeries(now, {
    events: purposeAudience(todayStr(), 'show').events,
    carShare: 30, weather: 'clear', nowMin: null, calibration: 0
  });
  const modelPct = valueAt(model, nowMin);
  let off = livePct - modelPct;
  off = Math.max(-12, Math.min(12, off));
  return { offset: off, text: `${off >= 0 ? '+' : ''}${off.toFixed(1)}%p 실시간 보정`, livePct, modelPct };
}

/* ------------------------------------------------------------------ *
 * 7. 탭 1 : 지금
 * ------------------------------------------------------------------ */
function renderLive() {
  const pct = live.ok && live.cars != null ? Math.min(100, live.cars / CAPACITY * 100) : null;
  const st = pct == null ? { label: '연결 실패', color: 'var(--ink-3)' } : stateOf(pct);

  const fill = $('#gaugeFill');
  const C = 2 * Math.PI * 50;
  fill.style.stroke = pct == null ? 'var(--ink-3)' : st.color;
  fill.style.strokeDashoffset = String(C - (C * (pct == null ? 0 : pct) / 100));

  $('#livePct').textContent = pct == null ? '—' : Math.round(pct);
  $('#liveCars').textContent = live.cars != null ? live.cars.toLocaleString('ko-KR') : '—';
  $('#liveState').textContent = st.label;
  $('#liveState').style.color = st.color;

  const pill = $('#livePill');
  if (live.ok && live.at) {
    pill.classList.remove('is-off');
    $('#livePillText').textContent = '실시간 연동';
    $('#liveTime').textContent = `${pad(live.at.getHours())}:${pad(live.at.getMinutes())} 기준 · 기관 실시간 데이터`;
  } else {
    pill.classList.add('is-off');
    $('#livePillText').textContent = '예측 모드';
    $('#liveTime').textContent = '실시간 연결이 지연되어 예측값으로 표시합니다';
  }

  // 눈치 지수: 지금 혼잡도 + 30분 뒤 변화
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const prof = purposeAudience(todayStr(), 'show');
  const series = buildSeries(now, { events: prof.events, carShare: 30, nowMin, calibration: live.ok ? liveCalibration().offset : 0 });
  const nowV = pct != null ? pct : valueAt(series, nowMin);
  const soonV = valueAt(series, Math.min(23 * 60, nowMin + 30));
  const score = Math.max(0, Math.min(100, Math.round(nowV)));
  $('#nunchiScore').textContent = `${score} / 100`;
  $('#nunchiBar').style.width = `${score}%`;

  let msg;
  if (score >= 85) msg = '지금은 사실상 만차예요. 차를 두고 오거나, 30분 뒤를 노리는 게 나아요.';
  else if (score >= 70) msg = '꽤 붐비는 시간이에요. 지금 출발하면 입구에서 조금 기다릴 수 있어요.';
  else if (score >= 50) msg = '무난한 편이에요. 조금만 서두르면 여유 있게 들어갈 수 있어요.';
  else msg = '지금이 기회예요. 이 시간대에 도착하면 바로 주차할 수 있어요.';
  if (soonV - nowV > 8) msg += ' 30분 뒤에는 더 막힐 예정이니 서두르세요.';
  else if (nowV - soonV > 8) msg += ' 30분만 기다리면 한결 수월해져요.';
  $('#nunchiMsg').textContent = msg;
}

function renderAdvice() {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const prof = purposeAudience(todayStr(), 'show');
  const cal = live.ok ? liveCalibration().offset : 0;
  const series = buildSeries(now, { events: prof.events, carShare: 30, nowMin, calibration: cal });

  // 지금 출발 → 10분 뒤 도착 가정
  const arrival = Math.min(23 * 60, nowMin + 10);
  const v = valueAt(series, arrival);
  const p = successProb(v);
  const st = stateOf(v);
  const chip = $('#adviceChip');
  if (nowMin >= 22 * 60) {
    chip.textContent = '입차 마감';
    chip.style.color = 'var(--ink-2)';
  } else {
    chip.textContent = `${Math.round(p * 100)}% 성공`;
    chip.style.color = p >= 0.75 ? 'var(--free)' : p >= 0.45 ? 'var(--busy)' : 'var(--full)';
  }

  let text;
  if (nowMin >= 22 * 60) {
    text = `<b>지금은 입차 마감 이후예요.</b> 기관 안내 기준 올림픽공원 주차장 입차시간은 06:00~22:00입니다. 내일 아침 6시 이후를 노리시는 게 좋아요.`;
  } else if (p >= 0.85) text = `<b>지금 출발하면 좋아요.</b> ${hhmm(arrival)}쯤 도착하면 예상 점유율 ${Math.round(v)}%로, 바로 들어갈 가능성이 높아요.`;
  else if (p >= 0.5) text = `<b>가능은 하지만 눈치가 보여요.</b> ${hhmm(arrival)} 도착 예상 점유율 ${Math.round(v)}%. 입구에서 5~10분 기다릴 수 있어요.`;
  else text = `<b>지금은 피하는 게 좋아요.</b> ${hhmm(arrival)} 도착 예상 점유율 ${Math.round(v)}%(${st.label}). 한 시간 뒤나 대중교통을 권해요.`;

  // 다음 여유 시간대 찾기
  let bestSlot = null;
  for (let t = arrival; t <= 23 * 60; t += 30) {
    const vv = valueAt(series, t);
    if (successProb(vv) >= 0.8) { bestSlot = { t, v: vv }; break; }
  }
  const showTxt = prof.shows.length ? `${prof.shows.length}건` : '없음';
  $('#adviceGrid').innerHTML = `
    <div class="cell"><p>지금 예상</p><strong style="color:${st.color}">${Math.round(v)}%</strong></div>
    <div class="cell"><p>오늘 공연</p><strong>${showTxt}</strong></div>
    <div class="cell"><p>다음 여유</p><strong>${bestSlot ? hhmm(bestSlot.t) : '—'}</strong></div>`;
  $('#adviceText').innerHTML = text;

  // 오늘 차트
  const nowV = live.ok ? Math.min(100, live.cars / CAPACITY * 100) : valueAt(series, nowMin);
  const bands = [];
  if (bestSlot) bands.push({ from: bestSlot.t, to: Math.min(23 * 60, bestSlot.t + 60) });
  renderChart($('#todayChartWrap'), series, { nowMin, bands });
  $('#todayNote').textContent = prof.shows.length
    ? `오늘 공연 ${prof.shows.length}건 반영 · 예상 관람객 약 ${Math.round(prof.audience).toLocaleString('ko-KR')}명 기준`
    : '오늘은 공연이 없는 날이라 공원 이용 패턴만 반영했어요.';
}

function renderTodayShows() {
  const shows = showsOn(todayStr());
  const el = $('#todayShows');
  if (!shows.length) {
    el.innerHTML = `<div class="empty">오늘 올림픽공원 공연은 없어요. 공원 나들이라면 한결 수월한 날이에요.</div>`;
    return;
  }
  el.innerHTML = shows.map(s => {
    const v = venueOf(s);
    return `<article class="show">
      <div class="s-top"><h3>${escapeHtml(s.t)}</h3><span class="venue">${escapeHtml((s.p || '').replace('(핸드볼경기장)', '').trim())}</span></div>
      <p>${escapeHtml(s.tm || '일자별 공연 시간 상이')}${s.dur ? ' · ' + escapeHtml(s.dur) : ''}</p>
      ${v ? `<p class="muted">좌석 약 ${v.seats.toLocaleString('ko-KR')}석 (${v.seatsNote}) · 가까운 주차장 ${v.lots}</p>` : ''}
    </article>`;
  }).join('');
}

function renderWeek() {
  const rows = [];
  const base = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const ds = ymd(d);
    const prof = purposeAudience(ds, 'show');
    const series = buildSeries(d, { events: prof.events, carShare: 30 });
    const peak = series.reduce((a, b) => b.v > a.v ? b : a, series[0]);
    const st = stateOf(peak.v);
    rows.push(`<div class="week-row ${i === 0 ? 'is-today' : ''}">
      <div class="d"><b>${i === 0 ? '오늘' : DOW[d.getDay()] + '요일'}</b>${d.getMonth() + 1}/${d.getDate()}</div>
      <div class="week-bar"><i style="width:${peak.v}%;background:${colorOf(peak.v)}"></i></div>
      <div class="v">${hhmm(peak.t)}<br><span style="color:${st.color};font-weight:700">${Math.round(peak.v)}%</span></div>
    </div>`);
  }
  $('#weekList').innerHTML = rows.join('');
}

/* ------------------------------------------------------------------ *
 * 8. 탭 2 : 골든타임
 * ------------------------------------------------------------------ */
function renderDateStrip() {
  const el = $('#dateStrip');
  const base = new Date();
  const cells = [];
  for (let i = 0; i < 10; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const ds = ymd(d);
    const has = showsOn(ds).length > 0;
    cells.push(`<button type="button" data-date="${ds}" class="${ds === state.date ? 'is-on' : ''}">
      <span class="dw">${i === 0 ? '오늘' : DOW[d.getDay()]}</span>
      <span class="dd">${d.getDate()}</span>
      ${has ? '<span class="has-show"></span>' : '<span style="display:block;height:8px"></span>'}
    </button>`);
  }
  el.innerHTML = cells.join('');
  $$('button', el).forEach(b => b.addEventListener('click', () => {
    state.date = b.dataset.date;
    renderDateStrip();
    renderGolden();
  }));
}

function renderGolden() {
  const ds = state.date;
  const d = dateOf(ds);
  const prof = purposeAudience(ds, state.purpose);
  const series = buildSeries(d, { events: prof.events, carShare: 30 });
  const isToday = ds === todayStr();
  const cal = isToday && live.ok ? liveCalibration().offset : 0;
  const series2 = cal ? buildSeries(d, { events: prof.events, carShare: 30, nowMin: new Date().getHours() * 60 + new Date().getMinutes(), calibration: cal }) : series;

  $('#goldenDateChip').textContent = `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;

  // 후보 슬롯: 희망 도착 시각 ±3시간
  const lo = Math.max(HOUR_START * 60, state.arrive - 180);
  const hi = Math.min(HOUR_END * 60, state.arrive + 150);
  const cands = [];
  for (let t = lo; t <= hi; t += 30) {
    const v = valueAt(series2, t);
    cands.push({ t, v, p: successProb(v), dist: Math.abs(t - state.arrive) });
  }
  const good = cands.filter(c => c.p >= 0.8);
  const safeAll = cands.filter(c => c.p >= 0.75);
  const picks = [];
  const push = (c, tag) => { if (c && !picks.some(x => Math.abs(x.t - c.t) < 60)) picks.push({ ...c, tag }); };

  // 1) 가장 여유로운 시각
  push(cands.slice().sort((a, b) => a.v - b.v || a.dist - b.dist)[0], '가장 여유');
  // 2) 희망 시각에 가장 가까운 안전 도착
  if (safeAll.length) push(safeAll.slice().sort((a, b) => a.dist - b.dist)[0], '희망 시각 근처');
  // 3) 마지막으로 안전한 도착 (만차 직전)
  if (safeAll.length) push(safeAll.slice().sort((a, b) => b.t - a.t)[0], '마지막 안전');
  // 4) 그래도 부족하면 확률 순
  cands.slice().sort((a, b) => b.p - a.p).forEach(c => { if (picks.length < 3) push(c, '대안'); });

  const list = picks.slice(0, 3).sort((a, b) => a.t - b.t);

  $('#goldenSlots').innerHTML = list.map((c, i) => {
    const st = stateOf(c.v);
    const pc = Math.round(c.p * 100);
    const cls = pc >= 80 ? 'good' : pc >= 50 ? 'warn' : 'bad';
    const gateBest = bestGate(d, c.t, prof, state.purpose);
    return `<div class="slot ${i === 0 && pc >= 70 ? 'top' : ''}">
      <div class="rank">${i + 1}</div>
      <div>
        <div class="when">${hhmm(c.t)} 도착 <span class="slot-tag">${c.tag}</span></div>
        <div class="meta">예상 점유율 ${Math.round(c.v)}% (${st.label})${gateBest ? ` · ${gateBest}문 추천` : ''}</div>
      </div>
      <div class="prob">주차 성공<strong class="${cls}">${pc}%</strong></div>
    </div>`;
  }).join('');

  renderChart($('#goldenChartWrap'), series2, { height: 170, pickMin: state.arrive, bands: safeAll.length ? [{ from: safeAll[0].t, to: safeAll[safeAll.length - 1].t + 30 }] : [] });

  // 판정
  const target = nearestPoint(series2, state.arrive);
  const tp = Math.round(successProb(target.v) * 100);
  const st = stateOf(target.v);
  const gateBest = bestGate(d, state.arrive, prof, state.purpose);
  const bestSlot = list.slice().sort((a,b)=>a.t-b.t)[0];
  let verdict;
  if (state.mode === 'transit') {
    verdict = `<div class="v-row"><span class="v-k">추천</span><span>차 없이 가시는군요. <b>${transitFor(state.arrive, prof)}</b> 이 시간대에는 지하철이 확실히 빨라요. 주차 걱정이 없으니 도착 시각을 그대로 지키세요.</span></div>`;
  } else if (tp >= 80) {
    verdict = `<div class="v-row"><span class="v-k">판정</span><span><b>좋은 선택이에요.</b> ${hhmm(state.arrive)} 도착이면 주차 성공 확률 ${tp}%예요.</span></div>
      ${gateBest ? `<div class="v-row"><span class="v-k">어느 문</span><span><b>${gateBest}문</b>으로 들어가면 이 시각 가장 수월해요.</span></div>` : ''}`;
  } else if (tp >= 50) {
    verdict = `<div class="v-row"><span class="v-k">판정</span><span><b>애매해요.</b> ${hhmm(state.arrive)} 도착 예상 점유율 ${Math.round(target.v)}%(${st.label}). ${bestSlot ? `${hhmm(bestSlot.t)}로 30~60분만 앞당기면 성공 확률이 ${Math.round(bestSlot.p * 100)}%로 올라가요.` : '가까운 대안 시간이 없어요.'}</span></div>`;
  } else {
    verdict = `<div class="v-row"><span class="v-k">판정</span><span><b>이 시각은 피하세요.</b> ${hhmm(state.arrive)} 예상 점유율 ${Math.round(target.v)}%로 사실상 만차예요. ${bestSlot ? `${hhmm(bestSlot.t)} 이전에 도착하거나,` : ''} 대중교통을 권해요.</span></div>`;
  }
  if (prof.shows.length) {
    const s = prof.shows.map(x => x.show).sort((a, b) => (a.tm || '').localeCompare(b.tm || ''))[0];
    verdict += `<div class="v-row"><span class="v-k">이날 공연</span><span>${escapeHtml(s.t)} <span class="muted">(${escapeHtml((s.p || '').trim())})</span></span></div>`;
  }
  if (state.arrive > 22 * 60) {
    verdict += `<div class="v-row"><span class="v-k">주의</span><span>기관 안내 기준 주차장 <b>입차시간은 06:00~22:00</b>입니다. 22시 이후 도착은 입차가 어려울 수 있어요.</span></div>`;
  }
  $('#goldenVerdict').innerHTML = verdict;

  // 피해야 할 시간
  const bad = cands.filter(c => c.p < 0.45);
  const groups = groupRuns(bad);
  $('#avoidList').innerHTML = groups.length
    ? groups.slice(0, 3).map(g => `<div class="avoid"><span class="t">${hhmm(g.from)}~${hhmm(g.to)}</span><span>예상 점유율 ${Math.round(g.peak)}% · 주차 성공 ${Math.round(g.minP * 100)}% 이하</span></div>`).join('')
    : `<div class="avoid ok"><span class="t">전 구간</span><span>희망하신 시간대에 만차 구간이 없어요. 편한 시간에 출발하세요.</span></div>`;

  renderTransit();
}

function groupRuns(list) {
  const out = [];
  let cur = null;
  list.sort((a, b) => a.t - b.t).forEach(c => {
    if (cur && c.t - cur.to <= 30) {
      cur.to = c.t; cur.peak = Math.max(cur.peak, c.v); cur.minP = Math.min(cur.minP, c.p);
    } else {
      if (cur) out.push(cur);
      cur = { from: c.t, to: c.t, peak: c.v, minP: c.p };
    }
  });
  if (cur) out.push(cur);
  return out.sort((a, b) => b.peak - a.peak);
}

function transitFor(min, prof) {
  const h = Math.floor(min / 60);
  const big = prof.audience >= 10000;
  if (big && h >= 17) return '올림픽공원역 하차 후 동2문 방향 도보 7분';
  return '5·9호선 올림픽공원역 하차';
}

function bestGate(d, t, prof, purpose) {
  const g = gateBreakdown(d, t, {
    events: prof.events, carShare: 30
  });
  let best = null;
  ['동2', '남2', '북2'].forEach(k => { if (!best || g[k].pct < g[best].pct) best = k; });
  return best;
}

function renderTransit() {
  $('#transitList').innerHTML = TRANSIT.map(t => `
    <div class="tr">
      <span class="badge ${t.cls}">${t.line}</span>
      <div><b>${t.station}</b> <span class="muted">· ${t.walk}</span><p>${t.desc}</p></div>
    </div>`).join('');
}

/* ------------------------------------------------------------------ *
 * 9. 탭 3 : 게이트
 * ------------------------------------------------------------------ */
function renderGates() {
  const ds = state.date === ymd(new Date()) ? ymd(new Date()) : ymd(new Date());
  const d = new Date();
  const prof = purposeAudience(ymd(d), 'show');
  const g = gateBreakdown(d, state.gateTime, {
    events: prof.events, carShare: 30
  });
  const fac = FACILITIES.find(f => f.key === state.facility) || FACILITIES[0];
  const order = fac.gates;
  let best = order[0];
  order.forEach(k => { if (g[k].pct < g[best].pct) best = k; });

  $('#gateCards').innerHTML = order.map(k => {
    const x = g[k], st = stateOf(x.pct);
    const zones = GATE_ZONES.find(z => z.gate === k + '문');
    const nearFac = FACILITIES.filter(f => f.gates[0] === k).map(f => f.name.replace(/\s*\(.*?\)\s*/g, ' ').trim()).slice(0, 4);
    return `<article class="gate ${k === best ? 'is-best' : ''}">
      <div class="g-top">
        <div><h3>${k}문</h3><div class="g-sub">${zones ? zones.lots : ''}</div></div>
        ${k === best ? '<span class="best-tag">지금은 여기</span>' : ''}
      </div>
      <div class="g-pct"><strong style="color:${st.color}">${Math.round(x.pct)}</strong><span>% · ${st.label}</span></div>
      <div class="g-bar"><i style="width:${x.pct}%;background:${st.color}"></i></div>
      <p class="g-near">${nearFac.length ? '가까운 곳: ' + nearFac.join(' · ') : ''}</p>
      <p class="g-lots">예상 ${x.cars.toLocaleString('ko-KR')}대 / 약 ${x.cap.toLocaleString('ko-KR')}대 (추정)</p>
    </article>`;
  }).join('');

  $('#gateTimeChip').textContent = hhmm(state.gateTime) + ' 기준';

  $('#facilityTable').innerHTML = `<div class="ft-row head"><span>시설</span><span>가까운 주차장</span><span>주차대수</span></div>` +
    FACILITIES.map(f => `<div class="ft-row"><b>${f.name.replace(/\s*\(.*?\)\s*/g, ' ').trim()}</b><span>${f.lot}<br><span class="muted">${f.gates.join('·')}문</span></span><span>${f.cap ? f.cap + '대' : '—'}</span></div>`).join('');

  $('#gateZoneTable').innerHTML = GATE_ZONES.map(z => `<div class="z-row"><b>${z.gate}</b><span>${z.facilities}</span></div>`).join('');
}

/* ------------------------------------------------------------------ *
 * 10. 탭 4 : 시뮬레이터
 * ------------------------------------------------------------------ */
function simSeries() {
  const s = state.sim;
  const w = WEATHER[s.weather];
  const audit = s.scale;
  const dayDate = s.day === 'weekday' ? new Date(2026, 11, 1) : s.day === 'sat' ? new Date(2026, 11, 5) : new Date(2026, 11, 6);
  const series = buildSeries(dayDate, {
    events: s.scale > 0 ? [{ seats: s.scale, start: s.showTime, duration: 120 }] : [],
    carShare: s.carShare, weather: s.weather
  });
  return { series, w };
}

function renderSim() {
  const { series, w } = simSeries();
  const peak = series.reduce((a, b) => b.v > a.v ? b : a, series[0]);
  const st = stateOf(peak.v);
  $('#simPeakChip').textContent = `피크 ${Math.round(peak.v)}%`;
  $('#simPeakChip').style.color = st.color;

  // 공연 시작 전, 마지막으로 여유 있게 들어갈 수 있는 도착 시각
  let golden = null;
  const showT = state.sim.scale > 0 ? state.sim.showTime : 19 * 60;
  for (let t = showT - 240; t <= showT; t += 30) {
    if (t < HOUR_START * 60) continue;
    if (valueAt(series, t) <= 70 && successProb(valueAt(series, t)) >= 0.8) golden = t;
  }
  $('#simSummary').innerHTML = `
    <div class="s"><p>최대 점유율</p><strong style="color:${st.color}">${Math.round(peak.v)}%</strong></div>
    <div class="s"><p>가장 막히는 때</p><strong>${hhmm(peak.t)}</strong></div>
    <div class="s"><p>공연 전 마지막 여유</p><strong>${golden ? hhmm(golden) : '—'}</strong></div>`;

  renderChart($('#simChartWrap'), series, { bands: golden ? [{ from: golden, to: golden + 60 }] : [] });
  $('#simNote').textContent = `${w.icon} ${w.label} · 공연 ${state.sim.scale.toLocaleString('ko-KR')}명 · 자가용 ${state.sim.carShare}% 가정. 맑은 날 기준 대비 공원 수요 ×${w.park.toFixed(2)}, 자가용 분담 ×${w.car.toFixed(2)}를 적용했어요.`;

  // 조건 비교
  const combos = [
    { k: '맑음 · 공연 없음', o: { weather: 'clear', events: [] } },
    { k: '맑음 · 기본 공연', o: { weather: 'clear', events: [{ seats: 8000, start: 19 * 60, duration: 120 }] } },
    { k: '비 · 기본 공연', o: { weather: 'rain', events: [{ seats: 8000, start: 19 * 60, duration: 120 }] } },
    { k: '눈 · 기본 공연', o: { weather: 'snow', events: [{ seats: 8000, start: 19 * 60, duration: 120 }] } },
    { k: '맑음 · 대형 공연', o: { weather: 'clear', events: [{ seats: 14000, start: 19 * 60, duration: 120 }] } }
  ];
  const dayDate = state.sim.day === 'weekday' ? new Date(2026, 11, 1) : state.sim.day === 'sat' ? new Date(2026, 11, 5) : new Date(2026, 11, 6);
  $('#simCompare').innerHTML = combos.map(c => {
    const s = buildSeries(dayDate, { events: c.o.events, carShare: state.sim.carShare, weather: c.o.weather });
    const pk = s.reduce((a, b) => b.v > a.v ? b : a, s[0]);
    const active = Math.abs(pk.v - peak.v) < 0.6;
    return `<div class="cmp"><span${active ? ' style="font-weight:800;color:var(--ink)"' : ''}>${c.k}</span>
      <div class="cb"><i style="width:${pk.v}%;background:${colorOf(pk.v)}"></i></div>
      <span class="cv">${Math.round(pk.v)}%</span></div>`;
  }).join('');
}

/* ------------------------------------------------------------------ *
 * 11. 유틸 · 초기화
 * ------------------------------------------------------------------ */
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function initTabs() {
  $$('#tabbar button').forEach(b => b.addEventListener('click', () => {
    state.tab = b.dataset.tab;
    $$('#tabbar button').forEach(x => x.classList.toggle('is-on', x === b));
    $$('.tab-panel').forEach(p => p.classList.toggle('is-active', p.id === `tab-${state.tab}`));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (state.tab === 'golden') { renderDateStrip(); renderGolden(); }
    if (state.tab === 'gate') renderGates();
    if (state.tab === 'sim') renderSim();
  }));
}

function initControls() {
  // 골든타임
  const at = $('#arriveTime');
  at.addEventListener('input', () => {
    state.arrive = Number(at.value);
    $('#arriveTimeOut').textContent = hhmm(state.arrive);
    renderGolden();
  });
  $('#arriveTimeOut').textContent = hhmm(state.arrive);

  $$('#purposeSeg button').forEach(b => b.addEventListener('click', () => {
    $$('#purposeSeg button').forEach(x => x.classList.toggle('is-on', x === b));
    state.purpose = b.dataset.purpose;
    renderGolden();
  }));
  $$('#modeSeg button').forEach(b => b.addEventListener('click', () => {
    $$('#modeSeg button').forEach(x => x.classList.toggle('is-on', x === b));
    state.mode = b.dataset.mode;
    renderGolden();
  }));

  // 게이트
  const gt = $('#gateTime');
  gt.addEventListener('input', () => {
    state.gateTime = Number(gt.value);
    $('#gateTimeOut').textContent = hhmm(state.gateTime);
    renderGates();
  });
  $('#gateTimeOut').textContent = hhmm(state.gateTime);
  const fs = $('#facilitySelect');
  fs.innerHTML = FACILITIES.map(f => `<option value="${f.key}">${f.name}</option>`).join('');
  fs.value = state.facility;
  fs.addEventListener('change', () => { state.facility = fs.value; renderGates(); });

  // 시뮬레이터
  $$('#weatherSeg button').forEach(b => b.addEventListener('click', () => {
    $$('#weatherSeg button').forEach(x => x.classList.toggle('is-on', x === b));
    state.sim.weather = b.dataset.w;
    renderSim();
  }));
  $$('#daySeg button').forEach(b => b.addEventListener('click', () => {
    $$('#daySeg button').forEach(x => x.classList.toggle('is-on', x === b));
    state.sim.day = b.dataset.day;
    renderSim();
  }));
  const sc = $('#scale');
  sc.addEventListener('input', () => {
    state.sim.scale = Number(sc.value);
    $('#scaleOut').textContent = Number(sc.value).toLocaleString('ko-KR') + '명';
    renderSim();
  });
  const sti = $('#showTime');
  sti.addEventListener('input', () => {
    state.sim.showTime = Number(sti.value);
    $('#showTimeOut').textContent = hhmm(state.sim.showTime);
    renderSim();
  });
  const cs = $('#carShare');
  cs.addEventListener('input', () => {
    state.sim.carShare = Number(cs.value);
    $('#carShareOut').textContent = cs.value + '%';
    renderSim();
  });

  $('#refreshBtn').addEventListener('click', async (e) => {
    e.target.disabled = true;
    e.target.textContent = '확인 중…';
    await fetchLive();
    renderLive(); renderAdvice(); renderTodayShows();
    e.target.disabled = false;
    e.target.textContent = '↻ 새로고침';
  });
}

async function boot() {
  initTabs();
  initControls();
  renderTodayShows();
  renderWeek();
  await fetchLive();
  renderLive();
  renderAdvice();

  // 30초마다 실시간 갱신
  setInterval(async () => {
    await fetchLive();
    renderLive();
    if (state.tab === 'now') renderAdvice();
  }, 30000);
}

boot();
