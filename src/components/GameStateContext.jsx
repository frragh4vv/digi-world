import React, { createContext, useCallback, useContext, useRef, useState, useEffect } from 'react';
import { QUESTS, isQuestDone, questCount, questsDone } from '../quests';
import { createOnServer, mergeProgress, readSave, saveToServer, writeSave } from '../save';

const GameStateContext = createContext();

const GUESTBOOK_URL = '/api/guestbook';
const NO_PROGRESS = {};

export function GameStateProvider({ children }) {
  const [playerName, setPlayerName] = useState("");
  const [playerClass, setPlayerClass] = useState("Software Wizard");
  const [playerStats, setPlayerStats] = useState({ stamina: 5, curiosity: 5, reflexes: 5, intellect: 5 });
  const [playerColors, setPlayerColors] = useState({ hat: '#8a2be2', shirt: '#1e88e5', pants: '#ffd700', skin: '#ffb6c1' });
  
  const [energyLevel, setEnergyLevel] = useState(100);
  const [inspectedItems, setInspectedItems] = useState([]);
  const [konamiUnlocked, setKonamiUnlocked] = useState(false);
  
  // Game metrics scoreboard
  const [soccerScore, setSoccerScore] = useState(0);
  const [bikingBestLap, setBikingBestLap] = useState(0.0);
  const [triviaStreak, setTriviaStreak] = useState(0);
  const [equippedBadges, setEquippedBadges] = useState([]);

  // Global guestbook, shared by every visitor (worker/index.js + D1)
  const [guestbookEntries, setGuestbookEntries] = useState([]);
  const [guestbookStatus, setGuestbookStatus] = useState('loading'); // loading | ready | error

  // UI state overlays & active speed boosts
  const [activeItemId, setActiveItemId] = useState(null);
  const [caffeineTimer, setCaffeineTimer] = useState(0);

  // START pause menu — shared so the overworld can freeze input while it's open
  const [isPaused, setIsPaused] = useState(false);

  // Countdown timer for Caffeine Surge speed buff
  useEffect(() => {
    let timer;
    if (caffeineTimer > 0) {
      timer = setInterval(() => {
        setCaffeineTimer(prev => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [caffeineTimer]);

  const loadGuestbook = useCallback(async () => {
    try {
      const res = await fetch(GUESTBOOK_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { entries } = await res.json();
      setGuestbookEntries(entries);
      setGuestbookStatus('ready');
    } catch {
      setGuestbookStatus('error');
    }
  }, []);

  // ── The saved character and its side quests (src/save.js, src/quests.js) ──
  const [save, setSaveNow] = useState(readSave);
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'error'
  const saveRef = useRef(save); // always the latest, for the game loop
  const unsent = useRef(false);
  const setSave = useCallback((next) => {
    saveRef.current = next;
    setSaveNow(next);
    writeSave(next);
    unsent.current = Boolean(next.code);
  }, []);
  const progress = save?.progress || NO_PROGRESS;

  // Counts one step of a quest. If that got it further, returns the quest with its
  // new `count`, whether it is `done`, and the `total` of finished quests.
  const bump = useCallback((key) => {
    const s = saveRef.current;
    if (!s) return null;
    const next = { ...s.progress, [key]: Math.min(999, (s.progress[key] || 0) + 1) };
    const quest = QUESTS.find(q => q.id === key.split('.')[0]);
    if (quest && isQuestDone(quest, s.progress)) return null; // done long ago: nothing to store
    setSave({ ...s, progress: next });
    if (!quest || questCount(quest, next) === questCount(quest, s.progress)) return null;
    return { ...quest, count: questCount(quest, next), done: isQuestDone(quest, next), total: questsDone(next) };
  }, [setSave]);

  // A place or thing looked at, for the landmarks in the START menu
  const markSeen = useCallback((id) => {
    if (!saveRef.current?.progress[`seen.${id}`]) bump(`seen.${id}`);
    setInspectedItems(prev => (prev.includes(id) ? prev : [...prev, id]));
  }, [bump]);

  // Puts a character in play: a new one, or a save (then with its quests)
  const playAs = useCallback((character) => {
    setSave({ progress: {}, code: null, id: null, ...character });
    setInspectedItems(Object.keys(character.progress || {}).filter(k => k.startsWith('seen.')).map(k => k.slice(5)));
  }, [setSave]);

  const send = useCallback(async (options) => {
    const s = saveRef.current;
    if (!s?.code || !unsent.current) return;
    unsent.current = false;
    try {
      const { player } = await saveToServer(s, options);
      setSaveState('saved');
      // quests done on another device since then
      const now = saveRef.current;
      const all = mergeProgress(now.progress, player.progress);
      if (now.code === s.code && Object.keys(all).some(k => all[k] !== now.progress[k])) {
        const pending = unsent.current;
        setSave({ ...now, progress: all });
        unsent.current = pending;
      }
    } catch (err) {
      setSaveState('error');
      if (err.status !== 404 && err.status !== 400) unsent.current = true; // the retry or the next change sends it
    }
  }, [setSave]);

  // Send changes a few seconds after the last one, and when the tab is left
  useEffect(() => {
    if (!save?.code || !unsent.current) return;
    const timer = setTimeout(send, saveState === 'error' ? 20000 : 3000);
    return () => clearTimeout(timer);
  }, [save, saveState, send]);
  useEffect(() => {
    const leave = () => { if (document.visibilityState === 'hidden') send({ keepalive: true }); };
    document.addEventListener('visibilitychange', leave);
    return () => document.removeEventListener('visibilitychange', leave);
  }, [send]);

  // Puts the character on the server and returns its save code. Throws a showable Error.
  const creating = useRef(null);
  const makeSaveCode = useCallback(async () => {
    if (saveRef.current.code) return saveRef.current.code;
    creating.current ||= createOnServer(saveRef.current).finally(() => { creating.current = null; });
    const { code, player } = await creating.current;
    if (!saveRef.current.code) setSave({ ...saveRef.current, code, id: player.id });
    return code;
  }, [setSave]);

  // Throws an Error with a message that can be shown to the visitor
  const addGuestbookEntry = async (name, cls, colors, review) => {
    const code = await makeSaveCode(); // signing saves the character too
    let res, data;
    try {
      res = await fetch(GUESTBOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, class: cls, colors, review, code }),
      });
      data = await res.json();
    } catch {
      throw new Error("Couldn't reach the guestbook. Try again.");
    }
    if (!res.ok) throw new Error(data.error || "Couldn't save your note. Try again.");
    setGuestbookEntries(prev => [data.entry, ...prev.filter(e => e.id !== data.entry.id)]);
    setGuestbookStatus('ready');
  };

  const unlockBadge = (badgeName) => {
    if (!equippedBadges.includes(badgeName)) {
      setEquippedBadges(prev => [...prev, badgeName]);
    }
  };

  const handleInspect = (itemId) => {
    setActiveItemId(itemId);
    markSeen(itemId);
  };

  const resetGameState = () => {
    setEnergyLevel(100);
    setSoccerScore(0);
    setTriviaStreak(0);
    setCaffeineTimer(0);
  };

  return (
    <GameStateContext.Provider value={{
      playerName, setPlayerName,
      playerClass, setPlayerClass,
      playerStats, setPlayerStats,
      playerColors, setPlayerColors,
      energyLevel, setEnergyLevel,
      inspectedItems, setInspectedItems, handleInspect, markSeen,
      save, saveState, progress, bump, playAs, makeSaveCode,
      konamiUnlocked, setKonamiUnlocked,
      soccerScore, setSoccerScore,
      bikingBestLap, setBikingBestLap,
      triviaStreak, setTriviaStreak,
      equippedBadges, setEquippedBadges, unlockBadge,
      guestbookEntries, guestbookStatus, loadGuestbook, addGuestbookEntry,
      resetGameState,
      activeItemId, setActiveItemId,
      caffeineTimer, setCaffeineTimer,
      isPaused, setIsPaused
    }}>
      {children}
    </GameStateContext.Provider>
  );
}

export function useGameState() {
  const context = useContext(GameStateContext);
  if (!context) {
    throw new Error("useGameState must be used within a GameStateProvider");
  }
  return context;
}
