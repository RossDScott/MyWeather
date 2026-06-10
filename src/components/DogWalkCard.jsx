import { useState } from 'react';
import { WIND_THRESHOLD } from '../utils/constants';
import ForecastColumn from './ForecastColumn';
import styles from './DogWalkCard.module.css';

export default function DogWalkCard({ walkData }) {
  const [expanded, setExpanded] = useState(null);

  if (!walkData || walkData.walks.length === 0) return null;

  return (
    <div className={styles.section}>
      <h2 className={styles.title}>🐕 Dog Walks · {walkData.label}</h2>
      <div className={styles.card}>
        {walkData.walks.map((walk, i) => (
          <div key={i}>
            {i > 0 && <hr className={styles.divider} />}
            <div
              className={styles.row}
              style={{ background: expanded === i ? 'rgba(255,255,255,0.06)' : 'transparent' }}
              onClick={() => setExpanded(expanded === i ? null : i)}
            >
              <div className={styles.left}>
                <span className={styles.icon}>{walk.weather.icon}</span>
                <div>
                  <div className={styles.timeRange}>{walk.timeLabel}</div>
                  <div className={styles.tempRow}>
                    <span className={styles.temp}>{walk.temp}°C</span>
                    <span className={styles.condition}>{walk.weather.label}</span>
                  </div>
                </div>
              </div>
              <div className={styles.stats}>
                <div className={styles.stat}>
                  <div className={styles.statLabel}>Rain</div>
                  <div
                    className={styles.statValue}
                    style={{ color: walk.rainChance > 50 ? '#5b9cf5' : 'rgba(255,255,255,0.9)' }}
                  >
                    {walk.rainChance}%
                  </div>
                </div>
                <div className={styles.stat}>
                  <div className={styles.statLabel}>Wind</div>
                  <div
                    className={styles.statValue}
                    style={{ color: walk.wind >= WIND_THRESHOLD ? '#f55b5b' : 'rgba(255,255,255,0.9)' }}
                  >
                    {walk.wind}<span className={styles.unit}> km/h</span>
                  </div>
                </div>
              </div>
            </div>
            {expanded === i && walk.minutely.length > 0 && (
              <>
                <hr className={styles.divider} />
                <div className={`todayScroll ${styles.scroll} hideScrollbar`}>
                  {walk.minutely.map((s, j) => (
                    <ForecastColumn key={j} slot={s} />
                  ))}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
