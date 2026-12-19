import { useState, useEffect } from 'react';
import { playSideways } from './SidewaysShell';

// The game only runs sideways on phones. Held upright, this covers everything and
// the game pauses (see useWrongWayUp in InteractiveAvatar).
const UPRIGHT_PHONE = '(orientation: portrait) and (pointer: coarse) and (max-width: 600px)';

// Full screen + landscape. iPhones allow neither: there the player turns the phone.
export const goLandscape = async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await window.screen.orientation.lock('landscape');
  } catch { /* not supported or refused */ }
};

export function useWrongWayUp() {
  const [upright, setUpright] = useState(() => window.matchMedia(UPRIGHT_PHONE).matches);
  useEffect(() => {
    const mq = window.matchMedia(UPRIGHT_PHONE);
    const update = () => setUpright(mq.matches);
    update();
    // resize / orientationchange too: some phones report one but not the others
    mq.addEventListener('change', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      mq.removeEventListener('change', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);
  return upright;
}

// In-app browsers (Instagram, Facebook, TikTok, Snapchat, LinkedIn) mostly keep the
// page upright whatever the phone does, so the gate below could never clear there.
const ua = navigator.userAgent;
export const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|Snapchat|LinkedInApp/i.test(ua);
const IOS = /iPhone|iPad|iPod/i.test(ua);

// Try to jump to the real browser. iOS 17+ knows x-safari-https; Android knows intent URLs.
// Either can be blocked by the app, which is why the gate also explains the menu route.
const openOutside = () => {
  const { host, pathname, search, hash } = window.location;
  const rest = host + pathname + search + hash;
  window.location.href = IOS
    ? `x-safari-https://${rest}`
    : `intent://${rest}#Intent;scheme=https;end`;
};

function InAppGate() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); } catch { /* blocked */ }
  };
  return (
    <div className="rotate-gate" role="alertdialog" aria-label={`Open this page in ${IOS ? 'Safari' : 'Chrome'} to play`}>
      <p className="pixel-header">THIS APP'S BROWSER WON'T TURN SIDEWAYS</p>
      <p className="pixel-text">
        Best: tap ••• (top right), then "Open in {IOS ? 'external browser' : 'browser'}".
        Or play here: tap below, then turn your phone sideways.
      </p>
      <div className="rotate-gate-btns">
        <button type="button" onClick={playSideways}>PLAY SIDEWAYS HERE</button>
        <button type="button" onClick={openOutside}>OPEN IN {IOS ? 'SAFARI' : 'CHROME'}</button>
        <button type="button" onClick={copy}>{copied ? 'LINK COPIED' : 'COPY LINK'}</button>
      </div>
    </div>
  );
}

export default function RotateGate() {
  if (!useWrongWayUp()) return null;
  if (IN_APP) return <InAppGate />;
  return (
    <div className="rotate-gate" role="alertdialog" aria-label="Turn your phone sideways to play" onClick={goLandscape}>
      <div className="rotate-phone" aria-hidden="true" />
      <p className="pixel-header">TURN YOUR PHONE SIDEWAYS TO PLAY</p>
      <p className="pixel-text">Nothing happening? Tap here, or turn off rotation lock.</p>
      <p className="pixel-text">Still stuck upright? Play it turned instead:</p>
      <div className="rotate-gate-btns">
        <button type="button" onClick={(e) => { e.stopPropagation(); playSideways(); }}>PLAY SIDEWAYS HERE</button>
      </div>
    </div>
  );
}
