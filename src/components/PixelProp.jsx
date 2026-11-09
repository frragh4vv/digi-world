import React, { useState } from 'react';

const PROP_IMAGE_MAP = {
  'bike': '/props/bike.png',
  'arcade': '/props/arcade.png',
  'tacticboard': '/props/tacticboard.png',
};

// ───────────────────────────────────────────────────────────────────────────
// PixelProp — one cohesive warm "cozy 16-bit" pixel-art sprite set.
// Every prop is an inline SVG drawn as chunky rects on a 16-wide grid
// (taller viewBoxes for tall sprites). Shared warm palette below.
// ───────────────────────────────────────────────────────────────────────────

const OUT = '#3a2419';      // dark outline
const WOOD = '#c8884a';     // honey wood
const WOOD_LT = '#e0a96b';  // light wood
const WOOD_DK = '#8a5a30';  // dark wood
const CREAM = '#f3e6c8';
const TEAL = '#4fa098';
const CORAL = '#e2725b';
const RED = '#c0392b';
const SAGE = '#7fa05a';
const SAGE_DK = '#5c7a40';
const GREY = '#9aa0a8';
const GREY_DK = '#5c6066';
const NIGHT = '#2e2a3a';    // dark screens / shadow fills
const GOLD = '#e8b54a';

// Derived shades (kept in-family with the palette above)
const CORAL_LT = '#ea8d76';
const CORAL_DK = '#b85544';
const CREAM_DK = '#d9cdb0';
const RED_DK = '#962d22';
const GOLD_DK = '#c08a2e';
const WHITE = '#fbf6ec';
const PAD_BLUE = '#4a6fa5'; // crash pad / cruiser blue
const PAD_BLUE_LT = '#6d8fc0';
const SCREEN = '#bfe3d8';   // muted pale-teal screen glow
const SCREEN_BG = '#22383b';
const SHADOW = 'rgba(0,0,0,0.25)';

function Shadow({ cx = 8, cy = 14.6, rx = 5.5, ry = 1.1 }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={SHADOW} />;
}

// Net cross-hatch shared by all three goalpost segments so the diagonals
// align when the tiles stack vertically (pattern repeats every 16 units).

export default function PixelProp({ type }) {
  const [imgError, setImgError] = useState(false);
  const imgSrc = PROP_IMAGE_MAP[type];

  if (imgSrc && !imgError) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <img
          src={imgSrc}
          alt={type}
          style={{ width: '100%', height: '100%', objectFit: 'contain', imageRendering: 'pixelated' }}
          onError={() => setImgError(true)}
        />
      </div>
    );
  }

  // ── BIKE — classic RED bicycle (clearly a bicycle) ───────────────────────
  if (type === 'bike') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14.2} rx={6.8} ry={1} />
        {/* wheels: outline ring, rim, spokes */}
        <circle cx="4" cy="10.4" r="3.4" fill="none" stroke={OUT} strokeWidth="1.5" />
        <circle cx="4" cy="10.4" r="3.4" fill="none" stroke="#3b3b40" strokeWidth="0.7" />
        <path d="M4,7.4 L4,13.4 M1,10.4 L7,10.4 M1.9,8.3 L6.1,12.5 M6.1,8.3 L1.9,12.5" stroke={GREY} strokeWidth="0.4" />
        <circle cx="12" cy="10.4" r="3.4" fill="none" stroke={OUT} strokeWidth="1.5" />
        <circle cx="12" cy="10.4" r="3.4" fill="none" stroke="#3b3b40" strokeWidth="0.7" />
        <path d="M12,7.4 L12,13.4 M9,10.4 L15,10.4 M9.9,8.3 L14.1,12.5 M14.1,8.3 L9.9,12.5" stroke={GREY} strokeWidth="0.4" />
        {/* diamond frame */}
        <path d="M4,10.4 L6,4.9 M4,10.4 L8.2,10.4 M8.2,10.4 L6,4.9 M6,4.9 L11.3,4.6 M8.2,10.4 L11.3,4.6 M11.3,4.6 L12,10.4" stroke={RED} strokeWidth="1.2" fill="none" />
        <path d="M8.2,10.4 L6,4.9" stroke={RED_DK} strokeWidth="0.5" fill="none" />
        {/* crank + pedal */}
        <circle cx="8.2" cy="10.4" r="1" fill={OUT} />
        <circle cx="8.2" cy="10.4" r="0.5" fill={GREY} />
        <rect x="8.6" y="11.3" width="1.5" height="0.7" fill={OUT} />
        {/* seat */}
        <rect x="5" y="4" width="2.4" height="1" rx="0.4" fill={OUT} />
        {/* handlebars */}
        <path d="M11.3,4.6 L11.3,3.4 L12.9,3.4" stroke={OUT} strokeWidth="0.9" fill="none" />
        <rect x="12.6" y="2.9" width="1.2" height="1" rx="0.3" fill={OUT} />
        {/* headlamp */}
        <circle cx="12" cy="5.4" r="0.7" fill={GOLD} />
      </svg>
    );
  }

  // ── ARCADE — warm cabinet, cream side art, muted teal screen ─────────────
  if (type === 'arcade') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={15.3} rx={5.8} ry={0.8} />
        <rect x="2" y="0.4" width="12" height="14.8" fill={OUT} />
        <rect x="2.5" y="0.9" width="11" height="13.9" fill={WOOD_DK} />
        {/* cream side art */}
        <rect x="2.5" y="0.9" width="1.1" height="13.9" fill={CREAM} />
        <rect x="12.4" y="0.9" width="1.1" height="13.9" fill={CREAM_DK} />
        <rect x="2.7" y="3" width="0.7" height="3" fill={CORAL} />
        <rect x="12.6" y="3" width="0.7" height="3" fill={CORAL_DK} />
        {/* marquee */}
        <rect x="3.6" y="1.3" width="8.8" height="1.9" fill={CORAL} />
        <rect x="3.6" y="1.3" width="8.8" height="0.5" fill={CORAL_LT} />
        <rect x="4.6" y="2" width="2" height="0.6" fill={GOLD} />
        <rect x="7.2" y="2" width="3.4" height="0.6" fill={CREAM} />
        {/* screen */}
        <rect x="3.6" y="3.6" width="8.8" height="4.6" fill={NIGHT} />
        <rect x="4.2" y="4.2" width="7.6" height="3.4" fill={SCREEN_BG} />
        <rect x="6" y="4.8" width="1" height="0.7" fill={SCREEN} />
        <rect x="9" y="4.8" width="1" height="0.7" fill={SCREEN} />
        <rect x="7.5" y="5.6" width="1" height="0.7" fill={SCREEN} />
        <rect x="5" y="6.5" width="6" height="0.5" fill={TEAL} />
        {/* control panel */}
        <rect x="3.6" y="8.6" width="8.8" height="2" fill={WOOD} />
        <rect x="3.6" y="8.6" width="8.8" height="0.5" fill={WOOD_LT} />
        <rect x="5.4" y="8" width="0.6" height="1.2" fill={OUT} />
        <circle cx="5.7" cy="7.8" r="0.7" fill={RED} />
        <circle cx="9" cy="9.5" r="0.6" fill={GOLD} />
        <circle cx="10.8" cy="9.5" r="0.6" fill={TEAL} />
        {/* lower door + coin slot */}
        <rect x="3.6" y="11" width="8.8" height="3.4" fill={NIGHT} />
        <rect x="7" y="11.8" width="2" height="1.6" fill={GREY_DK} />
        <rect x="7.7" y="12.1" width="0.6" height="1" fill={GOLD} />
      </svg>
    );
  }

  // ── TACTICBOARD — green chalkboard on wooden A-stand ─────────────────────
  if (type === 'tacticboard') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={15.2} rx={6.2} ry={0.8} />
        {/* A-stand legs */}
        <path d="M4.4,10.4 L2.8,15 M11.6,10.4 L13.2,15" stroke={OUT} strokeWidth="1.8" />
        <path d="M4.4,10.4 L2.8,15 M11.6,10.4 L13.2,15" stroke={WOOD_DK} strokeWidth="1" />
        <rect x="4.2" y="12.6" width="7.6" height="0.8" fill={WOOD_DK} />
        {/* frame + slate */}
        <rect x="1.4" y="0.8" width="13.2" height="10" fill={OUT} />
        <rect x="1.9" y="1.3" width="12.2" height="9" fill={WOOD} />
        <rect x="1.9" y="1.3" width="12.2" height="0.6" fill={WOOD_LT} />
        <rect x="2.9" y="2.3" width="10.2" height="7" fill="#3b5a3e" />
        <rect x="1.9" y="9.6" width="12.2" height="0.7" fill={WOOD_LT} />
        {/* chalk pitch */}
        <rect x="3.6" y="3" width="8.8" height="5.6" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.45" />
        <path d="M8,3 L8,8.6" stroke="rgba(255,255,255,0.55)" strokeWidth="0.45" />
        <circle cx="8" cy="5.8" r="1.2" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.45" />
        {/* O's, X's, arrow */}
        <circle cx="5.2" cy="4.4" r="0.5" fill="none" stroke={CREAM} strokeWidth="0.5" />
        <circle cx="6.2" cy="6.8" r="0.5" fill="none" stroke={CREAM} strokeWidth="0.5" />
        <path d="M10.2,4.2 L11,5 M11,4.2 L10.2,5" stroke={GOLD} strokeWidth="0.5" />
        <path d="M10.8,6.6 L11.6,7.4 M11.6,6.6 L10.8,7.4" stroke={GOLD} strokeWidth="0.5" />
        <path d="M5.6,4.4 Q7.6,3.4 10,4.5" fill="none" stroke={CORAL_LT} strokeWidth="0.5" />
        <polygon points="10.2,4.6 9.4,4.2 9.7,5.1" fill={CORAL_LT} />
      </svg>
    );
  }

  // ── BALL — white soccer ball with pentagon hints ─────────────────────────
  if (type === 'ball') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14.2} rx={4.8} ry={1} />
        <circle cx="8" cy="7.8" r="5.9" fill={OUT} />
        <circle cx="8" cy="7.8" r="5.4" fill="#ffffff" />
        <path d="M3.4,10.4 A5.4,5.4 0 0 0 12.6,10.4 A7,7 0 0 1 3.4,10.4" fill={CREAM_DK} />
        <rect x="7" y="6.8" width="2" height="2" fill={NIGHT} />
        <rect x="4.2" y="4.4" width="1.6" height="1.2" fill={NIGHT} />
        <rect x="10.2" y="4.4" width="1.6" height="1.2" fill={NIGHT} />
        <rect x="4.6" y="9.8" width="1.6" height="1.2" fill={NIGHT} />
        <rect x="9.8" y="9.8" width="1.6" height="1.2" fill={NIGHT} />
        <rect x="7.4" y="2.6" width="1.2" height="1" fill={NIGHT} />
      </svg>
    );
  }

  // ── CHECKPOINT — checkered flag post with pulsing light ──────────────────
  if (type === 'checkpoint') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={15.3} rx={4} ry={0.8} />
        {/* post */}
        <rect x="6.7" y="2" width="2.6" height="12.4" fill={OUT} />
        <rect x="7.1" y="2.4" width="1.2" height="11.8" fill={GREY_DK} />
        <rect x="7.1" y="2.4" width="0.5" height="11.8" fill={GREY} />
        {/* base */}
        <rect x="4.8" y="13.8" width="6.4" height="1.7" fill={OUT} />
        <rect x="5.2" y="14.1" width="5.6" height="1" fill={GREY_DK} />
        {/* checkered flag */}
        <rect x="9.1" y="2.2" width="6.4" height="4.8" fill={OUT} />
        <rect x="9.5" y="2.6" width="5.6" height="4" fill="#ffffff" />
        <rect x="9.5" y="2.6" width="1.9" height="1.4" fill={NIGHT} />
        <rect x="13.2" y="2.6" width="1.9" height="1.4" fill={NIGHT} />
        <rect x="11.4" y="4" width="1.8" height="1.3" fill={NIGHT} />
        <rect x="9.5" y="5.3" width="1.9" height="1.3" fill={NIGHT} />
        <rect x="13.2" y="5.3" width="1.9" height="1.3" fill={NIGHT} />
        {/* pulsing lamp */}
        <circle cx="8" cy="1.3" r="1.3" fill={OUT} />
        <circle className="pp-cp-light" cx="8" cy="1.3" r="0.9" fill={GOLD} />
        <style>{`
          @keyframes pp-checkpoint-pulse {
            0% { fill: ${GOLD}; filter: drop-shadow(0 0 1px ${GOLD}); }
            100% { fill: ${CORAL}; filter: drop-shadow(0 0 2px ${CORAL}); }
          }
          .pp-cp-light { animation: pp-checkpoint-pulse 1s infinite alternate; }
        `}</style>
      </svg>
    );
  }

  // ── MOTORBIKE SHINE — blue cruiser, side view ────────────────────────────
  if (type === 'motorbike-shine') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14.2} rx={6.8} ry={1} />
        {/* wheels */}
        <circle cx="3.8" cy="10.8" r="3.2" fill={OUT} />
        <circle cx="3.8" cy="10.8" r="2.5" fill="#3b3b40" />
        <circle cx="3.8" cy="10.8" r="1.1" fill={GREY} />
        <circle cx="3.8" cy="10.8" r="0.4" fill={OUT} />
        <circle cx="12.2" cy="10.8" r="3.2" fill={OUT} />
        <circle cx="12.2" cy="10.8" r="2.5" fill="#3b3b40" />
        <circle cx="12.2" cy="10.8" r="1.1" fill={GREY} />
        <circle cx="12.2" cy="10.8" r="0.4" fill={OUT} />
        {/* exhaust */}
        <rect x="5.6" y="10.2" width="8" height="1.1" fill={OUT} />
        <rect x="6" y="10.4" width="7.2" height="0.6" fill={GREY} />
        {/* frame + tank */}
        <polygon points="4.2,9.4 5.4,6.2 10.6,6 12,8.6 11.4,9.8 5,9.8" fill={OUT} />
        <polygon points="4.8,9.2 5.8,6.6 10.2,6.4 11.4,8.6 10.9,9.4 5.4,9.4" fill={PAD_BLUE} />
        <rect x="6.4" y="6.6" width="3.4" height="0.8" fill={PAD_BLUE_LT} />
        {/* seat (rear) */}
        <rect x="4.4" y="5.4" width="3.2" height="1.3" rx="0.5" fill={OUT} />
        <rect x="4.7" y="5.7" width="2.6" height="0.7" rx="0.3" fill={NIGHT} />
        {/* fork + handlebars */}
        <path d="M11.4,8.6 L12.6,4.6" stroke={OUT} strokeWidth="1" />
        <rect x="11.9" y="3.9" width="2" height="0.9" rx="0.3" fill={OUT} />
        {/* headlight */}
        <circle cx="13.4" cy="6.6" r="1" fill={OUT} />
        <circle cx="13.4" cy="6.6" r="0.6" fill={GOLD} />
      </svg>
    );
  }

  // ── MOTORBIKE MT15 — dark sporty bike, subtle sage accents ───────────────
  if (type === 'motorbike-mt15') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14.2} rx={6.8} ry={1} />
        {/* wheels */}
        <circle cx="3.8" cy="10.8" r="3.2" fill={OUT} />
        <circle cx="3.8" cy="10.8" r="2.5" fill="#3b3b40" />
        <circle cx="3.8" cy="10.8" r="1" fill={GREY_DK} />
        <circle cx="12.2" cy="10.8" r="3.2" fill={OUT} />
        <circle cx="12.2" cy="10.8" r="2.5" fill="#3b3b40" />
        <circle cx="12.2" cy="10.8" r="1" fill={GREY_DK} />
        {/* swingarm */}
        <rect x="3.8" y="10.2" width="5" height="0.9" fill={GREY_DK} />
        {/* sharp body */}
        <polygon points="4.6,5.6 11.6,5 12.4,7.4 10.6,9.6 5.6,9.2" fill={OUT} />
        <polygon points="5.2,6 11.2,5.5 11.8,7.4 10.2,9.1 6,8.7" fill={NIGHT} />
        {/* sage accents */}
        <polygon points="5.6,6.3 8.6,6 8.2,7 5.9,7.2" fill={SAGE} />
        <rect x="9.4" y="7.6" width="1.8" height="0.5" fill={SAGE_DK} />
        {/* tail + seat */}
        <polygon points="3.6,5 5.4,4.6 5.8,5.8 4,6.2" fill={OUT} />
        <rect x="5.4" y="4.7" width="3" height="0.9" rx="0.3" fill={OUT} />
        {/* fork + bars + light */}
        <path d="M11.8,7.4 L12.8,4.2" stroke={OUT} strokeWidth="1" />
        <rect x="11.9" y="3.6" width="2.1" height="0.8" rx="0.3" fill={OUT} />
        <rect x="12.6" y="5.4" width="1" height="0.7" fill={GOLD} />
      </svg>
    );
  }

  // ── FOOD: POPCORN — cream bucket, red stripes, gold kernels ──────────────
  if (type === 'dbt-popcorn') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14} rx={3.8} ry={0.9} />
        {/* bucket */}
        <polygon points="4.4,5.6 11.6,5.6 10.6,13.6 5.4,13.6" fill={OUT} />
        <polygon points="5,6 11,6 10.2,13.2 5.8,13.2" fill={WHITE} />
        <polygon points="6.3,6 7.2,6 7,13.2 6.2,13.2" fill={RED} />
        <polygon points="8.8,6 9.7,6 9.8,13.2 9,13.2" fill={RED} />
        <polygon points="5,6 11,6 10.95,6.7 5.05,6.7" fill={CREAM_DK} />
        {/* kernels */}
        <circle cx="5.2" cy="4.8" r="1.2" fill={CREAM} />
        <circle cx="7" cy="3.8" r="1.4" fill={GOLD} />
        <circle cx="9" cy="3.6" r="1.4" fill={CREAM} />
        <circle cx="10.8" cy="4.8" r="1.2" fill={GOLD} />
        <circle cx="8" cy="5" r="1.3" fill={WHITE} />
        <circle cx="6.2" cy="5.4" r="1" fill={GOLD_DK} opacity="0.6" />
      </svg>
    );
  }

  // ── FOOD: SHWARMA — wrapped roll with fillings ───────────────────────────
  if (type === 'shwarma') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14} rx={3.4} ry={0.8} />
        {/* foil */}
        <polygon points="5.6,9 10.4,9 9.9,13.6 6.1,13.6" fill={GREY} />
        <polygon points="5.6,9 10.4,9 10.3,10 5.7,10" fill="#b8bdc4" />
        <rect x="6.2" y="11.2" width="3.6" height="0.5" fill={GREY_DK} />
        {/* wrap bread */}
        <rect x="5" y="5.6" width="6" height="3.8" rx="1.2" fill={OUT} />
        <rect x="5.4" y="6" width="5.2" height="3" rx="0.9" fill={WOOD_LT} />
        <rect x="5.4" y="6" width="5.2" height="0.8" rx="0.4" fill={CREAM} />
        {/* fillings */}
        <rect x="5.9" y="3.6" width="1.3" height="2.6" fill={WOOD_DK} />
        <rect x="7.4" y="3.2" width="1.4" height="3" fill={CORAL_DK} />
        <rect x="9" y="3.8" width="1.2" height="2.4" fill={SAGE} />
        <circle cx="6.8" cy="3.4" r="0.7" fill={RED} />
      </svg>
    );
  }

  // ── FOOD: CHAAP — skewer with spicy chunks ───────────────────────────────
  if (type === 'chaap') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14.2} rx={3} ry={0.8} />
        {/* skewer */}
        <rect x="7.4" y="1.6" width="1.2" height="12.6" fill={OUT} />
        <rect x="7.7" y="1.9" width="0.6" height="12" fill={WOOD_LT} />
        {/* chunks */}
        <rect x="4.2" y="3.2" width="7.6" height="2.5" rx="0.6" fill={OUT} />
        <rect x="4.6" y="3.5" width="6.8" height="1.9" rx="0.5" fill={CORAL} />
        <rect x="4.6" y="4.8" width="6.8" height="0.6" fill={CORAL_DK} />
        <rect x="3.8" y="6.4" width="8.4" height="2.5" rx="0.6" fill={OUT} />
        <rect x="4.2" y="6.7" width="7.6" height="1.9" rx="0.5" fill={CORAL_DK} />
        <rect x="4.2" y="6.7" width="7.6" height="0.6" fill={CORAL} />
        <rect x="4.2" y="9.6" width="7.6" height="2.5" rx="0.6" fill={OUT} />
        <rect x="4.6" y="9.9" width="6.8" height="1.9" rx="0.5" fill={CORAL} />
        <rect x="4.6" y="11.2" width="6.8" height="0.6" fill={RED} />
        {/* herbs */}
        <rect x="5.8" y="3.9" width="0.8" height="0.8" fill={SAGE} />
        <rect x="9.2" y="7.2" width="0.8" height="0.8" fill={SAGE} />
        <rect x="6.6" y="10.3" width="0.8" height="0.8" fill={SAGE} />
      </svg>
    );
  }

  // ── FOOD: GARLIC BREAD — buttery toasted slice ───────────────────────────
  if (type === 'garlic-bread') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={13} rx={5} ry={1} />
        <ellipse cx="8" cy="7.8" rx="6.2" ry="4.2" fill={OUT} />
        <ellipse cx="8" cy="7.8" rx="5.7" ry="3.7" fill={WOOD} />
        <ellipse cx="8" cy="7.6" rx="4.7" ry="2.8" fill={GOLD} />
        <ellipse cx="7.4" cy="7" rx="3.4" ry="1.8" fill={CREAM} />
        {/* herbs */}
        <rect x="5" y="6.6" width="0.9" height="0.9" fill={SAGE_DK} />
        <rect x="7.4" y="5.8" width="0.9" height="0.9" fill={SAGE_DK} />
        <rect x="9.2" y="7.8" width="0.9" height="0.9" fill={SAGE_DK} />
        <rect x="6.6" y="8.6" width="0.8" height="0.8" fill={SAGE_DK} />
        {/* butter glints */}
        <rect x="6" y="6.2" width="0.7" height="0.7" fill={WHITE} />
        <rect x="9.8" y="6.6" width="0.7" height="0.7" fill={GOLD} />
      </svg>
    );
  }

  // ── FOOD: THUMBS UP — cola bottle ────────────────────────────────────────
  if (type === 'thumbs-up') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14.2} rx={2.8} ry={0.7} />
        {/* cap + neck */}
        <rect x="6.8" y="1.4" width="2.4" height="1.2" fill={OUT} />
        <rect x="7.1" y="1.7" width="1.8" height="0.6" fill={GREY} />
        <rect x="7" y="2.6" width="2" height="3" fill={OUT} />
        <rect x="7.4" y="2.9" width="1.2" height="2.7" fill="#5a3a22" />
        {/* bottle body */}
        <rect x="5.2" y="5.4" width="5.6" height="8.4" rx="1.4" fill={OUT} />
        <rect x="5.6" y="5.8" width="4.8" height="7.6" rx="1" fill="#4a2c18" />
        <rect x="6.1" y="6.2" width="0.8" height="6.6" fill="#6b4226" />
        {/* red label with thumb mark */}
        <rect x="5.6" y="7.6" width="4.8" height="3" fill={RED} />
        <rect x="5.6" y="7.6" width="4.8" height="0.5" fill={CORAL} />
        <circle cx="8" cy="9" r="0.8" fill={WHITE} />
        <rect x="7.7" y="7.9" width="0.6" height="0.8" fill={WHITE} />
      </svg>
    );
  }

  // ── FOOD: COFFEE — cream mug, warm steam ─────────────────────────────────
  if (type === 'coffee') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={7.6} cy={13.6} rx={4} ry={0.9} />
        {/* handle */}
        <path d="M10.4,7.8 C13.2,7.8 13.2,11.4 10.4,11.4" fill="none" stroke={OUT} strokeWidth="2" />
        <path d="M10.4,7.8 C13.2,7.8 13.2,11.4 10.4,11.4" fill="none" stroke={CREAM} strokeWidth="1" />
        {/* mug */}
        <rect x="3.2" y="6" width="7.6" height="7.2" rx="0.9" fill={OUT} />
        <rect x="3.6" y="6.4" width="6.8" height="6.4" rx="0.6" fill={CREAM} />
        <rect x="3.6" y="6.4" width="0.9" height="6.4" fill={WHITE} />
        <rect x="4.2" y="6.9" width="5.6" height="1" fill="#5a3a22" />
        <rect x="3.6" y="11.6" width="6.8" height="1.2" fill={CREAM_DK} />
        <rect x="4.4" y="9.4" width="5.2" height="1.4" rx="0.4" fill={CORAL} />
        {/* steam */}
        <path d="M5.4,2 Q6.2,3 5.4,4 Q6.2,5 5.4,5.8" fill="none" stroke={GREY} strokeWidth="0.6" opacity="0.7" />
        <path d="M7.4,1.6 Q8.2,2.6 7.4,3.6 Q8.2,4.6 7.4,5.4" fill="none" stroke={GREY} strokeWidth="0.6" opacity="0.7" />
        <path d="M9.4,2.2 Q10.2,3.2 9.4,4.2 Q10.2,5.2 9.4,5.8" fill="none" stroke={GREY} strokeWidth="0.6" opacity="0.7" />
      </svg>
    );
  }

  // ── CAT — sitting orange tabby with cream chest, curled tail ─────────────
  if (type === 'cat') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
        <Shadow cx={8} cy={14.7} rx={4.8} ry={0.9} />
        {/* curled tail */}
        <rect x="10.6" y="12" width="4.4" height="2.2" rx="1" fill={OUT} />
        <rect x="11" y="12.4" width="3.6" height="1.4" rx="0.7" fill="#e08a3c" />
        <rect x="13.4" y="10.4" width="1.6" height="2.6" rx="0.7" fill={OUT} />
        <rect x="13.7" y="10.7" width="1" height="2" rx="0.5" fill="#e08a3c" />
        <rect x="13.7" y="11.4" width="1" height="0.5" fill="#b5662a" />
        {/* ears */}
        <polygon points="4.6,3.4 4.8,0.7 7.2,3" fill={OUT} />
        <polygon points="5.2,2.9 5.3,1.5 6.5,2.7" fill="#e08a3c" />
        <polygon points="11.4,3.4 11.2,0.7 8.8,3" fill={OUT} />
        <polygon points="10.8,2.9 10.7,1.5 9.5,2.7" fill="#e08a3c" />
        <polygon points="5.5,2.7 5.6,1.9 6.2,2.6" fill={CORAL_LT} />
        <polygon points="10.5,2.7 10.4,1.9 9.8,2.6" fill={CORAL_LT} />
        {/* body */}
        <rect x="3.7" y="6.8" width="8.6" height="7.6" rx="1.4" fill={OUT} />
        <rect x="4.1" y="7.2" width="7.8" height="6.8" rx="1.1" fill="#e08a3c" />
        {/* side stripes */}
        <rect x="4.5" y="8.2" width="1.1" height="0.7" fill="#b5662a" />
        <rect x="4.5" y="9.8" width="1.3" height="0.7" fill="#b5662a" />
        <rect x="10.4" y="8.2" width="1.1" height="0.7" fill="#b5662a" />
        <rect x="10.2" y="9.8" width="1.3" height="0.7" fill="#b5662a" />
        {/* cream chest */}
        <rect x="6.3" y="8.2" width="3.4" height="5.8" rx="1.2" fill={CREAM} />
        {/* head */}
        <rect x="4.4" y="2.2" width="7.2" height="5.4" rx="1.2" fill={OUT} />
        <rect x="4.8" y="2.6" width="6.4" height="4.6" rx="1" fill="#e08a3c" />
        {/* forehead stripes */}
        <rect x="6.7" y="2.7" width="0.6" height="1.1" fill="#b5662a" />
        <rect x="7.7" y="2.6" width="0.6" height="1.3" fill="#b5662a" />
        <rect x="8.7" y="2.7" width="0.6" height="1.1" fill="#b5662a" />
        {/* muzzle + face */}
        <rect x="6.6" y="5.2" width="2.8" height="1.7" rx="0.6" fill={CREAM} />
        <rect x="6.1" y="4.3" width="0.9" height="0.9" fill={NIGHT} />
        <rect x="9" y="4.3" width="0.9" height="0.9" fill={NIGHT} />
        <rect x="7.7" y="5.4" width="0.7" height="0.6" fill={CORAL} />
        <rect x="7.9" y="6" width="0.3" height="0.6" fill={OUT} />
        {/* front paws */}
        <rect x="5.2" y="13" width="1.8" height="1.1" rx="0.4" fill={CREAM} />
        <rect x="9" y="13" width="1.8" height="1.1" rx="0.4" fill={CREAM} />
      </svg>
    );
  }

  // ── FALLBACK — small wooden crate so unknown types stay visible ──────────
  return (
    <svg width="100%" height="100%" viewBox="0 0 16 16" shapeRendering="crispEdges">
      <Shadow cx={8} cy={14.6} rx={5} ry={0.9} />
      <rect x="2.6" y="3.6" width="10.8" height="10.8" fill={OUT} />
      <rect x="3" y="4" width="10" height="10" fill={WOOD} />
      <rect x="3" y="4" width="10" height="0.8" fill={WOOD_LT} />
      <rect x="3" y="13.2" width="10" height="0.8" fill={WOOD_DK} />
      <rect x="3" y="4" width="0.8" height="10" fill={WOOD_LT} />
      <path d="M3.6,4.6 L12.4,13.4 M12.4,4.6 L3.6,13.4" stroke={WOOD_DK} strokeWidth="0.9" />
      <rect x="3" y="8.5" width="10" height="0.9" fill={WOOD_DK} />
    </svg>
  );
}
