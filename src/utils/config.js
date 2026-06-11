const CONFIG_KEY = 'myweather-config';

const DEFAULTS = {
  walks: [
    { start: '08:00', end: '08:30' },
    { start: '12:00', end: '13:00' },
  ],
  backgroundOverride: 'default',
  animationIntensity: 'normal',
  windStrength: 'normal',
};

export const INTENSITY_CHOICES = [
  { value: 'off', label: 'Off' },
  { value: 'light', label: 'Light' },
  { value: 'normal', label: 'Normal' },
  { value: 'heavy', label: 'Heavy' },
];

export const WIND_CHOICES = [
  { value: 'off', label: 'Off' },
  { value: 'gentle', label: 'Gentle' },
  { value: 'normal', label: 'Normal' },
  { value: 'blustery', label: 'Blustery' },
];

const TIME_RE = /^\d{2}:\d{2}$/;

function isValidWalks(walks) {
  return (
    Array.isArray(walks) &&
    walks.length === DEFAULTS.walks.length &&
    walks.every((w) => w && TIME_RE.test(w.start) && TIME_RE.test(w.end))
  );
}

export function loadConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Migrate legacy single-walk config: old walkStartHour becomes walk 2
      if (parsed.walkStartHour != null && !parsed.walks) {
        const pad2 = (n) => String(n).padStart(2, '0');
        const h = parsed.walkStartHour;
        parsed.walks = [
          { ...DEFAULTS.walks[0] },
          { start: `${pad2(h)}:00`, end: `${pad2(h + 1)}:00` },
        ];
        delete parsed.walkStartHour;
      }
      if (!isValidWalks(parsed.walks)) delete parsed.walks;
      if (!INTENSITY_CHOICES.some((c) => c.value === parsed.animationIntensity)) delete parsed.animationIntensity;
      if (!WIND_CHOICES.some((c) => c.value === parsed.windStrength)) delete parsed.windStrength;
      return { ...DEFAULTS, ...parsed };
    }
  } catch { /* ignore */ }
  return { ...DEFAULTS };
}

export function saveConfig(config) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}
