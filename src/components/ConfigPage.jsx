import { useState } from 'react';
import { saveConfig, INTENSITY_CHOICES, WIND_CHOICES } from '../utils/config';
import { BACKGROUND_CHOICES } from '../utils/weatherCodes';
import styles from './ConfigPage.module.css';

// "HH:MM" options in 15-min steps, 6am–10pm
const TIME_OPTIONS = Array.from({ length: 65 }, (_, i) => {
  const m = 6 * 60 + i * 15;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
});

function formatTime12(t) {
  const [h, m] = t.split(':').map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const suffix = h < 12 ? 'am' : 'pm';
  return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

export default function ConfigPage({ config, onConfigChange, onClose }) {
  const [walks, setWalks] = useState(config.walks);
  const [backgroundOverride, setBackgroundOverride] = useState(config.backgroundOverride);
  const [animationIntensity, setAnimationIntensity] = useState(config.animationIntensity);
  const [windStrength, setWindStrength] = useState(config.windStrength);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleWalkChange = (walkIdx, field, value) => {
    const next = walks.map((w, i) => (i === walkIdx ? { ...w, [field]: value } : w));
    // Keep end after start: bump end to start + 30 min when start catches up
    if (field === 'start' && next[walkIdx].end <= value) {
      const optIdx = TIME_OPTIONS.indexOf(value);
      next[walkIdx].end = TIME_OPTIONS[Math.min(optIdx + 2, TIME_OPTIONS.length - 1)];
    }
    setWalks(next);
    const nextConfig = { ...config, walks: next };
    saveConfig(nextConfig);
    onConfigChange(nextConfig);
  };

  const handleBackgroundChange = (e) => {
    const value = e.target.value;
    setBackgroundOverride(value);
    const nextConfig = { ...config, backgroundOverride: value };
    saveConfig(nextConfig);
    onConfigChange(nextConfig);
  };

  const handleIntensityChange = (e) => {
    const value = e.target.value;
    setAnimationIntensity(value);
    const nextConfig = { ...config, animationIntensity: value };
    saveConfig(nextConfig);
    onConfigChange(nextConfig);
  };

  const handleWindChange = (e) => {
    const value = e.target.value;
    setWindStrength(value);
    const nextConfig = { ...config, windStrength: value };
    saveConfig(nextConfig);
    onConfigChange(nextConfig);
  };

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <span className={styles.headerTitle}>Settings</span>
        <button className={styles.doneBtn} onClick={onClose}>Done</button>
      </div>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>Walk Forecast</p>
        {walks.map((walk, i) => (
          <div key={i}>
            <p className={styles.walkGroup}>Walk {i + 1}</p>
            <div className={styles.row}>
              <span className={styles.rowLabel}>Start time</span>
              <select
                className={styles.select}
                value={walk.start}
                onChange={(e) => handleWalkChange(i, 'start', e.target.value)}
              >
                {TIME_OPTIONS.slice(0, -1).map((t) => (
                  <option key={t} value={t}>{formatTime12(t)}</option>
                ))}
              </select>
            </div>
            <div className={styles.row}>
              <span className={styles.rowLabel}>End time</span>
              <select
                className={styles.select}
                value={walk.end}
                onChange={(e) => handleWalkChange(i, 'end', e.target.value)}
              >
                {TIME_OPTIONS.filter((t) => t > walk.start).map((t) => (
                  <option key={t} value={t}>{formatTime12(t)}</option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>Appearance</p>
        <div className={styles.row}>
          <span className={styles.rowLabel}>Background</span>
          <select
            className={styles.select}
            value={backgroundOverride}
            onChange={handleBackgroundChange}
          >
            <option value="default">Default</option>
            {BACKGROUND_CHOICES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>

        <button
          className={styles.advancedToggle}
          onClick={() => setShowAdvanced((s) => !s)}
        >
          <span className={styles.rowLabel}>Advanced animations</span>
          <span className={styles.chevron}>{showAdvanced ? '▾' : '▸'}</span>
        </button>

        {showAdvanced && (
          <>
            <div className={styles.row}>
              <span className={styles.rowLabel}>Animation intensity</span>
              <select
                className={styles.select}
                value={animationIntensity}
                onChange={handleIntensityChange}
              >
                {INTENSITY_CHOICES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className={styles.row}>
              <span className={styles.rowLabel}>Wind</span>
              <select
                className={styles.select}
                value={windStrength}
                onChange={handleWindChange}
              >
                {WIND_CHOICES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
