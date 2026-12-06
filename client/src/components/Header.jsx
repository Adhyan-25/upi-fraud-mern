/**
 * Header.jsx - title bar with live service-health indicators.
 *
 * Polls GET /api/health every 15 s and shows whether MongoDB and the Python detection
 * service are reachable. This is the first place to look when "nothing works".
 */
import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export default function Header({ analysis }) {
  const [health, setHealth] = useState(null); // { mongo, detection } | 'unreachable' | null (unknown yet)

  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        // /api/health answers 503 (an Error in our api helper) when degraded, so read it via fetch directly
        const data = await api.health();
        if (alive) setHealth(data);
      } catch {
        if (alive) setHealth('unreachable');
      }
    };
    check();
    const id = setInterval(check, 15000);
    return () => { alive = false; clearInterval(id); }; // cleanup when the component unmounts
  }, []);

  const dot = (up) => <span className={`dot ${up === null ? 'unknown' : up ? 'up' : 'down'}`} aria-hidden="true" />;
  const demoMode = health?.status === 'demo';
  const apiUp = health && health !== 'unreachable' && !demoMode;

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="UPI Watch home">
          <span className="brand__pixel" aria-hidden="true"><i /><i /><i /><i /></span>
          <span>UPI<span className="brand__accent">WATCH</span></span>
        </a>
        <nav className="topnav" aria-label="Main navigation">
          <a href="#workspace">Workspace</a>
          <a href="#signals">Signals</a>
          <a href="#cases">Cases</a>
          <a href="https://github.com/Adhyan-25/upi-fraud-mern" target="_blank" rel="noreferrer">Source ↗</a>
        </nav>
        <div className="site-header__status" title="Health of the backing services">
          <span>{dot(apiUp === null ? null : apiUp)} {demoMode ? 'DEMO' : 'API'}</span>
          <span>{dot(apiUp === null ? null : apiUp && health.mongo === 'connected')} DB</span>
          <span>{dot(apiUp === null ? null : apiUp && health.detection === 'up')} ENGINE</span>
        </div>
      </header>
      <section id="top" className="hero-panel" aria-labelledby="hero-title">
        <div className="hero-panel__copy">
          <p className="hero-panel__eyebrow"><span className="hero-panel__pulse" /> Pattern intelligence / 01</p>
          <h1 id="hero-title">Follow the <span>money.</span></h1>
          <p className="hero-panel__lede">A synthetic transaction lab for spotting unusual flows, tracing risk signals and reviewing cases.</p>
          <div className="hero-panel__meta">
            <span className="hero-panel__badge">{demoMode ? 'Seeded demo · synthetic data only' : 'Prototype · synthetic data only'}</span>
            {analysis && <span>{analysis.meta.days} days · {Number(analysis.meta.accountsTotal).toLocaleString('en-IN')} accounts</span>}
          </div>
        </div>
        <div className="hero-panel__art" aria-hidden="true">
          <span className="hero-panel__pixel hero-panel__pixel--one" />
          <span className="hero-panel__pixel hero-panel__pixel--two" />
          <span className="hero-panel__pixel hero-panel__pixel--three" />
          <span className="hero-panel__pixel hero-panel__pixel--four" />
          <span className="hero-panel__pixel hero-panel__pixel--five" />
          <span className="hero-panel__art-label">TRACE / REVIEW / LEARN</span>
        </div>
      </section>
    </>
  );
}
