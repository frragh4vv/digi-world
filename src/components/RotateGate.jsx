import { useState, useEffect } from 'react';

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

export default function RotateGate() {
  if (!useWrongWayUp()) return null;
  return (
    <div className="rotate-gate" role="alertdialog" aria-label="Turn your phone sideways to play" onClick={goLandscape}>
      <div className="rotate-phone" aria-hidden="true" />
      <p className="pixel-header">TURN YOUR PHONE SIDEWAYS TO PLAY</p>
      <p className="pixel-text">Nothing happening? Tap here, or turn off rotation lock.</p>
    </div>
  );
}
