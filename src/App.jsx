import React, { useState, useEffect } from 'react';
import RPGStats from './components/RPGStats';
import InteractiveAvatar from './components/InteractiveAvatar';
import Sprite from './components/Sprite';
import BootScreen from './components/BootScreen';
import Joystick from './components/Joystick';
import RotateGate, { useWrongWayUp } from './components/RotateGate';
import { useContent } from './content';
import { GameStateProvider, useGameState } from './components/GameStateContext';

// ── Developer character file (the fun "inspect developer" screen) ──────────
const DEV_COLORS = { hat: '#e53935', skin: '#ffb6c1', shirt: '#111111', pants: '#1e88e5', shoes: '#ffffff' };
const DEV_STATUSES = [
  '🎮 looking for Player 2',
  '🌽 looking for the nearest bhutta stall',
  '☕ caffeine buff active (stack ×3)',
  '📈 watching cursed stock indices',
  '⚽ replaying Messi highlights — for research',
  '📚 re-reading Hunter×Hunter, again',
  '⌨️ refactoring something that already worked',
  '🗺️ planning a trek he will absolutely overpack for',
];

function StatBar({ label, val, max = 100, color, delay = 0 }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW((val / max) * 100), 120 + delay);
    return () => clearTimeout(t);
  }, [val, max, delay]);
  return (
    <div style={{ marginBottom: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
        <span className="pixel-text" style={{ fontSize: '1.15rem', color: '#ddd' }}>{label}</span>
        <span className="pixel-text" style={{ fontSize: '1.15rem', color }}>{val}/{max}</span>
      </div>
      <div style={{ width: '100%', height: '12px', background: '#000', border: '2px solid #333', borderRadius: '999px', overflow: 'hidden' }}>
        <div style={{ width: `${w}%`, height: '100%', background: `linear-gradient(90deg, ${color}88, ${color})`, borderRadius: '999px', transition: 'width 0.9s cubic-bezier(0.22, 1, 0.36, 1)', boxShadow: `0 0 8px ${color}66` }} />
      </div>
    </div>
  );
}

function DevCharacterCard() {
  const [frame, setFrame] = useState(0);
  const [statusIdx, setStatusIdx] = useState(0);
  const { wins } = useContent();
  useEffect(() => {
    const walk = setInterval(() => setFrame(f => (f + 1) % 4), 240);
    const status = setInterval(() => setStatusIdx(i => (i + 1) % DEV_STATUSES.length), 7000);
    return () => { clearInterval(walk); clearInterval(status); };
  }, []);

  return (
    <div style={{ display: 'flex', gap: '22px', flexWrap: 'wrap', marginTop: '10px' }}>
      {/* Left: animated sprite on a pedestal + identity + live status ticker */}
      <div style={{ width: '230px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
        <div className="rpg-box sprite-stage" style={{ width: '170px', height: '170px', border: '3px solid var(--rpg-highlight)', boxShadow: '0 0 18px rgba(0,255,255,0.35)' }}>
          <div style={{ width: '104px', height: '104px' }}>
            <Sprite direction="down" frame={frame} customColors={DEV_COLORS} />
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <h3 className="pixel-header" style={{ fontSize: '1.05rem', color: '#fff', margin: '0 0 4px 0' }}>RAGHAV</h3>
          <span className="pixel-header" style={{ fontSize: '0.6rem', color: 'var(--rpg-text)' }}>CLASS: CHAOTIC CO-PILOT · LV 20+</span>
        </div>
        {/* Live status ticker */}
        <div className="rpg-box" style={{ width: '100%', background: '#0a0a12', borderColor: '#ffd166', padding: '8px 10px' }}>
          <div className="pixel-header" style={{ fontSize: '0.5rem', color: '#ffd166', marginBottom: '4px' }}>◉ CURRENT STATUS:</div>
          <div className="pixel-text" style={{ fontSize: '1.1rem', color: '#fff', minHeight: '34px' }}>{DEV_STATUSES[statusIdx]}</div>
        </div>
      </div>

      {/* Right: vitals, buffs & debuffs */}
      <div style={{ flex: 1, minWidth: '280px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ border: '2px dashed var(--rpg-text)', padding: '12px', background: '#09090f' }}>
          <h4 className="pixel-header" style={{ fontSize: '0.7rem', margin: '0 0 10px 0', color: 'var(--rpg-highlight)' }}>❤️ VITALS:</h4>
          <StatBar label="HP · Social Battery" val={75} color="#ef5350" />
          <StatBar label="MP · Caffeine Reserve" val={88} color="#4fc3f7" delay={120} />
          <StatBar label="XP · Level Progress" val={68} color="#66bb6a" delay={240} />
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '170px', border: '2px solid #2e7d32', padding: '10px', background: '#0a120a' }}>
            <h4 className="pixel-header" style={{ fontSize: '0.6rem', margin: '0 0 8px 0', color: '#66bb6a' }}>▲ ACTIVE BUFFS:</h4>
            {['☕ Caffeine Surge ×3', '🧗 Chalked Up (+grip)', '📺 Anime Arc Momentum'].map(b => (
              <div key={b} className="pixel-text" style={{ fontSize: '1.1rem', color: '#cde6cd', marginBottom: '4px' }}>{b}</div>
            ))}
          </div>
          <div style={{ flex: 1, minWidth: '170px', border: '2px solid #8a3a2a', padding: '10px', background: '#120a0a' }}>
            <h4 className="pixel-header" style={{ fontSize: '0.6rem', margin: '0 0 8px 0', color: '#ef9a8a' }}>▼ DEBUFFS:</h4>
            {['💤 Sleep Discipline -10', '🧲 Hyperfixation (random)', '🛒 Gear Acquisition Syndrome'].map(b => (
              <div key={b} className="pixel-text" style={{ fontSize: '1.1rem', color: '#e6cdcd', marginBottom: '4px' }}>{b}</div>
            ))}
          </div>
        </div>

        <div style={{ border: '2px solid var(--rpg-highlight)', padding: '10px', background: '#0a0a12' }}>
          <h4 className="pixel-header" style={{ fontSize: '0.6rem', margin: '0 0 8px 0', color: 'var(--rpg-highlight)' }}>🏆 NOTABLE ACHIEVEMENTS:</h4>
          <div className="pixel-text" style={{ fontSize: '1.1rem', color: '#ddd', lineHeight: 1.6 }}>
            {wins.map(w => <div key={w.id}>🏅 {w.title}{w.text && <span style={{ color: '#9a9aa8' }}> · {w.text}</span>}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

// Expanded portfolio database matching mapConfig IDs
const inventoryItems = [
  {
    id: 'profile',
    title: 'Character: Raghav',
    mainImg: '/profile.webp',
    desc: 'The developer candidate NPC. Class: Chaotic Co-Pilot. Stats: +15 Hyperfixation, +80 Corn Enthusiasm, -10 Sleep Discipline. A software engineer who loves converting normal web components into immersive retro games.',
    attributes: [
      { name: 'HP (Social Battery)', val: '75 / 100' },
      { name: 'EXP (Age Level)', val: 'Level 20+' },
      { name: 'Archetype', val: 'Highly Lonely Yearner' },
      { name: 'Active Buffs', val: 'Caffeine Surge, Code Flow' }
    ],
    gallery: ['/profile.webp']
  },
  {
    id: 'bouldering',
    title: 'Bouldering Shoes',
    mainImg: '/bouldering.webp',
    desc: 'Equippable Item. +10 Wall Grip, -5 Finger Skin. Restores passion when solving physical puzzles on walls. Grants a passive ability to point at random cliffs and say "I can climb that" (usually can\'t).',
    attributes: [
      { name: 'Item Rarity', val: 'Rare Artifact' },
      { name: 'Grip Power', val: '+10' },
      { name: 'Chalk Consumption', val: 'Extreme' }
    ],
    gallery: ['/bouldering.webp', '/bouldering_2.webp']
  },
  {
    id: 'anime',
    title: 'Ancient Tome of Lore',
    mainImg: '/anime.webp',
    desc: 'Quest Item. A deep, unyielding well of anime and manga knowledge. Grants +15 Charisma to fellow weebs. Prepare for an intense, highly energetic 40-minute analysis of a series you have never heard of.',
    attributes: [
      { name: 'Lore Depth', val: 'Infinite' },
      { name: 'Spoken Speed', val: '1.5x' },
      { name: 'Weeb Factor', val: '99%' }
    ],
    gallery: ['/anime.webp', '/anime_2.webp']
  },
  {
    id: 'trekking',
    title: 'Travel Diary & Scrapbook',
    mainImg: '/trekking.webp',
    desc: 'Raghav\'s trek log: forts, forests and fog in the Sahyadris, plus the time he got lost on Tandulwadi.',
    attributes: [
      { name: 'Hardest Trek', val: 'Harishchandragad' },
      { name: 'Countries Visited', val: '1 (broke)' },
      { name: 'Sense of Direction', val: '-10' }
    ],
    gallery: ['/trekking.webp', '/trekking_2.webp']
  },
  {
    id: 'football',
    title: 'The Orb of Chaos',
    mainImg: '/football.webp',
    desc: 'Artifact. The beautiful game. I spend 50% of my time playing it on the pitch and 50% providing completely unsolicited tactical analyses of Champions League matches as if I were a UEFA manager.',
    attributes: [
      { name: 'Agility Boost', val: '+8' },
      { name: 'Tactical Backseat Driver', val: '+99' },
      { name: 'Stamina battery', val: 'Low' }
    ],
    gallery: ['/football.webp']
  }
];

function GameConsole() {
  const {
    activeItemId,
    setActiveItemId,
    caffeineTimer,
    isPaused: showStartMenu,
    setIsPaused: setShowStartMenu
  } = useGameState();

  // Keyboard Event Dispatcher for Console D-Pad and Buttons (Mobile Touch Support!)
  const simulateKeyEvent = (key, type) => {
    const code = key === 'e' ? 'KeyE' : key === 'b' ? 'KeyB' : key === 'Escape' ? 'Escape' : key;
    const event = new KeyboardEvent(type, {
      key: key,
      code: code,
      bubbles: true,
      cancelable: true
    });
    window.dispatchEvent(event);
  };

  // Press-and-hold handlers for an on-screen button. Pointer events cover mouse,
  // touch and pen in one path (mouse+touch handlers double-fired on phones), and
  // pointer capture guarantees the keyup even if the finger slides off the button.
  const holdKey = (key) => {
    const release = () => simulateKeyEvent(key, 'keyup');
    return {
      onPointerDown: (e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        simulateKeyEvent(key, 'keydown');
      },
      onPointerUp: release,
      onPointerCancel: release,
      onContextMenu: (e) => e.preventDefault()
    };
  };

  const selectedItem = inventoryItems.find(item => item.id === activeItemId);

  const [startTab, setStartTab] = useState('stats'); // 'stats' | 'guide'
  const [touchScreen] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const [booting, setBooting] = useState(true); // handheld power-on screen
  const wrongWayUp = useWrongWayUp(); // the boot waits until the phone is turned

  useEffect(() => {
    const handleGlobalKey = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'p' || e.key === 'P') {
        setShowStartMenu(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [setShowStartMenu]);

  // While paused, the menu owns the keyboard: B / Esc / P resume, and every other
  // key is swallowed (capture phase) so the room behind can't react to it.
  useEffect(() => {
    if (!showStartMenu) return;
    const swallow = (e) => {
      const k = (e.key || '').toLowerCase();
      e.stopImmediatePropagation();
      if (k === 'b' || k === 'p' || e.key === 'Escape') {
        e.preventDefault();
        setShowStartMenu(false);
      }
    };
    window.addEventListener('keydown', swallow, true);
    return () => window.removeEventListener('keydown', swallow, true);
  }, [showStartMenu, setShowStartMenu]);

  return (
    <div className="console-layout">
      <RotateGate />
      {/* Handheld Console Screen Chassis */}
      <div className="handheld-container">
        
        <header style={{ textAlign: 'center', marginBottom: '14px', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          {/* Reference-style status title bar */}
          <div className="title-bar pixel-header">
            <span className="title-bar-dot" />
            <span className="title-bar-text">
              RAGHAV'S DIGITAL WORLD <span className="title-bar-sep">//</span> <span className="title-bar-online">ONLINE</span><span className="title-bar-version"> <span className="title-bar-sep">//</span> V2.0</span>
            </span>
          </div>
          <p className="pixel-text" style={{ fontSize: 'clamp(0.95rem, 3.2vw, 1.2rem)', color: '#9aa0b0', margin: 0, lineHeight: 1.4 }}>
            Walk around my bedroom overworld! <br className="hide-desktop" />
            <span className="hint-keyboard">[WASD / Arrows to walk · E to inspect · Esc to close · P / START for menu]</span>
            <span className="hint-touch">[Joystick to walk · A to inspect · B to close · START for menu]</span>
          </p>
        </header>

        <div className="handheld-chassis">
          {/* Main Game Screen Viewport */}
          <div className="game-viewport">
            <div className="crt-scanline" />
            <InteractiveAvatar />
            {booting && !wrongWayUp && <BootScreen onDone={() => setBooting(false)} />}
          </div>

          {/* Handheld Physical Controls */}
          <div className="console-controls">
            {/* Touch screens get a thumb stick, everything else the D-pad */}
            {touchScreen ? (
              <Joystick onKey={simulateKeyEvent} />
            ) : (
              <div className="d-pad">
                <button {...holdKey('ArrowUp')} className="d-pad-btn d-pad-up" aria-label="Up">
                  ▲
                </button>
                <button {...holdKey('ArrowLeft')} className="d-pad-btn d-pad-left" aria-label="Left">
                  ◀
                </button>
                <div className="d-pad-center"></div>
                <button {...holdKey('ArrowRight')} className="d-pad-btn d-pad-right" aria-label="Right">
                  ▶
                </button>
                <button {...holdKey('ArrowDown')} className="d-pad-btn d-pad-down" aria-label="Down">
                  ▼
                </button>
              </div>
            )}

            {/* Center: SOUND + START pill buttons. The SOUND pill is portalled
                into #console-sound-slot by InteractiveAvatar (owns the audio) */}
            <div className="console-center-cluster">
              <div className="select-start-cluster">
                <div id="console-sound-slot" className="system-pill-btn-wrap" />
                <div className="system-pill-btn-wrap">
                  <button 
                    onClick={() => setShowStartMenu(prev => !prev)}
                    className="system-pill-btn"
                    title="START [Pause Menu / Stats]"
                    aria-label="Start: pause menu"
                  />
                  <span className="system-pill-label">START</span>
                </div>
              </div>
            </div>

            {/* Action Buttons A & B */}
            <div className="action-buttons-wrap">
              <div className="action-buttons">
                <button
                  {...holdKey('e')}
                  className="action-btn btn-a"
                  title="Action / Inspect [A]"
                  aria-label="A: action / inspect"
                >
                  A
                </button>
                <button
                  {...holdKey('b')}
                  className="action-btn btn-b"
                  title="Back / Cancel [B]"
                  aria-label="B: back / cancel"
                >
                  B
                </button>
              </div>
            </div>
          </div>

          {/* Aesthetic Speaker slots */}
          <div className="speaker-grille">
            <div className="speaker-line" />
            <div className="speaker-line" />
            <div className="speaker-line" />
            <div className="speaker-line" />
          </div>
        </div>
      </div>

      {/* START Button Pause Menu Overlay */}
      {/* Enter animations are CSS (.anim-fade / .anim-pop in index.css) */}
      {showStartMenu && (
          <div
            className="start-menu-backdrop anim-fade"
            onClick={() => setShowStartMenu(false)}
          >
            <div
              className="start-menu-modal rpg-box anim-pop"
              role="dialog"
              aria-modal="true"
              aria-label="Pause menu"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="start-menu-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.2rem' }}>🎮</span>
                  <h2 className="pixel-header" style={{ fontSize: '0.95rem', margin: 0, color: 'var(--rpg-highlight)' }}>
                    PAUSE MENU // START
                  </h2>
                </div>
                <button 
                  onClick={() => setShowStartMenu(false)}
                  className="pixel-header"
                  style={{
                    background: '#c53030',
                    color: '#fff',
                    border: '2px solid #000',
                    padding: '5px 12px',
                    fontSize: '0.72rem',
                    cursor: 'pointer'
                  }}
                >
                  ✕ RESUME [B]
                </button>
              </div>

              {/* Menu Tabs */}
              <div className="start-menu-nav">
                <button
                  onClick={() => setStartTab('stats')}
                  className={`pixel-header start-tab-btn ${startTab === 'stats' ? 'active' : ''}`}
                >
                  📊 EXPLORER VITALS & LOG
                </button>
                <button
                  onClick={() => setStartTab('guide')}
                  className={`pixel-header start-tab-btn ${startTab === 'guide' ? 'active' : ''}`}
                >
                  📜 GUIDE BOOK & CHEATS
                </button>
              </div>

              {/* Tab Contents */}
              <div className="start-menu-scrollable">
                {startTab === 'stats' ? (
                  <RPGStats />
                ) : (
                  <div className="rpg-box" style={{ background: '#0a0a14', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <h3 className="pixel-header" style={{ fontSize: '0.85rem', color: '#ffd166', margin: '0 0 8px 0', borderBottom: '2px dashed #4b415e', paddingBottom: '8px' }}>
                      📜 OVERWORLD EXPLORATION FIELD GUIDE
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <p className="pixel-text" style={{ fontSize: '1.25rem', margin: 0, lineHeight: 1.4, color: '#e0e0e8' }}>
                        ⚽ <strong>Football Pitch & Tactics:</strong> Head to the bottom-right chalkboard to inspect Raghav's tactical analysis or play a fast-paced 1v1 soccer duel.
                      </p>
                      <p className="pixel-text" style={{ fontSize: '1.25rem', margin: 0, lineHeight: 1.4, color: '#e0e0e8' }}>
                        🧗 <strong>Bouldering Wall:</strong> Head along the left climbing wall to test finger grip on the hangboard and log high-friction sends.
                      </p>
                      <p className="pixel-text" style={{ fontSize: '1.25rem', margin: 0, lineHeight: 1.4, color: '#e0e0e8' }}>
                        🍳 <strong>Cyber Bistro Cafe:</strong> Cook snacks (DBT popcorn, shawarma, coffee) at the stove to gain speed buffs and stamina recovery.
                      </p>
                      <p className="pixel-text" style={{ fontSize: '1.25rem', margin: 0, lineHeight: 1.4, color: '#e0e0e8' }}>
                        💻 <strong>Developer Terminal:</strong> Walk right to Raghav's desk to inspect live coding scrapers, portfolios, and blueprints.
                      </p>
                      <p className="pixel-text" style={{ fontSize: '1.25rem', margin: 0, lineHeight: 1.4, color: 'var(--rpg-highlight)' }}>
                        🎓 <strong>Lost?</strong> Open the 📜 quest list and ask Raghav to show you around. <span className="hint-keyboard">H turns his tour on and off, M does the same for the sound.</span>
                      </p>
                      <p className="pixel-text" style={{ fontSize: '1.25rem', margin: 0, lineHeight: 1.4, color: 'var(--rpg-highlight)' }}>
                        🎮 <strong>Secret Konami Code:</strong> Type <code style={{ color: '#ffd166', background: '#000', padding: '2px 6px', border: '1px solid #333' }}>wwssadadba</code> anywhere in the room!
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
      )}

      {/* Details Inspection Modal Overlay */}
      {activeItemId && selectedItem && (
          <div
            className="anim-fade"
            style={{
              position: 'fixed',
              top: 0, left: 0, right: 0, bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.92)',
              zIndex: 200,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px'
            }}
            onClick={() => setActiveItemId(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="rpg-box anim-pop anim-pop-big"
              role="dialog"
              aria-modal="true"
              aria-label={selectedItem.title}
              style={{
                width: '100%',
                maxWidth: '750px',
                maxHeight: '90vh',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
                borderColor: 'var(--rpg-highlight)',
                boxShadow: '0 0 30px rgba(0, 255, 255, 0.4)'
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '4px solid var(--rpg-highlight)', paddingBottom: '10px' }}>
                <h2 className="pixel-header" style={{ fontSize: '1.4rem', color: 'var(--rpg-highlight)', margin: 0 }}>
                  {selectedItem.id === 'profile' ? '⚔️ Character File' : '🔍 Item Inspected'}
                </h2>
                <button 
                  onClick={() => setActiveItemId(null)}
                  className="pixel-header"
                  style={{
                    background: 'var(--rpg-accent)',
                    color: '#fff',
                    border: '3px solid #000',
                    padding: '4px 10px',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    boxShadow: '2px 2px 0 #000'
                  }}
                >
                  CLOSE [B]
                </button>
              </div>

              {/* Main Content Info — the developer gets a full RPG character file */}
              {selectedItem.id === 'profile' ? (
                <DevCharacterCard />
              ) : (
              <div style={{ display: 'flex', gap: '25px', flexWrap: 'wrap', marginTop: '10px' }}>
                <img 
                  src={selectedItem.mainImg} 
                  alt={selectedItem.title} 
                  style={{ 
                    width: '240px', 
                    height: '240px', 
                    objectFit: 'cover', 
                    border: '4px solid var(--rpg-highlight)',
                    imageRendering: 'pixelated',
                    background: '#111'
                  }} 
                />
                
                <div style={{ flex: 1, minWidth: '260px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <h3 className="pixel-header" style={{ fontSize: '1.3rem', margin: 0, color: 'var(--rpg-text)' }}>
                    {selectedItem.title}
                  </h3>
                  
                  <p className="pixel-text" style={{ fontSize: '1.5rem', margin: 0, color: '#fff', lineHeight: '1.4' }}>
                    {selectedItem.desc}
                  </p>
                  
                  {/* Detailed Spec stats */}
                  <div style={{ border: '2px dashed var(--rpg-text)', padding: '10px', background: '#09090f' }}>
                    <h4 className="pixel-header" style={{ fontSize: '0.8rem', margin: '0 0 10px 0', color: 'var(--rpg-highlight)' }}>Item Attributes:</h4>
                    {selectedItem.attributes.map((attr, index) => (
                      <div key={index} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '1.3rem' }}>
                        <span>• {attr.name}:</span>
                        <span style={{ color: 'var(--rpg-highlight)' }}>{attr.val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              )}

              {/* Gallery scroll list */}
              {selectedItem.id !== 'profile' && selectedItem.gallery && selectedItem.gallery.length > 0 && (
                <div style={{ marginTop: '10px' }}>
                  <h4 className="pixel-header" style={{ fontSize: '0.9rem', marginBottom: '10px', color: 'var(--rpg-text)' }}>
                    📷 Empirical Visual Evidence:
                  </h4>
                  <div className="gallery-scroll" style={{ display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px' }}>
                    {selectedItem.gallery.map((img, idx) => (
                      <img 
                        key={idx} 
                        src={img} 
                        alt={`${selectedItem.title} — photo ${idx + 1}`}
                        loading="lazy"
                        style={{ 
                          width: '200px', 
                          height: '140px', 
                          objectFit: 'cover', 
                          border: '3px solid var(--rpg-text)',
                          flexShrink: 0
                        }} 
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <GameStateProvider>
      <GameConsole />
    </GameStateProvider>
  );
}
