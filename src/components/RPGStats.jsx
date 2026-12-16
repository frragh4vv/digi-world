import React, { useState } from 'react';
import { useGameState } from './GameStateContext';
import { QuestList, QuestBar } from './QuestLog';
import { QUESTS, questsDone } from '../quests';

export default function RPGStats() {
  const {
    playerName,
    inspectedItems,
    konamiUnlocked,
    soccerScore,
    bikingBestLap,
    triviaStreak,
    progress
  } = useGameState();

  const [activeTab, setActiveTab] = useState('quests'); // 'quests' | 'log' | 'records'

  // The places everyone should see
  const LANDMARKS = [
    { id: 'profile', name: 'Raghav himself', icon: '🧑‍💻', zone: 'Room' },
    { id: 'kitchen', name: 'Kitchen', icon: '🍳', zone: 'Room' },
    { id: 'anime', name: 'Bookshelf & Manga', icon: '📚', zone: 'Room' },
    { id: 'bulletin', name: 'Guestbook', icon: '🖼️', zone: 'Room' },
    { id: 'bouldering', name: 'Climbing Boulder', icon: '🧗', zone: 'B-Town' },
    { id: 'bike', name: 'Red Motorcycle', icon: '🏍️', zone: 'B-Town' },
    { id: 'tacticboard', name: 'Football Pitch', icon: '⚽', zone: 'B-Town' },
    { id: 'trekking', name: 'Camp Corner', icon: '⛺', zone: 'B-Town' },
    { id: 'beach-rocks', name: "Raghav's Rocks", icon: '🪨', zone: 'Sunset Beach' },
  ];

  const discoveredCount = LANDMARKS.filter(l => inspectedItems.includes(l.id)).length;

  return (
    <div 
      className="rpg-box" 
      style={{ 
        width: '100%', 
        display: 'flex', 
        flexDirection: 'column',
        borderColor: '#a894c2',
        background: 'rgba(22, 18, 32, 0.94)'
      }}
    >
      {/* Explorer ID Header Card */}
      <div style={{ marginBottom: '16px', borderBottom: '2px dashed #4b415e', paddingBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 className="pixel-header" style={{ fontSize: '0.9rem', color: '#ffd166', margin: 0 }}>
            🧭 EXPLORER LOG
          </h3>
          <span className="pixel-header" style={{ fontSize: '0.65rem', color: '#9de2c8' }}>
            ONLINE
          </span>
        </div>
        <p className="pixel-text" style={{ margin: '8px 0 2px 0', fontSize: '1.45rem', color: '#fff' }}>
          <strong>Explorer:</strong> {playerName || '???'}
        </p>
        <p className="pixel-text" style={{ margin: 0, fontSize: '1.15rem', color: '#a094b8' }}>
          Side quests: <strong>{questsDone(progress)}/{QUESTS.length}</strong> · Landmarks: <strong>{discoveredCount}/{LANDMARKS.length}</strong>
        </p>
        <QuestBar progress={progress} />
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '14px', borderBottom: '2px solid #4b415e' }}>
        {[
          { id: 'quests', label: 'Side quests' },
          { id: 'log', label: 'Landmarks' },
          { id: 'records', label: 'Records' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className="pixel-header"
            style={{
              flex: 1,
              minWidth: 0, // let the pixel-font labels shrink on phones
              padding: '6px 2px',
              fontSize: 'clamp(0.45rem, 2vw, 0.65rem)',
              background: activeTab === tab.id ? '#9de2c8' : 'transparent',
              color: activeTab === tab.id ? '#152520' : '#c8bedc',
              border: 'none',
              cursor: 'pointer',
              borderRadius: '4px 4px 0 0',
              fontWeight: 'bold',
              transition: 'all 0.1s ease'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: [LOG] Landmarks Checklist */}
      {activeTab === 'log' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }}>
          {LANDMARKS.map(l => {
            const isDone = inspectedItems.includes(l.id);
            return (
              <div 
                key={l.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 10px',
                  background: isDone ? 'rgba(157, 226, 200, 0.08)' : 'rgba(0, 0, 0, 0.3)',
                  border: isDone ? '1px solid #9de2c8' : '1px dashed #3a3248',
                  borderRadius: '6px'
                }}
              >
                <span style={{ fontSize: '1.3rem' }}>{l.icon}</span>
                <div style={{ flex: 1 }}>
                  <div className="pixel-text" style={{ fontSize: '1.25rem', color: isDone ? '#9de2c8' : '#e0d8ee', lineHeight: 1.2 }}>
                    {l.name}
                  </div>
                  <div className="pixel-header" style={{ fontSize: '0.5rem', color: '#82759c' }}>
                    ZONE: {l.zone}
                  </div>
                </div>
                <span className="pixel-header" style={{ fontSize: '0.65rem', color: isDone ? '#ffd166' : '#655a7a' }}>
                  {isDone ? '✓ FOUND' : '???'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab: [RECORDS] Mini-Game High Scores */}
      {activeTab === 'records' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ background: '#0e0b17', border: '1px solid #3d3450', borderRadius: '6px', padding: '10px' }}>
            <div className="pixel-header" style={{ fontSize: '0.65rem', color: '#9de2c8', marginBottom: '4px' }}>
              ⚽ SOCCER 1v1 MATCH
            </div>
            <div className="pixel-text" style={{ fontSize: '1.35rem', color: '#fff' }}>
              Goals Scored: <strong style={{ color: '#ffd166' }}>{soccerScore}</strong>
            </div>
          </div>

          <div style={{ background: '#0e0b17', border: '1px solid #3d3450', borderRadius: '6px', padding: '10px' }}>
            <div className="pixel-header" style={{ fontSize: '0.65rem', color: '#9de2c8', marginBottom: '4px' }}>
              🚲 BIKE TIME TRIAL
            </div>
            <div className="pixel-text" style={{ fontSize: '1.35rem', color: '#fff' }}>
              Best Lap: <strong style={{ color: '#ffd166' }}>{bikingBestLap > 0 ? `${bikingBestLap.toFixed(1)}s` : 'No record yet'}</strong>
            </div>
          </div>

          <div style={{ background: '#0e0b17', border: '1px solid #3d3450', borderRadius: '6px', padding: '10px' }}>
            <div className="pixel-header" style={{ fontSize: '0.65rem', color: '#9de2c8', marginBottom: '4px' }}>
              🕹️ MANGA ARCADE TRIVIA
            </div>
            <div className="pixel-text" style={{ fontSize: '1.35rem', color: '#fff' }}>
              Highest Lore Streak: <strong style={{ color: '#ffd166' }}>{triviaStreak}</strong>
            </div>
          </div>

          <div style={{ background: '#0e0b17', border: '1px solid #3d3450', borderRadius: '6px', padding: '10px' }}>
            <div className="pixel-header" style={{ fontSize: '0.65rem', color: '#9de2c8', marginBottom: '4px' }}>
              🤫 SECRET CHEAT CODE
            </div>
            <div className="pixel-text" style={{ fontSize: '1.25rem', color: konamiUnlocked ? '#ffd166' : '#776c8e' }}>
              {konamiUnlocked ? '✓ Master Code Unlocked!' : 'Locked: type code in overworld'}
            </div>
          </div>
        </div>
      )}

      {/* Tab: [QUESTS] Side quests */}
      {activeTab === 'quests' && (
        <div className="quest-scroll" style={{ maxHeight: '340px', overflowY: 'auto' }}><QuestList progress={progress} /></div>
      )}
    </div>
  );
}
