import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// --- CONSTANTS & CONFIG ---
const DIFFICULTIES = {
  Easy: { time: 5 * 60, xpMult: 1 },
  Medium: { time: 10 * 60, xpMult: 2 },
  Hard: { time: 15 * 60, xpMult: 3 },
  Insane: { time: 3 * 60, xpMult: 5 }
};

const TOPICS = ['Arrays', 'Strings', 'Trees', 'Graphs', 'Dynamic Programming'];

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
    'Arrays': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/76.gif', // Golem
    'Strings': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/24.gif', // Arbok
    'Trees': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/185.gif', // Sudowoodo
    'Graphs': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/596.gif', // Galvantula
    'Dynamic Programming': 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/94.gif' // Gengar
  }
};

const BATTLE_BGS = {
  'Arrays': 'url(/bg_cave.png)', // Cave
  'Strings': 'url(/bg_swamp.png)', // Swamp
  'Trees': 'url(/bg_forest.png)', // Forest
  'Graphs': 'url(/bg_city.png)', // Cyber / Dark City
  'Dynamic Programming': 'url(/bg_dungeon.png)' // Dungeon
};

const LEETCODE_PROBLEMS = [
  // Arrays
  { title: "Two Sum", difficulty: "Easy", topic: "Arrays", description: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.", examples: ["Input: nums = [2,7,11,15], target = 9 -> Output: [0,1]"], constraints: ["2 <= nums.length <= 10^4", "-10^9 <= nums[i] <= 10^9"], hint: "Try using a hash map to store the elements you've seen so far to achieve O(N) time complexity." },
  { title: "Container With Most Water", difficulty: "Medium", topic: "Arrays", description: "You are given an integer array height of length n. There are n vertical lines drawn such that the two endpoints of the ith line are (i, 0) and (i, height[i]). Find two lines that together with the x-axis form a container, such that the container contains the most water.", examples: ["Input: height = [1,8,6,2,5,4,8,3,7] -> Output: 49"], constraints: ["n == height.length", "2 <= n <= 10^5"], hint: "Use two pointers, starting from both ends of the array, and move the pointer pointing to the shorter line inward." },
  { title: "First Missing Positive", difficulty: "Hard", topic: "Arrays", description: "Given an unsorted integer array nums, return the smallest missing positive integer. You must implement an algorithm that runs in O(n) time and uses O(1) auxiliary space.", examples: ["Input: nums = [1,2,0] -> Output: 3", "Input: nums = [3,4,-1,1] -> Output: 2"], constraints: ["1 <= nums.length <= 10^5"], hint: "Try to place each number in its correct index (i.e., put 1 at index 0, 2 at index 1, ...). Basically cycle sort." },
  
  // Strings
  { title: "Valid Palindrome", difficulty: "Easy", topic: "Strings", description: "A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.", examples: ["Input: s = 'A man, a plan, a canal: Panama' -> Output: true"], constraints: ["1 <= s.length <= 2 * 10^5"], hint: "Use two pointers from both ends of the string and compare alphanumeric characters." },
  { title: "Longest Substring Without Repeating Characters", difficulty: "Medium", topic: "Strings", description: "Given a string s, find the length of the longest substring without repeating characters.", examples: ["Input: s = 'abcabcbb' -> Output: 3"], constraints: ["0 <= s.length <= 5 * 10^4"], hint: "Use a sliding window approach with a set or a map to track character indices." },
  { title: "Minimum Window Substring", difficulty: "Hard", topic: "Strings", description: "Given two strings s and t of lengths m and n respectively, return the minimum window substring of s such that every character in t (including duplicates) is included in the window.", examples: ["Input: s = 'ADOBECODEBANC', t = 'ABC' -> Output: 'BANC'"], constraints: ["m == s.length", "n == t.length"], hint: "Use a sliding window. Expand right to find a valid window, then contract left to minimize it." },

  // Trees
  { title: "Maximum Depth of Binary Tree", difficulty: "Easy", topic: "Trees", description: "Given the root of a binary tree, return its maximum depth. A binary tree's maximum depth is the number of nodes along the longest path from the root node down to the farthest leaf node.", examples: ["Input: root = [3,9,20,null,null,15,7] -> Output: 3"], constraints: ["The number of nodes in the tree is in the range [0, 10^4]."], hint: "Can be solved easily using recursion: max(depth(left), depth(right)) + 1." },
  { title: "Binary Tree Level Order Traversal", difficulty: "Medium", topic: "Trees", description: "Given the root of a binary tree, return the level order traversal of its nodes' values. (i.e., from left to right, level by level).", examples: ["Input: root = [3,9,20,null,null,15,7] -> Output: [[3],[9,20],[15,7]]"], constraints: ["The number of nodes in the tree is in the range [0, 2000]."], hint: "Use a queue to perform Breadth-First Search (BFS)." },
  { title: "Serialize and Deserialize Binary Tree", difficulty: "Hard", topic: "Trees", description: "Design an algorithm to serialize and deserialize a binary tree. There is no restriction on how your serialization/deserialization algorithm should work.", examples: ["Input: root = [1,2,3,null,null,4,5] -> Output: [1,2,3,null,null,4,5]"], constraints: ["The number of nodes in the tree is in the range [0, 10^4]."], hint: "Pre-order traversal is often a good way to serialize a tree into a space-separated string." },

  // Graphs
  { title: "Find Center of Star Graph", difficulty: "Easy", topic: "Graphs", description: "There is an undirected star graph consisting of n nodes labeled from 1 to n. A star graph is a graph where there is one center node and exactly n - 1 edges that connect the center node with every other node.", examples: ["Input: edges = [[1,2],[2,3],[4,2]] -> Output: 2"], constraints: ["3 <= n <= 10^5"], hint: "The center node must appear in every edge. Just check the first two edges!" },
  { title: "Number of Islands", difficulty: "Medium", topic: "Graphs", description: "Given an m x n 2D binary grid grid which represents a map of '1's (land) and '0's (water), return the number of islands. An island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.", examples: ["Input: grid = [\n  ['1','1','0','0','0'],\n  ['1','1','0','0','0'],\n  ['0','0','1','0','0'],\n  ['0','0','0','1','1']\n] -> Output: 3"], constraints: ["m == grid.length", "n == grid[i].length"], hint: "Iterate through the grid. When you find a '1', increment the island count and use DFS/BFS to sink the entire island (turn adjacent '1's to '0's)." },
  { title: "Word Ladder", difficulty: "Hard", topic: "Graphs", description: "A transformation sequence from word beginWord to word endWord using a dictionary wordList is a sequence of words beginWord -> s1 -> s2 -> ... -> sk such that every adjacent pair of words differs by a single letter. Return the number of words in the shortest transformation sequence.", examples: ["Input: beginWord = 'hit', endWord = 'cog', wordList = ['hot','dot','dog','lot','log','cog'] -> Output: 5"], constraints: ["1 <= beginWord.length <= 10"], hint: "Use Breadth-First Search (BFS) to find the shortest path. Generate all possible next words by changing one letter." },

  // Dynamic Programming
  { title: "Climbing Stairs", difficulty: "Easy", topic: "Dynamic Programming", description: "You are climbing a staircase. It takes n steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?", examples: ["Input: n = 3 -> Output: 3 (1+1+1, 1+2, 2+1)"], constraints: ["1 <= n <= 45"], hint: "This is essentially the Fibonacci sequence. f(n) = f(n-1) + f(n-2)." },
  { title: "Coin Change", difficulty: "Medium", topic: "Dynamic Programming", description: "You are given an integer array coins representing coins of different denominations and an integer amount representing a total amount of money. Return the fewest number of coins that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return -1.", examples: ["Input: coins = [1,2,5], amount = 11 -> Output: 3 (5+5+1)"], constraints: ["1 <= coins.length <= 12", "0 <= amount <= 10^4"], hint: "Use an array dp of size amount + 1, where dp[i] is the min coins needed for amount i." },
  { title: "Regular Expression Matching", difficulty: "Hard", topic: "Dynamic Programming", description: "Given an input string s and a pattern p, implement regular expression matching with support for '.' and '*' where: '.' Matches any single character. '*' Matches zero or more of the preceding element.", examples: ["Input: s = 'ab', p = '.*' -> Output: true"], constraints: ["1 <= s.length <= 20", "1 <= p.length <= 20"], hint: "Use a 2D dp array where dp[i][j] is true if s[0..i) matches p[0..j)." }
];

const LANGUAGE_TEMPLATES = {
  Python: "def solve():\n    # Your code here\n    pass",
  JavaScript: "function solve() {\n    // Your code here\n}",
  "C++": "class Solution {\npublic:\n    void solve() {\n        // Your code here\n    }\n};",
  Java: "class Solution {\n    public void solve() {\n        // Your code here\n    }\n}"
};

// --- MAIN COMPONENT ---
export default function App() {
  const [gameState, setGameState] = useState('TITLE'); // TITLE, LOADING, BATTLE, VICTORY, GAME_OVER
  
  // Settings
  const [topic, setTopic] = useState('Arrays');
  const [difficulty, setDifficulty] = useState('Easy');
  
  // Admin State
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminError, setAdminError] = useState('');
  
  // Leaderboard State
  const [leaderboard, setLeaderboard] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cq_leaderboard')) || []; }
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
    localStorage.setItem('cq_leaderboard', JSON.stringify(updated));
  };
  
  // Player State
  const [player, setPlayer] = useState({
    level: 1, xp: 0, maxHp: 100, hp: 100, streak: 0, maxStreak: 0, problemsSolved: 0, gold: 0, potions: 3,
    unlockedSprites: [getBackSprite(4)],
    equippedSprite: getBackSprite(4)
  });
  
  // Enemy State
  const [enemy, setEnemy] = useState({
    name: 'Monster', maxHp: 100, hp: 100, topic: 'Arrays'
  });

  // Problem & Code
  const [problem, setProblem] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('JavaScript');
  const [timer, setTimer] = useState(DIFFICULTIES['Easy'].time);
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

  // Handle changing language cleanly resets template
  useEffect(() => {
     if (gameState === 'BATTLE' && code.split('\n').length <= 5) {
        setCode(LANGUAGE_TEMPLATES[language] || "");
     }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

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

  const startGame = () => {
    setGameState('LOADING');
    
    // Pick a problem from the statically defined Leetcode set based on topic & difficulty
    const availableProbs = LEETCODE_PROBLEMS.filter(p => p.topic === topic && p.difficulty === difficulty);
    const probData = availableProbs.length > 0 ? availableProbs[Math.floor(Math.random() * availableProbs.length)] : LEETCODE_PROBLEMS[0];
    
    setTimeout(() => {
        setProblem(probData);
        setGameState('BATTLE');
        setLogs([]);
        addLog(`A wild ${topic} Monster appeared!`, 'system');
        
        // Setup enemy & player for battle
        const isBoss = (player.problemsSolved + 1) % 5 === 0;
        const enemyMaxHp = isBoss ? 300 : (difficulty === 'Hard' ? 200 : (difficulty === 'Medium' ? 150 : 100));
        setEnemy({
          name: isBoss ? `Boss ${topic} Lord` : `${topic} Minion`,
          maxHp: enemyMaxHp,
          hp: enemyMaxHp,
          topic: probData.topic,
          isBoss
        });
        
        setTimer(DIFFICULTIES[difficulty].time);
        setCode(LANGUAGE_TEMPLATES[language] || `// Your code here`);
        setHint(null);
    }, 800);
  };

  const handleHint = () => {
    if (!problem) return;
    addLog("You channel your energy to reveal a vision...", 'system');
    setEnemy(e => {
      const regenerated = Math.min(e.maxHp, e.hp + 10);
      spawnDamageNumber(10, false, false, true);
      playSFX('heal');
      addLog(`The monster absorbs your focus and regenerates 10 HP!`, 'enemy');
      return { ...e, hp: regenerated };
    });
    
    setHint(problem.hint || "Trust your instincts and write clean code.");
  };

  const submitCode = () => {
    if (!code.trim() || !problem) return;
    
    setPlayerAnim('anim-player-attack');
    addLog("You cast your code at the enemy... die motherfucker", 'system');
    
    // MOCK JUDGEMENT
    const template = LANGUAGE_TEMPLATES[language] || "";
    const isModified = code.length > template.length + 15 && code !== template;
    const isVeryLong = code.length > template.length + 50 && !code.includes("Math.random()");

    let evalData;
    if (code.includes("Math.random()") || code.includes("return true") || code.includes("return false")) {
      evalData = { verdict: "Wrong", damage: 0, xpEarned: 0, rpgMessage: "The enemy easily dodges your predictable attack!" };
    } else if (code.length < template.length || code.includes("error") || code.includes("crash")) {
      evalData = { verdict: "CritFail", damage: 0, xpEarned: 0, rpgMessage: "CRITICAL FAILURE! Your code crashed and exploded in your face!" };
    } else if (isVeryLong) {
      evalData = { verdict: "Correct", damage: 100, xpEarned: 50, rpgMessage: "CRITICAL HIT! Your efficient logic pierces the enemy's armor!" };
    } else if (isModified) {
      evalData = { verdict: "Partial", damage: 30, xpEarned: 15, rpgMessage: "Your code is partially correct, it hits but misses edge cases!" };
    } else {
      evalData = { verdict: "Wrong", damage: 0, xpEarned: 0, rpgMessage: "You barely changed the template! Your spell misfired wildly!" };
    }
    
    setTimeout(() => {
      setPlayerAnim('');
      
      if (evalData.verdict === 'Correct' || evalData.verdict === 'Partial') {
        const comboMult = 1 + (player.streak * 0.2); // 20% bonus damage per streak
        const dmg = Math.floor((evalData.damage || 50) * comboMult);
        if (comboMult > 1) addLog(`COMBO MULTIPLIER! x${comboMult.toFixed(1)} Damage!`, 'crit');

        setEnemyAnim('anim-hurt');
        spawnDamageNumber(dmg, false, evalData.verdict === 'Correct');
        addLog(evalData.rpgMessage, evalData.verdict === 'Correct' ? 'crit' : 'attack');
        if (evalData.verdict === 'Correct') playSFX('crit'); else playSFX('attack');
        
        setEnemy(e => {
          const newHp = Math.max(0, e.hp - dmg);
          if (newHp === 0) {
            handleVictory(evalData.xpEarned || 50);
          }
          return { ...e, hp: newHp };
        });
        
        setTimeout(() => setEnemyAnim(''), 500);
      } else {
        // Wrong answer -> Enemy counter attacks
        // If CritFail -> self damage + enemy attack
        if (evalData.verdict === 'CritFail') {
             setPlayerAnim('anim-hurt');
             setScreenShake('anim-screen-shake');
             spawnDamageNumber(40, true, true);
             playSFX('error');
             addLog(evalData.rpgMessage, 'enemy');
             setPlayer(p => {
               const newHp = Math.max(0, p.hp - 40);
               if (newHp === 0) { saveScore(p); setTimeout(() => setGameState('GAME_OVER'), 1000); }
               return { ...p, hp: newHp, streak: 0 };
             });
        } else {
             setEnemyAnim('anim-enemy-attack');
             setTimeout(() => setPlayerAnim('anim-hurt'), 200);
             const dmg = 20;
             spawnDamageNumber(dmg, true);
             playSFX('hurt');
             setScreenShake('anim-screen-shake');
             addLog(evalData.rpgMessage, 'enemy');
             addLog(`${enemy.name} counterattacks for ${dmg} damage!`, 'enemy');
             
             setPlayer(p => {
               const newHp = Math.max(0, p.hp - dmg);
               if (newHp === 0) {
                 saveScore(p);
                 setTimeout(() => setGameState('GAME_OVER'), 1000);
               }
               return { ...p, hp: newHp, streak: 0 };
             });
        }
        
        setTimeout(() => {
          setEnemyAnim('');
          setPlayerAnim('');
          setScreenShake('');
        }, 600);
      }
    }, 500); // Wait for cast animation
  };

  const handleVictory = (baseXp) => {
    clearInterval(timerRef.current);
    addLog("Victory! The enemy disintegrates.", 'system');
    
    // Bonus calculations
    const isFlawless = player.hp === player.maxHp;
    const flawlessBonus = isFlawless ? 2.0 : 1.0;
    const streakBonus = 1 + (player.streak * 0.1); // 10% more XP/Gold per streak length

    const timeBonus = Math.floor((timer / DIFFICULTIES[difficulty].time) * 20);
    const xpGained = Math.floor((baseXp + timeBonus) * DIFFICULTIES[difficulty].xpMult * flawlessBonus * streakBonus);
    const goldGained = xpGained;
    
    if (isFlawless) addLog(`FLAWLESS VICTORY! Double XP/Gold!`, 'crit');
    if (player.streak > 0) addLog(`STREAK BONUS: x${streakBonus.toFixed(1)} Rewards!`, 'crit');
    
    setPlayer(p => {
      let newXp = p.xp + xpGained;
      let newLevel = p.level;
      let newMaxHp = p.maxHp;
      let newHp = Math.min(newMaxHp, p.hp + 20); // Heal 20 on win
      
      // Level up formula
      const xpNeeded = newLevel * 100;
      if (newXp >= xpNeeded) {
        newLevel++;
        newXp -= xpNeeded;
        newMaxHp += 20;
        newHp = newMaxHp; // Full heal on level up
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

  // Renderers
  if (gameState === 'TITLE') {
    return (
      <div className="title-screen font-pixel">
        <h1>CODE QUEST</h1>
        <div className="form-panel" style={{ width: '450px' }}>
          <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--code-gray)', marginBottom: '1rem', lineHeight: '1.5' }}>
            Battle Monsters by solving legendary Leetcode Problems!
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
          <div className="label-group">
            <label>DIFFICULTY</label>
            <select value={difficulty} onChange={e => setDifficulty(e.target.value)}>
              {Object.keys(DIFFICULTIES).map(d => <option key={d}>{d}</option>)}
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
            <span style={{ width: '15%', textAlign: 'center' }}>SOLVED</span>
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

  // Calculate lines for Monaco mock
  const lineCount = code.split('\n').length;
  const lines = Array.from({ length: Math.max(10, lineCount) }, (_, i) => i + 1);

  const formatTime = (s) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2, '0')}`;

  const getPlayerSprite = () => {
    return player.equippedSprite || getBackSprite(4);
  };
  
  const getEnemySprite = () => SPRITES.enemy[enemy.topic] || '👾';

  return (
    <div className="game-container">
      {/* LEFT: CODE ARENA */}
      <div className="code-arena font-code">
        <div className="problem-header">
          <div className="problem-title">
            <span>{problem?.title || 'Unknown Problem'}</span>
            <span className={`difficulty-badge diff-${difficulty}`}>{difficulty}</span>
          </div>
          <div className="level-badge" style={{ color: 'var(--code-gray)' }}>Topic: {problem?.topic}</div>
        </div>
        
        <div className="problem-description">
          <p dangerouslySetInnerHTML={{ __html: problem?.description || '' }}></p>
          <br/>
          <strong>Examples:</strong>
          <ul>{problem?.examples?.map((ex, i) => <li key={i}>{ex}</li>)}</ul>
          <br/>
          <strong>Constraints:</strong>
          <ul>{problem?.constraints?.map((c, i) => <li key={i}>{c}</li>)}</ul>
        </div>
        
        <div className="editor-toolbar">
          <select value={language} onChange={e => setLanguage(e.target.value)}>
            <option>JavaScript</option>
            <option>Python</option>
            <option>C++</option>
            <option>Java</option>
          </select>
          <span style={{ fontSize: '0.8rem', color: '#888' }}>solution</span>
        </div>
        
        <div className="monaco-editor-wrapper">
          <div className="line-numbers">
            {lines.map(l => <div key={l}>{l}</div>)}
          </div>
          <textarea 
            className="code-textarea font-code" 
            value={code} 
            onChange={e => setCode(e.target.value)} 
            spellCheck="false"
          />
          <div className={`timer-display font-pixel ${timer <= 60 ? 'timer-running-out' : ''}`}>
            {formatTime(timer)}
          </div>
          
          {hint && (
            <div className="hint-panel">
              <span style={{fontWeight: 'bold'}}> Ancient Scroll Reveals:</span>
              <p>{hint}</p>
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

          <button className="btn-action btn-submit" onClick={submitCode} disabled={!problem || enemy.hp <= 0}>SUBMIT ATTACK</button>
        </div>
      </div>

      {/* RIGHT: RPG WORLD */}
      <div className={`rpg-world font-pixel ${screenShake}`} style={{ backgroundImage: BATTLE_BGS[enemy.topic] || BATTLE_BGS['Arrays'] }}>
        <div className="hud-top">
          <div className="player-info">
            <span style={{color: 'white'}}>HERO {player.streak >= 3 && '🔥'.repeat(Math.min(3, Math.floor(player.streak/3)))}</span>
            <span className="level-badge">LVL {player.level} | XP: {player.xp}/{player.level*100} | 🪙 {player.gold || 0}</span>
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
          {/* Damage Numbers Overlay */}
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
          <p>You succumbed to the complexity...</p>
          <button onClick={restart}>RESTART QUEST</button>
        </div>
      )}
    </div>
  );
}
