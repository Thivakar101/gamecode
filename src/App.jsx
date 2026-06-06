import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// --- CONSTANTS & CONFIG ---
const TOPICS = ['CVC Words', 'Vowel Teams', 'Two Consonants', 'w, x, y Endings', 'Mixed Challenge'];
const WORDS_PER_ROUND = 25;

const getBackSprite = (id) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/back/${id}.gif`;

// simple Web Audio API wrapper
const playSFX = (type) => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'attack') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === 'hurt') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'heal' || type === 'potion') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'crit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(50, ctx.currentTime + 0.5);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } else if (type === 'level') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.setValueAtTime(600, ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(800, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    }
  } catch (e) {
    console.error("Audio failed", e);
  }
};

const SHOP_ITEMS = [
  { id: 4, name: 'Charmander', price: 0 },
  { id: 25, price: 100, name: 'Pikachu' },
  { id: 133, price: 150, name: 'Eevee' },
  { id: 1, price: 200, name: 'Bulbasaur' },
  { id: 7, price: 200, name: 'Squirtle' },
  { id: 94, price: 400, name: 'Gengar' },
  { id: 6, price: 600, name: 'Charizard' },
  { id: 149, price: 1000, name: 'Dragonite' },
  { id: 150, price: 2500, name: 'Mewtwo' }
];

const SPRITES = {
  enemy: {
    'CVC Words': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/76.gif', // Golem
    'Vowel Teams': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/24.gif', // Arbok
    'Two Consonants': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/185.gif', // Sudowoodo
    'w, x, y Endings': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/596.gif', // Galvantula
    'Mixed Challenge': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/94.gif' // Gengar
  }
};

const BATTLE_BGS = {
  'CVC Words': 'url(/bg_cave.png)', // Cave
  'Vowel Teams': 'url(/bg_swamp.png)', // Swamp
  'Two Consonants': 'url(/bg_forest.png)', // Forest
  'w, x, y Endings': 'url(/bg_city.png)', // Cyber / Dark City
  'Mixed Challenge': 'url(/bg_dungeon.png)' // Dungeon
};

const SPELLING_PROBLEMS = [
  // CVC Words (Double)
  { base: "run", suffix: "ing", options: ["running", "runing"], result: "running", topic: "CVC Words", hint: "1 syllable, ends in CVC. Double the consonant!" },
  { base: "hop", suffix: "ed", options: ["hopped", "hoped"], result: "hopped", topic: "CVC Words", hint: "Ends in CVC! Double the p!" },
  { base: "big", suffix: "er", options: ["bigger", "biger"], result: "bigger", topic: "CVC Words", hint: "Ends in CVC! Double the g!" },
  { base: "fit", suffix: "est", options: ["fittest", "fitest"], result: "fittest", topic: "CVC Words", hint: "Ends in CVC! Double the t!" },
  { base: "sit", suffix: "ing", options: ["sitting", "siting"], result: "sitting", topic: "CVC Words", hint: "Ends in CVC! Double the t!" },
  { base: "stop", suffix: "ed", options: ["stopped", "stoped"], result: "stopped", topic: "CVC Words", hint: "Ends in CVC! Double the p!" },
  { base: "bat", suffix: "ed", options: ["batted", "bated"], result: "batted", topic: "CVC Words", hint: "Ends in CVC! Double the t!" },
  { base: "mad", suffix: "er", options: ["madder", "mader"], result: "madder", topic: "CVC Words", hint: "Ends in CVC! Double the d!" },
  { base: "sad", suffix: "est", options: ["saddest", "sadest"], result: "saddest", topic: "CVC Words", hint: "Ends in CVC! Double the d!" },
  { base: "rub", suffix: "ed", options: ["rubbed", "rubed"], result: "rubbed", topic: "CVC Words", hint: "Ends in CVC! Double the b!" },
  { base: "win", suffix: "ing", options: ["winning", "wining"], result: "winning", topic: "CVC Words", hint: "Ends in CVC! Double the n!" },
  { base: "slip", suffix: "ed", options: ["slipped", "sliped"], result: "slipped", topic: "CVC Words", hint: "Ends in CVC! Double the p!" },
  { base: "cut", suffix: "ing", options: ["cutting", "cuting"], result: "cutting", topic: "CVC Words", hint: "Ends in CVC! Double the t!" },
  { base: "get", suffix: "ing", options: ["getting", "geting"], result: "getting", topic: "CVC Words", hint: "Ends in CVC! Double the t!" },

  // Vowel Teams (No Double)
  { base: "rain", suffix: "ing", options: ["raining", "rainning"], result: "raining", topic: "Vowel Teams", hint: "Two vowels together (ai). Do NOT double!" },
  { base: "look", suffix: "ing", options: ["looking", "lookking"], result: "looking", topic: "Vowel Teams", hint: "Two vowels together (oo). Do NOT double!" },
  { base: "wait", suffix: "ed", options: ["waited", "waitted"], result: "waited", topic: "Vowel Teams", hint: "Two vowels together (ai). Do NOT double!" },
  { base: "keep", suffix: "ing", options: ["keeping", "keepping"], result: "keeping", topic: "Vowel Teams", hint: "Two vowels together (ee). Do NOT double!" },
  { base: "boil", suffix: "ing", options: ["boiling", "boilling"], result: "boiling", topic: "Vowel Teams", hint: "Two vowels together (oi). Do NOT double!" },
  { base: "read", suffix: "ing", options: ["reading", "readding"], result: "reading", topic: "Vowel Teams", hint: "Two vowels together (ea). Do NOT double!" },
  { base: "clean", suffix: "ed", options: ["cleaned", "cleanned"], result: "cleaned", topic: "Vowel Teams", hint: "Two vowels together (ea). Do NOT double!" },
  { base: "float", suffix: "ed", options: ["floated", "floatted"], result: "floated", topic: "Vowel Teams", hint: "Two vowels together (oa). Do NOT double!" },

  // Two Consonants (No Double)
  { base: "jump", suffix: "ed", options: ["jumped", "jumpped"], result: "jumped", topic: "Two Consonants", hint: "Ends in two consonants (mp). Do NOT double!" },
  { base: "help", suffix: "er", options: ["helper", "helpper"], result: "helper", topic: "Two Consonants", hint: "Ends in two consonants (lp). Do NOT double!" },
  { base: "fast", suffix: "est", options: ["fastest", "fasttest"], result: "fastest", topic: "Two Consonants", hint: "Ends in two consonants (st). Do NOT double!" },
  { base: "wash", suffix: "ed", options: ["washed", "washhed"], result: "washed", topic: "Two Consonants", hint: "Ends in two consonants (sh). Do NOT double!" },
  { base: "bump", suffix: "ed", options: ["bumped", "bumpped"], result: "bumped", topic: "Two Consonants", hint: "Ends in two consonants (mp). Do NOT double!" },
  { base: "sing", suffix: "ing", options: ["singing", "singging"], result: "singing", topic: "Two Consonants", hint: "Ends in two consonants (ng). Do NOT double!" },
  { base: "hunt", suffix: "ed", options: ["hunted", "huntted"], result: "hunted", topic: "Two Consonants", hint: "Ends in two consonants (nt). Do NOT double!" },

  // w, x, y Endings (No Double)
  { base: "play", suffix: "ed", options: ["played", "playyed"], result: "played", topic: "w, x, y Endings", hint: "Words ending in y do NOT double!" },
  { base: "snow", suffix: "ing", options: ["snowing", "snowwing"], result: "snowing", topic: "w, x, y Endings", hint: "Words ending in w do NOT double!" },
  { base: "fix", suffix: "es", options: ["fixes", "fixxes"], result: "fixes", topic: "w, x, y Endings", hint: "Words ending in x do NOT double!" },
  { base: "box", suffix: "er", options: ["boxer", "boxxer"], result: "boxer", topic: "w, x, y Endings", hint: "Words ending in x do NOT double!" },
  { base: "mix", suffix: "ed", options: ["mixed", "mixxed"], result: "mixed", topic: "w, x, y Endings", hint: "Words ending in x do NOT double!" },
  { base: "draw", suffix: "ing", options: ["drawing", "drawwing"], result: "drawing", topic: "w, x, y Endings", hint: "Words ending in w do NOT double!" },
  { base: "stay", suffix: "ed", options: ["stayed", "stayyed"], result: "stayed", topic: "w, x, y Endings", hint: "Words ending in y do NOT double!" },
];

// --- MAIN COMPONENT ---
export default function App() {
  const [gameState, setGameState] = useState('TITLE'); // TITLE, LOADING, BATTLE, VICTORY, GAME_OVER
  
  // Settings
  const [topic, setTopic] = useState('CVC Words');
  
  // Admin State
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminError, setAdminError] = useState('');
  
  // Leaderboard State
  const [leaderboard, setLeaderboard] = useState(() => {
    try { return JSON.parse(localStorage.getItem('spellq_leaderboard')) || []; }
    catch(e) { return []; }
  });

  const saveScore = (finalPlayer) => {
    if (finalPlayer.problemsSolved === 0) return;
    const newEntry = {
      id: Date.now(),
      date: new Date().toLocaleDateString(),
      solved: finalPlayer.problemsSolved,
      xp: finalPlayer.xp,
      maxStreak: finalPlayer.maxStreak || finalPlayer.streak || 0
    };
    const updated = [...leaderboard, newEntry].sort((a,b) => b.xp - a.xp).slice(0, 10);
    setLeaderboard(updated);
    localStorage.setItem('spellq_leaderboard', JSON.stringify(updated));
  };
  
  // Player State
  const [player, setPlayer] = useState({
    level: 1, xp: 0, maxHp: 100, hp: 100, streak: 0, maxStreak: 0, problemsSolved: 0, gold: 0, potions: 3,
    unlockedSprites: [getBackSprite(4)],
    equippedSprite: getBackSprite(4)
  });
  
  // Enemy State
  const [enemy, setEnemy] = useState({
    name: 'Monster', maxHp: 100, hp: 100, topic: 'CVC Words'
  });

  // Problem & Progress
  const [problem, setProblem] = useState(null);
  const [wordsSolvedInRound, setWordsSolvedInRound] = useState(0);
  const [currentOptions, setCurrentOptions] = useState([]);
  const [timer, setTimer] = useState(10 * 60); // 10 minutes per battle
  const [hint, setHint] = useState(null);
  
  // Battle Visuals
  const [logs, setLogs] = useState([]);
  const [playerAnim, setPlayerAnim] = useState('');
  const [enemyAnim, setEnemyAnim] = useState('');
  const [screenShake, setScreenShake] = useState('');
  const [damageNumbers, setDamageNumbers] = useState([]); // {id, val, isPlayer, crit}
  
  const timerRef = useRef(null);
  const logEndRef = useRef(null);

  // Auto-scroll logs
  useEffect(() => {
    if (logEndRef.current) logEndRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Update options when problem changes
  useEffect(() => {
    if (problem && problem.options) {
      setCurrentOptions([...problem.options].sort(() => Math.random() - 0.5));
    }
  }, [problem]);

  // Timer logic
  useEffect(() => {
    if (gameState === 'BATTLE' && timer > 0) {
      timerRef.current = setInterval(() => {
        setTimer(t => {
          if (t <= 1) {
            handleTimeout();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [gameState, timer]);

  const addLog = (text, type = 'system') => {
    setLogs(prev => [...prev.slice(-49), { id: Date.now() + Math.random(), text, type }]);
  };

  const spawnDamageNumber = (val, isPlayer, crit = false, heal = false) => {
    const id = Date.now() + Math.random();
    setDamageNumbers(prev => [...prev, { id, val, isPlayer, crit, heal }]);
    setTimeout(() => {
      setDamageNumbers(prev => prev.filter(d => d.id !== id));
    }, 1000);
  };

  const handleTimeout = () => {
    clearInterval(timerRef.current);
    addLog(`Time expired! The ${enemy.name} strikes!`, 'enemy');
    setPlayerAnim('anim-hurt');
    setEnemyAnim('anim-enemy-attack');
    spawnDamageNumber(30, true);
    playSFX('hurt');
    setScreenShake('anim-screen-shake');
    
    setPlayer(p => {
      const newHp = Math.max(0, p.hp - 30);
      if (newHp === 0) {
        saveScore(p);
        setTimeout(() => setGameState('GAME_OVER'), 1000);
      }
      return { ...p, hp: newHp, streak: 0 };
    });
    
    setTimeout(() => {
      setPlayerAnim('');
      setEnemyAnim('');
      setScreenShake('');
    }, 500);
  };

  const fetchRandomProblem = () => {
    let availableProbs = SPELLING_PROBLEMS;
    if (topic !== 'Mixed Challenge') {
      availableProbs = availableProbs.filter(p => p.topic === topic);
    }
    return availableProbs.length > 0 ? availableProbs[Math.floor(Math.random() * availableProbs.length)] : SPELLING_PROBLEMS[0];
  };

  const startGame = () => {
    setGameState('LOADING');
    
    setTimeout(() => {
        setProblem(fetchRandomProblem());
        setGameState('BATTLE');
        setLogs([]);
        setWordsSolvedInRound(0);
        addLog(`A wild ${topic} Monster appeared! (Defeat it by answering ${WORDS_PER_ROUND} words)`, 'system');
        
        const isBoss = (player.problemsSolved + 1) % 5 === 0;
        const enemyMaxHp = 100;
        setEnemy({
          name: isBoss ? `Boss ${topic} Lord` : `${topic} Minion`,
          maxHp: enemyMaxHp,
          hp: enemyMaxHp,
          topic: topic,
          isBoss
        });
        
        setTimer(10 * 60); // 10 minutes
        setHint(null);
    }, 800);
  };

  const handleHint = () => {
    if (!problem) return;
    addLog("You channel your energy to reveal a vision...", 'system');
    setEnemy(e => {
      const regenerated = Math.min(e.maxHp, e.hp + 5);
      spawnDamageNumber(5, false, false, true);
      playSFX('heal');
      addLog(`The monster regenerates 5 HP!`, 'enemy');
      return { ...e, hp: regenerated };
    });
    
    setHint(problem.hint || "Trust your spelling instincts!");
  };

  const submitAnswer = (selectedOption) => {
    if (!problem || enemy.hp <= 0) return;
    
    setPlayerAnim('anim-player-attack');
    addLog(`You cast the word: ${selectedOption}!`, 'system');
    
    const isCorrect = selectedOption === problem.result;

    if (isCorrect) {
      setTimeout(() => {
        setPlayerAnim('');
        const comboMult = 1 + (player.streak * 0.1); 
        // We want 25 words to kill the enemy. Base maxHp is 100.
        // Each correct word deals 100 / 25 = 4 damage.
        let dmg = Math.ceil((enemy.maxHp / WORDS_PER_ROUND) * comboMult);
        if (comboMult > 1) addLog(`STREAK COMBO!`, 'crit');

        setEnemyAnim('anim-hurt');
        spawnDamageNumber(dmg, false, true);
        addLog("CRITICAL HIT! Your spelling is flawless!", 'crit');
        playSFX('crit');
        
        setWordsSolvedInRound(prev => {
          const nextVal = prev + 1;
          
          setEnemy(e => {
            // Force 0 HP if this is the final word, to avoid rounding issues
            const newHp = nextVal >= WORDS_PER_ROUND ? 0 : Math.max(0, e.hp - dmg);
            
            if (newHp === 0) {
              handleVictory(50 * WORDS_PER_ROUND); // Big XP reward for finishing a round
            } else {
              setProblem(fetchRandomProblem());
              setHint(null);
            }
            return { ...e, hp: newHp };
          });
          
          return nextVal;
        });

        setTimeout(() => setEnemyAnim(''), 500);
      }, 500); // Wait for cast animation
    } else {
      setTimeout(() => {
        setPlayerAnim('');
        setEnemyAnim('anim-enemy-attack');
        setTimeout(() => setPlayerAnim('anim-hurt'), 200);
        const dmg = 15;
        spawnDamageNumber(dmg, true);
        playSFX('hurt');
        setScreenShake('anim-screen-shake');
        addLog(`Incorrect! The correct word is ${problem.result}.`, 'enemy');
        addLog(`${enemy.name} counterattacks for ${dmg} damage!`, 'enemy');
        
        // Reset streak, and move to next problem anyway so they don't get stuck
        setPlayer(p => {
          const newHp = Math.max(0, p.hp - dmg);
          if (newHp === 0) {
            saveScore(p);
            setTimeout(() => setGameState('GAME_OVER'), 1000);
          }
          return { ...p, hp: newHp, streak: 0 };
        });

        setProblem(fetchRandomProblem());
        setHint(null);
        
        setTimeout(() => {
          setEnemyAnim('');
          setPlayerAnim('');
          setScreenShake('');
        }, 600);
      }, 500);
    }
  };

  const handleVictory = (baseXp) => {
    clearInterval(timerRef.current);
    addLog("Victory! The enemy disintegrates.", 'system');
    
    const isFlawless = player.hp === player.maxHp;
    const flawlessBonus = isFlawless ? 2.0 : 1.0;
    const streakBonus = 1 + (player.streak * 0.1);

    const xpGained = Math.floor(baseXp * flawlessBonus * streakBonus);
    const goldGained = Math.floor(xpGained / 10);
    
    if (isFlawless) addLog(`FLAWLESS VICTORY! Double XP/Gold!`, 'crit');
    if (player.streak > 0) addLog(`STREAK BONUS: x${streakBonus.toFixed(1)} Rewards!`, 'crit');
    
    setPlayer(p => {
      let newXp = p.xp + xpGained;
      let newLevel = p.level;
      let newMaxHp = p.maxHp;
      let newHp = Math.min(newMaxHp, p.hp + 50); 
      
      const xpNeeded = newLevel * 200;
      if (newXp >= xpNeeded) {
        newLevel++;
        newXp -= xpNeeded;
        newMaxHp += 20;
        newHp = newMaxHp; 
        playSFX('level');
        addLog(`Level Up! You are now Level ${newLevel}!`, 'crit');
      }
      return { ...p, level: newLevel, xp: newXp, maxHp: newMaxHp, hp: newHp, streak: p.streak + 1, maxStreak: Math.max(p.maxStreak || 0, p.streak + 1), problemsSolved: p.problemsSolved + 1, gold: (p.gold || 0) + goldGained };
    });
    
    setTimeout(() => {
      playSFX('heal');
      setGameState('VICTORY')
    }, 1500);
  };

  const restart = () => {
    setPlayer(p => ({ ...p, level: 1, xp: 0, maxHp: 100, hp: 100, streak: 0, maxStreak: 0, problemsSolved: 0, potions: 3 }));
    setGameState('TITLE');
  };

  const formatTime = (s) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2, '0')}`;

  const getPlayerSprite = () => player.equippedSprite || getBackSprite(4);
  const getEnemySprite = () => SPRITES.enemy[enemy.topic] || SPRITES.enemy['Mixed Challenge'];

  if (gameState === 'TITLE') {
    return (
      <div className="title-screen font-pixel">
        <h1>SPELLING QUEST</h1>
        <div className="form-panel" style={{ width: '450px' }}>
          <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--code-gray)', marginBottom: '1rem', lineHeight: '1.5' }}>
            Battle Monsters by mastering the Consonant Doubling Rule!
          </p>
          <div style={{ textAlign: 'center', color: 'var(--accent)', marginBottom: '1rem' }}>
            🪙 Gold: {player.gold || 0}
          </div>
          <div className="label-group">
            <label>TOPIC</label>
            <select value={topic} onChange={e => setTopic(e.target.value)}>
              {TOPICS.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <button className="btn-start font-pixel" onClick={startGame}>START BATTLE</button>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
            <button className="btn-start font-pixel" style={{ background: 'var(--purple-glow)', flexGrow: 1 }} onClick={() => setGameState('STORE')}>POKéMART</button>
            <button className="btn-start font-pixel" style={{ background: '#e07a5f', flexGrow: 1 }} onClick={() => setGameState('LEADERBOARD')}>RANKINGS</button>
          </div>
          <button className="btn-start font-pixel" style={{ background: '#333', marginTop: '0.5rem', fontSize: '0.6rem', padding: '0.5rem', alignSelf: 'center', width: 'auto' }} onClick={() => setGameState('ADMIN')}>ADMIN LOGIN</button>
        </div>
      </div>
    );
  }

  if (gameState === 'ADMIN') {
    return (
      <div className="title-screen font-pixel">
        <h1 style={{ fontSize: '2.5rem' }}>SYSTEM OVERRIDE</h1>
        <div className="form-panel" style={{ width: '400px' }}>
          {adminError && <p style={{ color: 'var(--hp-red)', fontSize: '0.8rem', textAlign: 'center' }}>{adminError}</p>}
          <div className="label-group">
            <label>USERNAME</label>
            <input type="text" value={adminUser} onChange={e => setAdminUser(e.target.value)} />
          </div>
          <div className="label-group">
            <label>PASSWORD</label>
            <input type="password" value={adminPass} onChange={e => setAdminPass(e.target.value)} />
          </div>
          <button className="btn-start font-pixel" style={{ background: 'var(--hp-red)' }} onClick={() => {
            if (adminUser === 'admin' && adminPass === 'admin') {
              setPlayer(p => ({ ...p, gold: 9999999 }));
              setGameState('TITLE');
              setAdminUser('');
              setAdminPass('');
              setAdminError('');
            } else {
              setAdminError('ACCESS DENIED: INTRUDER LOGGED');
            }
          }}>BYPASS PROTOCOL</button>
          <button className="btn-start font-pixel" style={{ background: '#555' }} onClick={() => {
            setGameState('TITLE');
            setAdminError('');
          }}>CANCEL</button>
        </div>
      </div>
    );
  }

  if (gameState === 'LEADERBOARD') {
    return (
      <div className="title-screen font-pixel" style={{ padding: '2rem', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '2rem', color: '#e07a5f', textShadow: '4px 4px 0 #333' }}>HALL OF FAME</h1>
        <div style={{ width: '700px', background: 'rgba(0,0,0,0.8)', border: '4px solid white', padding: '2rem', borderRadius: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #555', paddingBottom: '1rem', marginBottom: '1rem', color: 'var(--accent)', fontSize: '1.2rem' }}>
            <span style={{ width: '10%' }}>#</span>
            <span style={{ width: '25%' }}>DATE</span>
            <span style={{ width: '15%', textAlign: 'center' }}>ROUNDS</span>
            <span style={{ width: '25%', textAlign: 'center' }}>XP</span>
            <span style={{ width: '25%', textAlign: 'right' }}>BEST STREAK</span>
          </div>
          {leaderboard.length === 0 ? <p style={{textAlign: 'center', marginTop: '2rem'}}>No records established. Enter the fray!</p> : 
            leaderboard.map((entry, idx) => (
              <div key={entry.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.8rem 0', color: idx === 0 ? 'var(--accent)' : 'white', borderBottom: '1px solid #333' }}>
                <span style={{ width: '10%' }}>{idx + 1}</span>
                <span style={{ width: '25%', fontSize: '0.8rem' }}>{entry.date}</span>
                <span style={{ width: '15%', textAlign: 'center' }}>{entry.solved}</span>
                <span style={{ width: '25%', textAlign: 'center' }}>{entry.xp}</span>
                <span style={{ width: '25%', textAlign: 'right' }}>{entry.maxStreak} 🔥</span>
              </div>
            ))
          }
        </div>
        <button className="btn-start font-pixel" style={{ marginTop: '2rem' }} onClick={() => setGameState('TITLE')}>BACK TO MENU</button>
      </div>
    );
  }

  if (gameState === 'STORE') {
    return (
      <div className="title-screen font-pixel" style={{ padding: '2rem', height: '100vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}>POKéMART</h1>
        <div style={{ color: 'var(--accent)', marginBottom: '2rem', fontSize: '1.5rem' }}>🪙 Gold: {player.gold || 0}</div>
        
        {/* Potions Shop */}
        <div style={{ background: 'rgba(0,0,0,0.8)', border: '4px solid #fca311', padding: '1rem', borderRadius: '8px', marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '400px' }}>
             <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span style={{ fontSize: '2rem' }}>🧪</span>
                <div>
                   <h3 style={{ fontSize: '0.8rem', color: 'white' }}>HP Potion (Heals 40)</h3>
                   <div style={{ color: 'var(--accent)', fontSize: '0.8rem', marginTop: '0.5rem' }}>50 Gold</div>
                </div>
             </div>
             <div>
                <span style={{ color: 'white', marginRight: '1rem', fontSize: '0.8rem' }}>Owned: {player.potions}</span>
                <button 
                  disabled={player.gold < 50}
                  onClick={() => {
                     setPlayer(p => ({ ...p, gold: p.gold - 50, potions: p.potions + 1 }));
                     playSFX('heal');
                  }}
                  style={{ background: player.gold >= 50 ? 'var(--hp-green)' : '#555', color: 'white', border: '2px solid white', padding: '0.5rem', cursor: player.gold >= 50 ? 'pointer' : 'not-allowed', fontFamily: 'inherit' }}>
                  BUY
                </button>
             </div>
        </div>

        <div className="store-grid" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '800px' }}>
          {SHOP_ITEMS.map(item => {
            const spriteUrl = getBackSprite(item.id);
            const isUnlocked = player.unlockedSprites.includes(spriteUrl);
            const isEquipped = player.equippedSprite === spriteUrl;
            
            return (
              <div key={item.id} className="store-item" style={{ background: 'rgba(0,0,0,0.8)', border: '2px solid white', padding: '1rem', borderRadius: '8px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', width: '200px' }}>
                <img src={spriteUrl} alt={item.name} style={{ height: '80px', imageRendering: 'pixelated', marginBottom: '1rem' }} />
                <h3 style={{ fontSize: '0.8rem', marginBottom: '0.5rem', color: isUnlocked ? 'white' : 'var(--code-gray)' }}>{item.name}</h3>
                {!isUnlocked && <div style={{ color: 'var(--accent)', marginBottom: '1rem', fontSize: '0.8rem' }}>{item.price} Gold</div>}
                
                {isEquipped ? (
                  <button disabled style={{ background: 'var(--hp-green)', color: 'white', border: '2px solid white', padding: '0.5rem', width: '100%', cursor: 'not-allowed', opacity: 0.8, fontFamily: 'inherit' }}>EQUIPPED</button>
                ) : isUnlocked ? (
                  <button onClick={() => setPlayer(p => ({...p, equippedSprite: spriteUrl}))} style={{ background: '#333', color: 'white', border: '2px solid white', padding: '0.5rem', width: '100%', cursor: 'pointer', fontFamily: 'inherit' }}>EQUIP</button>
                ) : (
                  <button 
                    disabled={player.gold < item.price}
                    onClick={() => {
                      setPlayer(p => ({
                        ...p, 
                        gold: p.gold - item.price, 
                        unlockedSprites: [...p.unlockedSprites, spriteUrl],
                        equippedSprite: spriteUrl
                      }))
                    }} 
                    style={{ background: player.gold >= item.price ? 'var(--purple-glow)' : '#555', color: 'white', border: '2px solid white', padding: '0.5rem', width: '100%', cursor: player.gold >= item.price ? 'pointer' : 'not-allowed', fontFamily: 'inherit' }}>
                    BUY
                  </button>
                )}
              </div>
            )
          })}
        </div>
        
        <button className="btn-start font-pixel" style={{ marginTop: '2rem' }} onClick={() => setGameState('TITLE')}>EXIT STORE</button>
      </div>
    );
  }

  if (gameState === 'LOADING') {
    return (
      <div className="title-screen font-pixel">
        <h2 style={{ color: 'white' }}>Summoning the Enemy...</h2>
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="game-container">
      {/* LEFT: SPELLING ARENA */}
      <div className="code-arena font-pixel">
        <div className="problem-header" style={{ marginBottom: '2rem' }}>
          <div className="problem-title" style={{ fontSize: '1.5rem', color: 'var(--accent)' }}>
            <span>Spell the Word!</span>
            <span className="level-badge" style={{ marginLeft: '1rem', background: '#333', color: 'white', padding: '0.5rem', borderRadius: '4px' }}>
              Word {wordsSolvedInRound + 1} of {WORDS_PER_ROUND}
            </span>
          </div>
          <div className="level-badge" style={{ color: 'var(--code-gray)', marginTop: '0.5rem' }}>Topic: {problem?.topic}</div>
        </div>
        
        <div className="problem-description" style={{ fontSize: '1.2rem', textAlign: 'center', background: '#111', padding: '2rem', borderRadius: '8px', border: '2px dashed #444', marginBottom: '2rem' }}>
          <div style={{ fontSize: '1rem', color: '#aaa', marginBottom: '1rem' }}>Base Word + Suffix</div>
          <div style={{ fontSize: '3rem', fontWeight: 'bold', color: 'white' }}>
            {problem?.base} <span style={{ color: 'var(--hp-green)' }}>+ {problem?.suffix}</span>
          </div>
        </div>
        
        <div className="monaco-editor-wrapper" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2rem' }}>
          <div style={{ fontSize: '1rem', marginBottom: '1rem', color: '#ccc' }}>Select the correct spelling to attack:</div>
          
          <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center', marginTop: '1rem', flexWrap: 'wrap' }}>
            {currentOptions.map(opt => (
               <button 
                  key={opt}
                  onClick={() => submitAnswer(opt)}
                  disabled={enemy.hp <= 0}
                  style={{
                    fontSize: '2rem',
                    padding: '1rem 2rem',
                    background: '#222',
                    color: 'var(--accent)',
                    border: '3px solid #555',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    transition: 'all 0.2s',
                    minWidth: '200px'
                  }}
                  onMouseOver={(e) => e.target.style.background = '#444'}
                  onMouseOut={(e) => e.target.style.background = '#222'}
               >
                 {opt}
               </button>
            ))}
          </div>
          
          <div className={`timer-display font-pixel ${timer <= 60 ? 'timer-running-out' : ''}`} style={{ position: 'relative', marginTop: '3rem', right: 'auto', bottom: 'auto' }}>
            {formatTime(timer)}
          </div>
          
          {hint && (
            <div className="hint-panel" style={{ width: '100%', marginTop: '2rem' }}>
              <span style={{fontWeight: 'bold', color: 'var(--purple-glow)'}}> Teacher's Hint:</span>
              <p style={{ marginTop: '0.5rem' }}>{hint}</p>
            </div>
          )}
        </div>
        
        <div className="action-bar font-pixel">
          <button className="btn-action btn-hint" onClick={handleHint} disabled={!problem || enemy.hp <= 0}>? HINT</button>
          
          <button className="btn-action btn-run" style={{ background: 'var(--hp-green)', display: 'flex', alignItems: 'center', gap: '0.5rem' }} 
            disabled={!problem || enemy.hp <= 0 || player.potions <= 0}
            onClick={() => {
               if (player.potions > 0) {
                  playSFX('potion');
                  setPlayerAnim('anim-potion');
                  setPlayer(p => ({ ...p, potions: p.potions - 1, hp: Math.min(p.maxHp, p.hp + 40) }));
                  spawnDamageNumber(40, true, false, true);
                  addLog("You guzzled a Potion and recovered 40 HP!", "heal");
                  setTimeout(() => setPlayerAnim(''), 1000);
               }
            }}
          >
            🧪 DRINK ({player.potions})
          </button>
        </div>
      </div>

      {/* RIGHT: RPG WORLD */}
      <div className={`rpg-world font-pixel ${screenShake}`} style={{ backgroundImage: BATTLE_BGS[enemy.topic] || BATTLE_BGS['CVC Words'] }}>
        <div className="hud-top">
          <div className="player-info">
            <span style={{color: 'white'}}>HERO {player.streak >= 3 && '🔥'.repeat(Math.min(3, Math.floor(player.streak/3)))}</span>
            <span className="level-badge">LVL {player.level} | XP: {player.xp}/{player.level*200} | 🪙 {player.gold || 0}</span>
            <div className="hp-bar-container">
              <div className="hp-bar-fill" style={{ width: `${(player.hp / player.maxHp) * 100}%` }}></div>
              <span className="hp-text">{Math.floor(player.hp)}/{player.maxHp}</span>
            </div>
          </div>
          
          <div className="enemy-info" style={{ alignItems: 'flex-end', textAlign: 'right' }}>
            <span style={{color: enemy.isBoss ? 'var(--hp-red)' : 'white'}}>{enemy.name}</span>
            <span className="level-badge" style={{color: '#888'}}>Enemy</span>
            <div className="hp-bar-container">
              <div className="hp-bar-fill" style={{ width: `${(enemy.hp / enemy.maxHp) * 100}%`, background: 'var(--hp-red)' }}></div>
              <span className="hp-text">{Math.floor(enemy.hp)}/{enemy.maxHp}</span>
            </div>
          </div>
        </div>

        <div className="battle-scene">
          {damageNumbers.map(d => (
            <div key={d.id} 
              className={`damage-number ${d.crit ? 'damage-crit' : ''} ${d.isPlayer ? 'damage-player' : ''} ${d.heal ? 'damage-heal' : ''}`}
              style={{ left: d.isPlayer ? '20%' : '70%', top: '30%' }}>
              {d.heal ? '+' : '-'}{d.val}
            </div>
          ))}

          <div className={`sprite player-sprite ${playerAnim}`}>
            <img src={getPlayerSprite()} alt="Player" className="pixel-sprite" />
          </div>
          <div className={`sprite enemy-sprite ${enemyAnim}`} style={{ transform: enemy.isBoss ? 'scale(1.5)' : 'none' }}>
            <img src={getEnemySprite()} alt="Enemy" className="pixel-sprite" />
          </div>
        </div>

        <div className="battle-log">
          {logs.map(log => (
            <div key={log.id} className={`log-entry log-${log.type}`}>
              {'>'} {log.text}
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>

      {/* OVERLAYS */}
      {gameState === 'VICTORY' && (
        <div className="overlay font-pixel">
          <h2>VICTORY!</h2>
          <p>The {enemy.name} has been defeated.</p>
          <button onClick={startGame}>NEXT BATTLE</button>
        </div>
      )}
      
      {gameState === 'GAME_OVER' && (
        <div className="overlay font-pixel">
          <h2 style={{color: 'var(--hp-red)'}}>GAME OVER</h2>
          <p>You succumbed to the spelling errors...</p>
          <button onClick={restart}>RESTART QUEST</button>
        </div>
      )}
    </div>
  );
}
