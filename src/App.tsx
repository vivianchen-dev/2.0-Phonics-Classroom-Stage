/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  RotateCcw,
  Sparkles,
  Users,
  Gamepad2,
  Trash2,
  UserPlus,
  Check,
  X,
  ChevronRight,
  Flame,
  HelpCircle,
  Gem,
  Plus,
  Minus,
  RefreshCw,
  Award,
  IceCream,
  Ghost,
  Compass,
  ArrowLeft,
  ChevronDown,
  Settings,
  Trophy
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundEffects } from './audio';

// --- INTERFACES ---
interface Student {
  id: string;
  name: string;
  score: number;
  isFrozen: boolean;
  hasRocketBoost: boolean;
  roundsCount: number;
}

interface BoxItem {
  id: string; // "box-1", "box-2" ...
  indexLabel: number; // For rendering e.g. "Box 3"
  isOpened: boolean;
  type: 'word' | 'event';
  contentValue: string; // The specific word to read, or the event key
  eventLabel?: string;
  eventDescription?: string;
}

export default function App() {
  // --- STATE ---
  const [currentScreen, setCurrentScreen] = useState<'setup' | 'game'>('setup');

  // Unified Vocabulary Textarea (Bulk direct pasting supported!)
  const [vocabInput, setVocabInput] = useState<string>(
    "mat, mate, pin, pine, kit, kite, tub, tube, hop, hope, tap, tape, bit, bite, cut, cute, frog, crab, brush, green, trip, drum, track, grab, flag, clam, black, glad, glass, plum, slide, flip, blue, clock, duck, witch, badge, lock, bridge, catch, match, fudge, sock, edge, patch, dodge"
  );

  // Student Names state
  const [students, setStudents] = useState<Student[]>([
    { id: 's1', name: 'Alice 👑', score: 0, isFrozen: false, hasRocketBoost: false, roundsCount: 0 },
    { id: 's2', name: 'Bobby ⚡', score: 0, isFrozen: false, hasRocketBoost: false, roundsCount: 0 },
    { id: 's3', name: 'Cathy 🍀', score: 0, isFrozen: false, hasRocketBoost: false, roundsCount: 0 },
    { id: 's4', name: 'Danny ☀️', score: 0, isFrozen: false, hasRocketBoost: false, roundsCount: 0 },
    { id: 's5', name: 'Elsa ❄️', score: 0, isFrozen: false, hasRocketBoost: false, roundsCount: 0 },
    { id: 's6', name: 'Felix 🦊', score: 0, isFrozen: false, hasRocketBoost: false, roundsCount: 0 },
  ]);

  const [newStudentName, setNewStudentName] = useState<string>('');
  
  // Game Configuration Parameters
  const [includeEvents, setIncludeEvents] = useState<boolean>(true);
  const [eventsFrequency, setEventsFrequency] = useState<number>(30); // Percentage density of event boxes (e.g. 30%)
  const [ttsSpeed, setTtsSpeed] = useState<number>(0.8); // standard American English slowed 20%
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);
  const [autoPronounce, setAutoPronounce] = useState<boolean>(true);
  
  // Active Turn Tracker
  const [activeStudentIndex, setActiveStudentIndex] = useState<number>(0);
  const [autoRotateTurn, setAutoRotateTurn] = useState<boolean>(true);

  // Gameplay Mystery Boxes
  const [boxesGrid, setBoxesGrid] = useState<BoxItem[]>([]);
  const [activeBox, setActiveBox] = useState<BoxItem | null>(null);
  
  // Scoreboard Adjust Helper
  const [showScoreboardPanel, setShowScoreboardPanel] = useState<boolean>(true);

  // Overlay states for fate swap event choosing
  const [swapCandidates, setSwapCandidates] = useState<Student[]>([]);
  const [swappingStudent, setSwappingStudent] = useState<Student | null>(null);

  // Global Interactive Toast Notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  const showToast = (msg: string) => {
    setToastMessage(msg);
    // Auto-clear after 4 seconds
    setTimeout(() => {
      setToastMessage(prev => prev === msg ? null : prev);
    }, 4000);
  };

  // Visual Setup Notifications
  const [setupFeedback, setSetupFeedback] = useState<string | null>(null);

  // Speech helper check
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  // --- CUSTOMIZABLE COUNTDOWN TIMER FOR CLASSROOM READS & CHOOSE ---
  const [timerDuration, setTimerDuration] = useState<number>(6);
  const [timeLeft, setTimeLeft] = useState<number>(6);
  const [isTimerActive, setIsTimerActive] = useState<boolean>(false);

  useEffect(() => {
    let intervalId: any = null;
    if (isTimerActive && timeLeft > 0) {
      intervalId = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setIsTimerActive(false);
            soundEffects.playIncorrect(); // Time's up buzzer sound
            return 0;
          }
          soundEffects.playTick(); // Tick sound for each second decrement
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isTimerActive, timeLeft]);

  // --- AUDIO MUTING TOGGLE ---
  const toggleMute = () => {
    const isMutedNow = soundEffects.toggleMute();
    setIsAudioMuted(isMutedNow);
  };

  // --- STUDENT LEVEL CONTROLS ---
  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStudentName.trim();
    if (!trimmed) return;

    soundEffects.playTick();
    const newStudent: Student = {
      id: 'student_' + Date.now().toString() + Math.random().toString(36).substr(2, 4),
      name: trimmed,
      score: 0,
      isFrozen: false,
      hasRocketBoost: false,
      roundsCount: 0
    };

    setStudents(prev => [...prev, newStudent]);
    setNewStudentName('');
    triggerFeedback(`Added student "${trimmed}" to the class!`);
  };

  const removeStudent = (id: string) => {
    soundEffects.playTick();
    setStudents(prev => prev.filter(s => s.id !== id));
    if (activeStudentIndex >= students.length - 1) {
      setActiveStudentIndex(0);
    }
  };

  const resetAllStudentScores = () => {
    soundEffects.playTick();
    setStudents(prev => prev.map(s => ({
      ...s,
      score: 0,
      isFrozen: false,
      hasRocketBoost: false,
      roundsCount: 0
    })));
    triggerFeedback("All student scores reset to 0!");
  };

  const triggerFeedback = (msg: string) => {
    setSetupFeedback(msg);
    setTimeout(() => {
      setSetupFeedback(prev => prev === msg ? null : prev);
    }, 3500);
  };

  // Prepopulate random children names
  const handleLoadRandomStudents = () => {
    soundEffects.playTick();
    const list = [
      'Ethan ⚽', 'Sophia 🎨', 'Jackson 🚴', 'Mia 🎹', 'Lucas 🚀',
      'Ava 🦄', 'Oliver 🧪', 'Isabella 🧁', 'William 🦁', 'Charlotte 🍁'
    ];
    const randomized = list.map((name, i) => ({
      id: `rand_${i}_${Date.now()}`,
      name,
      score: 0,
      isFrozen: false,
      hasRocketBoost: false,
      roundsCount: 0
    }));
    setStudents(randomized);
    setActiveStudentIndex(0);
    triggerFeedback("Loaded 10 brand-new student names!");
  };

  // --- GAME INITIALIZATION & REFILL ---
  // Parse vocabulary into trimmed list
  const getCleanedVocabList = (): string[] => {
    return vocabInput
      .split(/[\s,，、\n]+/)
      .map(w => w.trim())
      .filter(w => w.length > 0);
  };

  const generateBoxesBatch = (vocabularyPool: string[]) => {
    if (vocabularyPool.length === 0) return [];

    // Shuffle the entire vocabulary pack copy
    const shuffledPool = [...vocabularyPool].sort(() => Math.random() - 0.5);
    
    // We will generate 12 boxes per grid for ideal presentation
    const totalBoxCount = Math.min(12, shuffledPool.length);
    const resultGrid: BoxItem[] = [];

    // Define potential event card values including bomb, burn, freeze other, swap, chest, rocket, ghost
    const eventCardsData = [
      { key: 'chest', label: '💎 Treasure Chest', desc: 'Wow! Free bonus +10 Points! No reading required!' },
      { key: 'rocket', label: '🚀 Rocket Boost', desc: 'Awesome! Answer correctly next time for DOUBLE points (+20)!' },
      { key: 'swap', label: '🔄 Fate Swap', desc: 'Action time! Choice card: Swap your points score with any other player!' },
      { key: 'bomb', label: '💣 Super Bomb!', desc: 'KA-BOOM! Oh no! The magic bomb exploded! Your points got blasted away to 0!' },
      { key: 'burn_other', label: '🔥 Burn Opponent', desc: 'Fire Spark! Choose another player to burn! They will lose 10 points!' },
      { key: 'freeze_other', label: '🥶 Freeze Opponent', desc: 'Frozen magic! Choose any other player to freeze! They will miss their next turn!' },
      { key: 'ghost', label: '👻 Ghost Attack', desc: 'Oh no! You got caught by a ghost! Lose 20 points!' },
    ];

    // Determine how many events to inject based on percentage frequency setting
    let targetEventsCount = 0;
    if (includeEvents) {
      targetEventsCount = Math.max(1, Math.round((eventsFrequency / 100) * totalBoxCount));
    }

    // Pick unique indices to insert events
    const eventPositions = new Set<number>();
    while (eventPositions.size < targetEventsCount && eventPositions.size < totalBoxCount) {
      const idx = Math.floor(Math.random() * totalBoxCount);
      eventPositions.add(idx);
    }

    let wordPointer = 0;
    for (let i = 0; i < totalBoxCount; i++) {
      if (includeEvents && eventPositions.has(i)) {
        // Insert random event
        const randomEvObj = eventCardsData[Math.floor(Math.random() * eventCardsData.length)];
        resultGrid.push({
          id: `box_${i}_${Date.now()}`,
          indexLabel: i + 1,
          isOpened: false,
          type: 'event',
          contentValue: randomEvObj.key,
          eventLabel: randomEvObj.label,
          eventDescription: randomEvObj.desc
        });
      } else {
        // Insert word
        resultGrid.push({
          id: `box_${i}_${Date.now()}`,
          indexLabel: i + 1,
          isOpened: false,
          type: 'word',
          contentValue: shuffledPool[wordPointer] || "phonics"
        });
        wordPointer++;
      }
    }

    return resultGrid;
  };

  const handleStartGame = () => {
    const rawWords = getCleanedVocabList();
    if (rawWords.length === 0) {
      showToast("⚠️ Please input at least 1 word inside the Vocabulary list!");
      return;
    }
    if (students.length === 0) {
      showToast("⚠️ Please add at least 1 student name so they can collect points!");
      return;
    }

    soundEffects.playCorrect();
    
    // Generate initial grid
    const initialGrid = generateBoxesBatch(rawWords);
    setBoxesGrid(initialGrid);
    setActiveBox(null);
    setCurrentScreen('game');
    setTimeLeft(timerDuration);
    setIsTimerActive(true);
  };

  // Refill/Reset boxes once all are opened or on demand
  const handleRegenerateGrid = () => {
    const rawWords = getCleanedVocabList();
    if (rawWords.length === 0) {
      showToast("⚠️ No words available in the vocabulary list!");
      return;
    }
    soundEffects.playRocket();
    const newGrid = generateBoxesBatch(rawWords);
    setBoxesGrid(newGrid);
    setActiveBox(null);
    confetti({ particleCount: 30, spread: 30 });
    setTimeLeft(timerDuration);
    setIsTimerActive(true);
  };

  // --- TEXT TO SPEECH CONTROLS ---
  const speakWord = (text: string) => {
    if (!text) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      // Keep only standard pronunciation-safe matches
      const cleaned = text.replace(/[^a-zA-Z\s-]/g, '').trim();
      if (!cleaned) return;
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = 'en-US';
      utterance.rate = ttsSpeed; // default 0.8 is 20% slower US pace

      // Attempt high-quality native voice selection
      const voices = window.speechSynthesis.getVoices();
      const usVoice = voices.find(v => v.lang.includes('en-US') && v.name.toLowerCase().includes('google')) 
        || voices.find(v => v.lang.includes('en-US') && v.name.toLowerCase().includes('natural'))
        || voices.find(v => v.lang.includes('en-US'));

      if (usVoice) {
        utterance.voice = usVoice;
      }
      window.speechSynthesis.speak(utterance);
    } else {
      console.warn("Speech Synthesis API not supported.");
    }
  };

  // --- INTERACTIVE REVEAL BOX CARD FUNCTION ---
  const handleOpenBox = (box: BoxItem) => {
    if (box.isOpened) return;

    soundEffects.playTick();

    // Reset and start reading timer countdown
    setTimeLeft(timerDuration);
    setIsTimerActive(true);

    // Mark box as opened in state
    setBoxesGrid(prev => prev.map(b => b.id === box.id ? { ...b, isOpened: true } : b));
    
    // Determine active student
    const activeStudent = students[activeStudentIndex];
    if (!activeStudent) {
      setActiveBox(box);
      return;
    }

    // Set the focused box active
    setActiveBox(box);

    // If word card trigger auto pronounce
    if (box.type === 'word' && autoPronounce) {
      speakWord(box.contentValue);
    }

    // Handle instant calculations of special events
    if (box.type === 'event') {
      const evKey = box.contentValue;
      if (evKey === 'chest') {
        soundEffects.playChest();
        confetti({ particleCount: 80, spread: 50 });
        // Award 10 pts inside student record
        setStudents(prev => prev.map(s => {
          if (s.id === activeStudent.id) {
            return { ...s, score: s.score + 10, roundsCount: s.roundsCount + 1 };
          }
          return s;
        }));
      } else if (evKey === 'rocket') {
        soundEffects.playRocket();
        // Give this student rocket boost flag for the next read
        setStudents(prev => prev.map(s => {
          if (s.id === activeStudent.id) {
            return { ...s, hasRocketBoost: true };
          }
          return s;
        }));
      } else if (evKey === 'ghost') {
        soundEffects.playGhost();
        // Subtract 20 points
        setStudents(prev => prev.map(s => {
          if (s.id === activeStudent.id) {
            return { ...s, score: Math.max(0, s.score - 20), roundsCount: s.roundsCount + 1 };
          }
          return s;
        }));
      } else if (evKey === 'bomb') {
        soundEffects.playGhost();
        // Boom! Absolute wipe of all scores to 0
        setStudents(prev => prev.map(s => {
          if (s.id === activeStudent.id) {
            return { ...s, score: 0, roundsCount: s.roundsCount + 1 };
          }
          return s;
        }));
      } else if (evKey === 'burn_other') {
        soundEffects.playGhost();
        // Setup candidates to burn (every other healthy student)
        const otherStudents = students.filter(s => s.id !== activeStudent.id);
        setSwappingStudent(activeStudent);
        setSwapCandidates(otherStudents);
      } else if (evKey === 'freeze_other') {
        soundEffects.playFreeze();
        // Setup candidates to freeze (every other student)
        const otherStudents = students.filter(s => s.id !== activeStudent.id);
        setSwappingStudent(activeStudent);
        setSwapCandidates(otherStudents);
      } else if (evKey === 'swap') {
        soundEffects.playSwap();
        // Setup Fate Swap candidates
        const otherStudents = students.filter(s => s.id !== activeStudent.id);
        const sortedOthers = [...otherStudents].sort((a, b) => b.score - a.score);
        setSwappingStudent(activeStudent);
        setSwapCandidates(sortedOthers);
      }
    }
  };

  // Close the current active expanded mystery box card and rotate turn index
  const handleCloseActiveBox = () => {
    soundEffects.playTick();
    setActiveBox(null);
    setSwappingStudent(null);
    setSwapCandidates([]);
    
    // Reset and keep the timer active for the next student to choose a mystery box
    setTimeLeft(timerDuration);
    setIsTimerActive(true);

    // Sequential turn progression if requested
    if (autoRotateTurn && students.length > 1) {
      let foundHealthyTurn = false;
      let checkCount = 0;
      let nextIndex = activeStudentIndex;

      while (!foundHealthyTurn && checkCount < students.length) {
        nextIndex = (nextIndex + 1) % students.length;
        const candidate = students[nextIndex];

        // If candidate is frozen, thaw them now but skip their card pick for this turn!
        if (candidate.isFrozen) {
          setStudents(prev => prev.map(s => s.id === candidate.id ? { ...s, isFrozen: false } : s));
          soundEffects.playFreeze();
          showToast(`❄️ ${candidate.name} was Frozen! Skipping turn to thaw out!`);
        } else {
          setActiveStudentIndex(nextIndex);
          foundHealthyTurn = true;
        }
        checkCount++;
      }
    }
  };

  // Handle evaluation scoring feedback clicks on active word boxes
  const handleScoreWordResult = (isCorrect: boolean) => {
    const activeStudent = students[activeStudentIndex];
    if (!activeStudent || !activeBox) return;

    // Apply outcome values
    if (isCorrect) {
      soundEffects.playCorrect();
      confetti({ particleCount: 50, spread: 45 });
      
      const multiplierValue = activeStudent.hasRocketBoost ? 20 : 10;
      
      setStudents(prev => prev.map(s => {
        if (s.id === activeStudent.id) {
          return {
            ...s,
            score: s.score + multiplierValue,
            hasRocketBoost: false, // consume standard rocket boost
            roundsCount: s.roundsCount + 1
          };
        }
        return s;
      }));
    } else {
      soundEffects.playIncorrect();
      // No penalty standard encourages learning, just log round attempt
      setStudents(prev => prev.map(s => {
        if (s.id === activeStudent.id) {
          return {
            ...s,
            hasRocketBoost: false, // consume anyway on attempt
            roundsCount: s.roundsCount + 1
          };
        }
        return s;
      }));
    }

    // Return to the card grid selector
    handleCloseActiveBox();
  };

  // Execute interactive event scoring action (swap, burn, or freeze) on a chosen student
  const executeEventActionOnTarget = (targetId: string) => {
    if (!swappingStudent || !activeBox) return;

    if (activeBox.contentValue === 'swap') {
      soundEffects.playCorrect();
      confetti({ particleCount: 60 });
      setStudents(prev => {
        const activeIdx = prev.findIndex(s => s.id === swappingStudent.id);
        const targetIdx = prev.findIndex(s => s.id === targetId);
        if (activeIdx === -1 || targetIdx === -1) return prev;

        const updated = [...prev];
        const activeScore = updated[activeIdx].score;
        const targetScore = updated[targetIdx].score;

        // Swap values
        updated[activeIdx].score = targetScore;
        updated[targetIdx].score = activeScore;
        
        // Update round counters
        updated[activeIdx].roundsCount += 1;

        return updated;
      });
    } else if (activeBox.contentValue === 'burn_other') {
      soundEffects.playGhost();
      setStudents(prev => prev.map(s => {
        if (s.id === targetId) {
          // Deduct 10 points from another student (not too extreme)
          return { ...s, score: Math.max(0, s.score - 10) };
        }
        if (s.id === swappingStudent.id) {
          return { ...s, roundsCount: s.roundsCount + 1 };
        }
        return s;
      }));
    } else if (activeBox.contentValue === 'freeze_other') {
      soundEffects.playFreeze();
      setStudents(prev => prev.map(s => {
        if (s.id === targetId) {
          return { ...s, isFrozen: true };
        }
        if (s.id === swappingStudent.id) {
          return { ...s, roundsCount: s.roundsCount + 1 };
        }
        return s;
      }));
    }

    // Reset modals
    setSwappingStudent(null);
    setSwapCandidates([]);
    // Return back to box grids
    handleCloseActiveBox();
  };

  // --- AUTOMATIC TIMEOUT TURN/BOX CHOOSE EFFECT ---
  useEffect(() => {
    if (timeLeft === 0 && !isTimerActive && currentScreen === 'game') {
      if (activeBox) {
        const activeStudent = students[activeStudentIndex];
        const nameLabel = activeStudent ? activeStudent.name : "Active student";
        showToast(`⏰ Time's up for ${nameLabel}! Automatically switching to the next student!`);
        
        // If the unboxed card is a phonics word read, count as incorrect attempt, close card and swap turns
        if (activeBox.type === 'word') {
          handleScoreWordResult(false);
        } else {
          handleCloseActiveBox();
        }
      } else {
        // Automatically select a random unopened chest box from the grid!
        const unopened = boxesGrid.filter(b => !b.isOpened);
        if (unopened.length > 0) {
          const activeStudent = students[activeStudentIndex];
          const nameLabel = activeStudent ? activeStudent.name : "Active student";
          const randomBox = unopened[Math.floor(Math.random() * unopened.length)];
          showToast(`⏰ Time's up! Automatically selecting Mystery Box #${randomBox.indexLabel} for ${nameLabel}!`);
          handleOpenBox(randomBox);
        }
      }
    }
  }, [timeLeft, isTimerActive, activeBox, activeStudentIndex, students, currentScreen, boxesGrid]);

  // Quick adjust manual scoreboard score
  const handleQuickAdjustValue = (studentId: string, amount: number) => {
    soundEffects.playTick();
    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return { ...s, score: Math.max(0, s.score + amount) };
      }
      return s;
    }));
  };

  // Toggle freeze status manually via the dashboard list
  const toggleFreezeManual = (studentId: string) => {
    soundEffects.playTick();
    setStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return { ...s, isFrozen: !s.isFrozen };
      }
      return s;
    }));
  };

  const returnToSetup = () => {
    soundEffects.playTick();
    setCurrentScreen('setup');
  };

  // Sorted list for leaderboards
  const leaderList = [...students].sort((a,b) => b.score - a.score);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans antialiased flex flex-col transition-colors duration-300">
      
      {/* --- TOP HEADER NAVIGATION BRANDING --- */}
      <header className="bg-slate-950 border-b border-slate-800 text-white shadow-xl py-4 px-6 shrink-0 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 text-white rounded-xl p-2.5 shadow-md">
            <Gamepad2 id="interactive-brand-logo" className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 id="applet-title-main" className="text-xl font-black tracking-tight bg-gradient-to-r from-amber-400 via-rose-400 to-emerald-400 bg-clip-text text-transparent">
              Phonics Classroom Stage
            </h1>
            <p className="text-xs text-slate-400 font-medium">✨ Reveal the Mystery Boxes - Read &amp; Win!</p>
          </div>
        </div>

        {/* Floating configuration icons */}
        <div className="flex items-center flex-wrap gap-3">
          <button
            onClick={toggleMute}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition duration-150 cursor-pointer ${
              isAudioMuted
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-400 hover:bg-rose-500/20'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/20'
            }`}
            title="Toggle Audio Feedback Sound Effects"
          >
            {isAudioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isAudioMuted ? 'SFX MUTED' : 'SFX ACTIVE'}</span>
          </button>

          <button
            onClick={() => setAutoPronounce(!autoPronounce)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition duration-150 cursor-pointer ${
              autoPronounce
                ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/20'
                : 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
            }`}
            title="Toggle automatic American English text-to-speech voice pronunciations"
          >
            <span>{autoPronounce ? '🗣️ PRONUNCIATION ON' : '🔇 PRONUNCIATION MUTED'}</span>
          </button>

          {currentScreen === 'game' && (
            <>
              <button
                onClick={() => setShowScoreboardPanel(!showScoreboardPanel)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition duration-150 flex items-center gap-1.5 cursor-pointer ${
                  showScoreboardPanel
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Leaderboard ({showScoreboardPanel ? 'Shown' : 'Hidden'})</span>
              </button>

              <button
                onClick={returnToSetup}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 border border-slate-700 text-xs font-bold rounded-lg transition duration-150 flex items-center gap-1.5 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Return Settings</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* --- CONTENT WORKSPACE --- */}
      <main className="flex-1 w-full flex flex-col p-4 md:p-6 pb-12 max-w-7xl mx-auto">
        
        {/* ========================================================================= */}
        {/* SCREEN 1: THE CLEAN SINGLE SETUP & WORD INPUT FORM                        */}
        {/* ========================================================================= */}
        {currentScreen === 'setup' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-in text-slate-800">
            
            {/* Direct bulk word pasting panel */}
            <div className="lg:col-span-7 bg-white border border-slate-200 shadow-xl rounded-3xl overflow-hidden self-stretch flex flex-col">
              <div className="bg-indigo-950 border-b border-indigo-900 p-6">
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <span>Interactive Phonics Question Pool</span>
                </h2>
                <p className="text-xs text-indigo-200 mt-1 leading-relaxed">
                  Enter English spelling lists or words directly below. Support pasting thousands of words. They will be pooled randomly into mysterious closed gift boxes.
                </p>
              </div>

              <div className="p-6 flex-1 flex flex-col gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    📖 Bulk Question Text (Words separated by commas, spaces, or lines):
                  </label>
                  <textarea
                    rows={8}
                    className="w-full bg-slate-50 text-slate-900 font-mono text-base border border-slate-300 rounded-2xl p-4 focus:ring-4 focus:ring-indigo-100 focus:bg-white focus:border-indigo-500 hover:border-slate-400 outline-none leading-relaxed transition"
                    placeholder="E.g., mat, mate, pin, pine, frog, crab, brush, green, duck, witch, badge..."
                    value={vocabInput}
                    onChange={(e) => setVocabInput(e.target.value)}
                  />
                </div>

                <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-3">
                  <div className="text-xs">
                    <span className="font-semibold text-indigo-950 block">Current Pool Summary</span>
                    <span className="text-indigo-600 font-bold text-sm">
                      {getCleanedVocabList().length} Distinct Vocabulary Words Detected
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      soundEffects.playTick();
                      setVocabInput("mat, mate, pin, pine, kit, kite, tub, tube, hop, hope, tap, tape, bit, bite, cut, cute, frog, crab, brush, green, trip, drum, track, grab, flag, clam, black, glad, glass, plum, slide, flip, blue, clock, duck, witch, badge, lock, bridge, catch, match, fudge, sock, edge, patch, dodge");
                      triggerFeedback("Loaded standard default phonics word lists!");
                    }}
                    className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-indigo-600 rounded-xl text-xs font-bold border border-indigo-200 transition cursor-pointer"
                  >
                    Reset Defaults
                  </button>
                </div>
              </div>
            </div>

            {/* Direct Classroom Class Students Registration Panel */}
            <div className="lg:col-span-5 flex flex-col gap-6 self-stretch justify-start">
              
              <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl flex-1 flex flex-col">
                <div className="bg-indigo-950 border-b border-indigo-900 p-6 flex justify-between items-center">
                  <div>
                    <h3 className="text-md font-bold text-white flex items-center gap-1.5">
                      <Users className="w-5 h-5 text-emerald-400" />
                      <span>Class Students Registrar</span>
                    </h3>
                    <p className="text-xs text-indigo-200/80 mt-0.5">Participating student names list</p>
                  </div>
                  <button
                    onClick={resetAllStudentScores}
                    type="button"
                    className="text-xs font-bold px-3 py-1.5 bg-indigo-900 border border-indigo-800 hover:bg-indigo-850 text-indigo-100 rounded-xl transition cursor-pointer"
                  >
                    Clear Scores
                  </button>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    {/* Add student Name trigger */}
                    <form onSubmit={handleAddStudent} className="flex gap-2">
                      <input
                        type="text"
                        className="flex-1 bg-slate-50 text-slate-900 font-semibold border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 hover:border-slate-400 outline-none transition"
                        placeholder="Type student's full name..."
                        value={newStudentName}
                        onChange={(e) => setNewStudentName(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold flex items-center gap-1 cursor-pointer transition active:scale-95"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Add</span>
                      </button>
                    </form>

                    {/* Pre-fill randomly generated student lists */}
                    <div className="flex justify-between items-center bg-slate-50 border border-slate-200/80 rounded-2xl p-3">
                      <span className="text-xs text-slate-500 font-semibold">Need demo mock names?</span>
                      <button
                        type="button"
                        onClick={handleLoadRandomStudents}
                        className="px-3 py-1 bg-white hover:bg-indigo-50 hover:text-indigo-600 border border-indigo-100 text-indigo-700 text-xs font-bold rounded-lg transition cursor-pointer"
                      >
                        ⚡ Batch load 10 Names
                      </button>
                    </div>

                    {/* Registered Student items list */}
                    <div className="max-h-[200px] overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-100">
                      {students.length === 0 ? (
                        <div className="text-center py-8 text-xs text-slate-400 font-medium">
                          No student names added yet! Type names above or batch load.
                        </div>
                      ) : (
                        students.map((s, idx) => (
                          <div key={s.id} className="flex items-center justify-between pt-2 first:pt-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-lg font-mono">
                                {idx + 1}
                              </span>
                              <span className="text-sm font-bold text-slate-900">{s.name}</span>
                              {s.score > 0 && (
                                <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                                  {s.score} pts
                                </span>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleQuickAdjustValue(s.id, 10)}
                                className="p-1 px-1.5 font-bold text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded transition cursor-pointer"
                                title="Award +10 points directly"
                              >
                                +10
                              </button>
                              <button
                                onClick={() => removeStudent(s.id)}
                                className="p-1 text-rose-500 hover:bg-rose-50 rounded transition ml-1 cursor-pointer"
                                title="Remove Student"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Settings toggle configurations */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">Gameplay Settings</h4>
                    
                    {/* Events toggle */}
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-slate-700 block">Include Random Special Event Cards</span>
                        <span className="text-[10px] text-slate-400">Adds mystery positive &amp; negative cards</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={includeEvents}
                          onChange={(e) => setIncludeEvents(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-indigo-300 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                      </label>
                    </div>

                    {includeEvents && (
                      <div className="p-3 bg-amber-500/5 text-amber-950 border border-amber-200/50 rounded-xl space-y-1.5 text-xs">
                        <div className="flex justify-between items-center font-bold">
                          <span>Density of special event boxes:</span>
                          <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">{eventsFrequency}% (Estimate)</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="50"
                          step="10"
                          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                          value={eventsFrequency}
                          onChange={(e) => setEventsFrequency(parseInt(e.target.value))}
                        />
                      </div>
                    )}

                    {/* Countdown Timer Duration customizer */}
                    <div className="space-y-1.5 py-1">
                      <div className="flex justify-between items-center text-slate-800">
                        <span className="text-xs font-bold text-slate-700">⏱️ Countdown Timer Limit:</span>
                        <span className="text-[11px] font-black text-indigo-750 text-indigo-700">
                          {timerDuration} seconds
                        </span>
                      </div>
                      <input
                        type="range"
                        min="3"
                        max="30"
                        step="1"
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        value={timerDuration}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setTimerDuration(val);
                          setTimeLeft(val);
                        }}
                      />
                      <span className="text-[9px] text-slate-400 block">Set from 3s to 30s. Perfect for regulating student selection delays.</span>
                    </div>

                    {/* Auto pronunciation toggle switch */}
                    <div className="flex items-center justify-between py-1.5">
                      <div>
                        <span className="text-xs font-bold text-slate-700 block">🗣️ Auto Pronounce Word</span>
                        <span className="text-[10px] text-slate-400 block">Automatically plays standard US narration when you card-reveal.</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={autoPronounce}
                          onChange={(e) => setAutoPronounce(e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-indigo-300 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                      </label>
                    </div>

                    {/* Speech slowed speed slider */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-slate-800">
                        <span className="text-xs font-bold text-slate-700">Pronunciation voice speed delay:</span>
                        <span className="text-[11px] font-black text-indigo-700">
                          {ttsSpeed === 0.8 ? 'Slowed 20% (0.8x)' : `${ttsSpeed}x speed`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="1.1"
                        step="0.1"
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        value={ttsSpeed}
                        onChange={(e) => setTtsSpeed(parseFloat(e.target.value))}
                      />
                    </div>
                  </div>

                  {/* Notification feedback bubble */}
                  {setupFeedback && (
                    <div className="mt-2 p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-xl text-xs font-bold leading-normal text-center animate-pulse">
                      {setupFeedback}
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* --- LAUNCH BIG LAUNCHER ACTION BUTTON --- */}
            <div className="lg:col-span-12 mt-4 text-center">
              <button
                type="button"
                onClick={handleStartGame}
                className="w-full max-w-lg mx-auto py-5 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 hover:from-emerald-600 hover:via-teal-600 hover:to-indigo-700 shadow-xl hover:shadow-indigo-500/20 text-white text-lg font-black tracking-widest uppercase rounded-2xl active:scale-95 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>🎯 Launch Interactive Stage &amp; Play!</span>
              </button>
            </div>

          </div>
        )}

        {/* ========================================================================= */}
        {/* SCREEN 2: THE IMMERSIVE CLASSROOM "OPEN THE BOX" ARENA                    */}
        {/* ========================================================================= */}
        {currentScreen === 'game' && (
          <div className="flex-1 flex flex-col gap-4 animate-fade-in">
            
            {/* Extremely compact top header bar */}
            <div className="bg-slate-950 rounded-2xl p-3 px-4 border border-slate-800 shadow-md flex justify-between items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="bg-emerald-500 text-slate-950 font-black rounded text-[10px] px-2 py-0.5 uppercase font-mono tracking-widest leading-none">
                  Live Stage
                </span>
                <h2 className="text-xs sm:text-sm font-extrabold text-slate-100 uppercase tracking-wider flex items-center gap-1">
                  <span>✨ Phonics Classroom Word Arena</span>
                </h2>
              </div>

              {/* Status info & custom toggle buttons */}
              <div className="flex items-center gap-3">
                <div className="text-[10px] text-slate-400 font-semibold bg-slate-900 border border-slate-800 rounded-lg py-1 px-2.5">
                  <span>Words: </span>
                  <span className="text-emerald-400 font-black font-mono">{getCleanedVocabList().length}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowScoreboardPanel(!showScoreboardPanel)}
                  className="text-[10px] font-black uppercase tracking-wider bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 py-1 px-3 rounded-lg transition"
                >
                  Leaderboard: {showScoreboardPanel ? "Shown" : "Hidden"}
                </button>
              </div>
            </div>

            {/* Split layout: perfect 12-column geometry */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-in">
              
              {/* === COLUMN 1: MAIN GAME AREA (CHEST GRID OR REVEALED WORD) === */}
              <div className={`${showScoreboardPanel ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col gap-4 self-start`}>
                
                {/* 👑 SUPER GIGANTIC ACTIVE STUDENT & TIMER HEADER BANNER (Horizontally Aligned, Compact but Mega Large) 👑 */}
                {students[activeStudentIndex] ? (
                  <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-4 border-amber-400 rounded-2xl p-4 md:p-5 shadow-2xl relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-550 animate-pulse"></div>
                    
                    {/* Left side: Huge player information */}
                    <div className="flex-1 text-center sm:text-left min-w-0">
                      <span className="text-[10px] md:text-xs text-amber-300 font-extrabold uppercase tracking-[0.22em] flex items-center justify-center sm:justify-start gap-1.5 mb-1 animate-pulse">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                        ⭐ ACTIVE PLAYER ⭐
                      </span>
                      
                      {/* Gigantic Name display */}
                      <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] tracking-wide font-sans truncate leading-none py-1">
                        {students[activeStudentIndex].isFrozen ? '🥶 ' : ''}
                        {students[activeStudentIndex].name}
                        {students[activeStudentIndex].isFrozen ? ' ❄\ufe0f' : ''}
                      </h1>
                      
                      {/* Turn Status badges */}
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2">
                        <span className="text-[10px] bg-slate-900 border border-indigo-900 text-indigo-300 font-extrabold py-0.5 px-2.5 rounded-full select-none font-mono">
                          Player {activeStudentIndex + 1}
                        </span>
                        {students[activeStudentIndex].isFrozen && (
                          <span className="text-[10px] bg-sky-500 text-white font-black py-0.5 px-2.5 rounded-full shadow-sm animate-pulse">
                            ❄️ Frozen
                          </span>
                        )}
                        {students[activeStudentIndex].hasRocketBoost && (
                          <span className="text-[10px] bg-amber-500 text-slate-950 font-black py-0.5 px-2.5 rounded-full shadow-sm animate-pulse">
                            🚀 DOUBLE BOOST
                          </span>
                        )}
                        <span className="text-[10px] bg-slate-905 text-amber-300 bg-slate-900 font-bold border border-slate-800 py-0.5 px-2.5 rounded-full font-mono">
                          {students[activeStudentIndex].score} Points
                        </span>
                      </div>
                    </div>

                    {/* Right side: Circular countdown timer & control keys */}
                    <div className="flex items-center gap-4 bg-slate-900/60 p-3 rounded-2xl border border-slate-800 shrink-0 select-none">
                      <div className="relative flex items-center justify-center w-20 h-20 shrink-0">
                        <svg className="absolute w-full h-full transform -rotate-90">
                          <circle
                            cx="40"
                            cy="40"
                            r="33"
                            stroke="#1e293b"
                            strokeWidth="5"
                            fill="transparent"
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="33"
                            stroke={timeLeft === 0 ? "#f43f5e" : timeLeft <= 2 ? "#eab308" : "#10b981"}
                            strokeWidth="6"
                            fill="transparent"
                            strokeDasharray={2 * Math.PI * 33}
                            strokeDashoffset={2 * Math.PI * 33 * (1 - timeLeft / timerDuration)}
                            className="transition-all duration-1000 ease-linear"
                          />
                        </svg>
                        
                        <div className="z-10 flex flex-col items-center justify-center">
                          <span className={`text-2xl font-black font-mono tracking-tighter ${
                            timeLeft === 0 
                               ? 'text-rose-500 animate-bounce' 
                               : timeLeft <= 2 
                                 ? 'text-amber-400 animate-pulse' 
                                 : 'text-emerald-400'
                          }`}>
                            {timeLeft}s
                          </span>
                          <span className="text-[8px] uppercase tracking-wider text-slate-400 font-extrabold mt-0.5 leading-none">
                            {timeLeft === 0 ? "Over!" : isTimerActive ? "Tick" : "Ready"}
                          </span>
                        </div>
                      </div>

                      {/* Micro inline action controller */}
                      <div className="flex flex-col gap-1.5 justify-center">
                        <button
                          onClick={() => {
                            soundEffects.playTick();
                            setIsTimerActive(!isTimerActive);
                          }}
                          disabled={timeLeft === 0}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-black tracking-wide uppercase transition active:scale-95 cursor-pointer text-center select-none ${
                            timeLeft === 0
                              ? 'bg-slate-950 text-slate-600 border border-slate-850 cursor-not-allowed opacity-30'
                              : isTimerActive
                                ? 'bg-amber-600/15 border border-amber-500/20 text-amber-400 hover:bg-amber-500/20'
                                : 'bg-emerald-600/15 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                          }`}
                        >
                          {timeLeft > 0 && isTimerActive ? "Pause" : "Play"}
                        </button>

                        <button
                          onClick={() => {
                            soundEffects.playRocket();
                            setTimeLeft(timerDuration);
                            setIsTimerActive(true);
                          }}
                          className="bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-350 p-1 px-3 rounded-lg text-[10px] font-black transition active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                          title="Reset countdown"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Reset</span>
                        </button>
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="bg-slate-950 text-center py-4 rounded-2xl text-xs text-slate-400">
                    No active player names configured.
                  </div>
                )}
                
                {/* 1. Grid of Boxes Selector State */}
                {!activeBox ? (
                  <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 shadow-2xl flex flex-col justify-between align-middle min-h-[460px]">
                    <div className="text-center max-w-xl mx-auto mb-6 select-none">
                      <span className="text-xs uppercase font-extrabold tracking-widest text-[#fcb045] bg-[#fcb045]/15 px-3.5 py-1.5 rounded-full border border-[#fcb045]/35">
                        🎁 Touch a box to unlock &amp; reveal!
                      </span>
                      <h3 className="text-2xl font-black mt-2 bg-gradient-to-r from-amber-400 via-rose-300 to-indigo-400 bg-clip-text text-transparent">
                        Choose a Mystery Chest!
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Pick an unopened chest. Let direct children come up to touch screen or projector!
                      </p>
                    </div>

                    {/* Massive Chest Selection Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4.5 my-auto">
                      {boxesGrid.map((box, idx) => (
                        <button
                          key={box.id}
                          onClick={() => handleOpenBox(box)}
                          disabled={box.isOpened}
                          className={`relative select-none outline-none group text-center p-4 rounded-2xl border-2 transition-all duration-300 cursor-pointer ${
                            box.isOpened
                              ? 'bg-slate-905 border-slate-850 opacity-20 saturate-40 pointer-events-none'
                              : 'bg-gradient-to-b from-slate-800 to-slate-900 border-indigo-500 hover:border-amber-400 hover:scale-105 active:scale-95 shadow-md shadow-indigo-500/10 hover:shadow-xl hover:shadow-amber-500/15'
                          }`}
                        >
                          {box.isOpened ? (
                            /* Already opened representation */
                            <div className="flex flex-col items-center justify-center gap-2 py-3 opacity-40">
                              <div className="text-4xl font-extrabold font-mono text-slate-600 leading-none">
                                {box.indexLabel}
                              </div>
                              <span className="text-[10px] text-slate-505 text-slate-500 font-black uppercase tracking-widest leading-none">OPENED</span>
                            </div>
                          ) : (
                            /* Unopened item featuring MASSIVE numbers for high classroom visibility */
                            <div className="flex flex-col items-center justify-center gap-2 py-1 select-none">
                              <span className="text-[9px] text-slate-400 font-extrabold tracking-widest uppercase opacity-80 leading-none">
                                CHEST
                              </span>
                              
                              <h4 className="text-5xl sm:text-6xl font-black text-amber-300 font-mono tracking-tight leading-none my-1.5 filter drop-shadow hover:text-amber-250 transition-colors">
                                {box.indexLabel}
                              </h4>

                              <div className="text-2.5xl text-3xl filter drop-shadow group-hover:rotate-6 transition-transform">
                                {box.type === 'event' ? '🎁' : '📦'}
                              </div>
                            </div>
                          )}

                          {/* Beautiful Corner active beacon light */}
                          {!box.isOpened && (
                            <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 group-hover:bg-amber-400 animate-ping"></div>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Manage action layout lines */}
                    <div className="border-t border-slate-800 pt-6 mt-8 flex flex-col sm:flex-row justify-between items-center gap-3">
                      <div className="text-xs text-slate-400 font-medium">
                        Total {boxesGrid.filter(b => !b.isOpened).length} / {boxesGrid.length} unopened chests in pool remaining
                      </div>
                      <button
                        onClick={handleRegenerateGrid}
                        className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 active:scale-95 text-slate-950 text-xs font-black tracking-wider uppercase rounded-xl transition cursor-pointer flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" />
                        <span>Reset &amp; Refill Box Grid</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  
                  // 2. Active Opened Card Stage Overlay (Super Massive Reading Display)
                  <div className="bg-white text-slate-950 rounded-3xl p-6 md:p-8 shadow-2xl relative border border-slate-100 flex flex-col justify-between items-center min-h-[480px]">
                    
                    {/* Corner top label of student drawing details */}
                    <div className="w-full flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-200/80 mb-6">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-indigo-600 rounded-full animate-ping"></span>
                        <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Chest {activeBox.indexLabel} Unboxed by:</span>
                        <span className="text-xs font-black bg-indigo-600 text-white px-2 py-0.5 rounded-md">
                          {students[activeStudentIndex]?.name || 'Nobody'}
                        </span>
                      </div>
                      
                      <div className="text-xs font-semibold text-slate-500">
                        {activeBox.type === 'word' ? '🗣️ Phonics Verbal Read' : '✨ Mystery Event Action'}
                      </div>
                    </div>

                    {/* Render corresponding visual block depending on type */}
                    {activeBox.type === 'word' ? (
                      
                      // ================== WORD DISPLAY ELEMENT ==================
                      <div className="my-auto flex flex-col items-center py-6">
                        {/* Word string character displayed massive as a real school blackboard */}
                        <h3 className="text-7xl sm:text-8xl md:text-9xl font-black font-sans tracking-wide text-slate-950 border-b-6 border-dashed border-indigo-500/30 px-8 py-3.5 text-center leading-normal transition-transform duration-200 hover:scale-105 select-all">
                          {activeBox.contentValue}
                        </h3>

                        {/* Direct Pronunciation Sound Activator Key */}
                        <div className="mt-8 flex justify-center">
                          <button
                            onClick={() => speakWord(activeBox.contentValue)}
                            className="bg-indigo-600 hover:bg-indigo-700 hover:scale-105 active:scale-95 text-white px-6 py-3 rounded-2xl shadow-md transition-all text-sm font-black flex items-center gap-2.5 cursor-pointer leading-none"
                            title="Pronounce using slowed Native US accents"
                          >
                            <Volume2 className="w-4.5 h-4.5" />
                            <span>🔊 SPEAK PRONUNCIATION</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      
                      // ================== SPECIAL EVENTS TRIGGER BOX ==================
                      <div className="my-auto text-center py-6 w-full max-w-lg mx-auto p-4 rounded-3xl bg-slate-50 border border-slate-200 shadow-inner flex flex-col items-center">
                        
                        {/* Interactive Event Visual Emoji Graphics */}
                        <div className="text-6xl md:text-7xl filter drop-shadow animate-bounce mb-4 transition">
                          {activeBox.contentValue === 'chest' && '🎁💎'}
                          {activeBox.contentValue === 'rocket' && '🚀🔥'}
                          {activeBox.contentValue === 'swap' && '🔄💖'}
                          {activeBox.contentValue === 'bomb' && '💣💥⛈️'}
                          {activeBox.contentValue === 'burn_other' && '🔥⚡💀'}
                          {activeBox.contentValue === 'freeze_other' && '🥶❄️🏹'}
                          {activeBox.contentValue === 'ghost' && '👻💀'}
                        </div>

                        <h4 className="text-lg md:text-xl font-extrabold text-slate-900 leading-normal uppercase tracking-wider px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300/40 rounded-xl">
                          {activeBox.eventLabel}
                        </h4>

                        <p className="mt-3 text-sm md:text-base font-medium text-slate-600 leading-relaxed px-4">
                          {activeBox.eventDescription}
                        </p>

                        {/* If Interactive targeting action is active (swap, burn, freeze other) */}
                        {['swap', 'burn_other', 'freeze_other'].includes(activeBox.contentValue) && swappingStudent && (
                          <div className="mt-6 w-full bg-slate-100/65 p-4 rounded-2xl border border-slate-200 shadow-sm max-w-sm sm:max-w-md">
                            <span className="text-xs font-black text-indigo-800 uppercase tracking-wider block mb-3 text-center">
                              {activeBox.contentValue === 'swap' && "🔄 Choose a student to swap scores with:"}
                              {activeBox.contentValue === 'burn_other' && "🔥 Choose a student to deduct 10 points from:"}
                              {activeBox.contentValue === 'freeze_other' && "🥶 Choose a student to freeze their next turn:"}
                            </span>
                            
                            {swapCandidates.length === 0 ? (
                              <p className="text-xs text-slate-400 text-center py-2">No other players configured currently.</p>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1">
                                {swapCandidates.map(c => (
                                  <button
                                    key={c.id}
                                    onClick={() => executeEventActionOnTarget(c.id)}
                                    className="p-3 bg-white border border-slate-200 hover:border-indigo-500 hover:bg-slate-50 hover:scale-[1.02] shadow-sm rounded-xl text-left transition cursor-pointer text-xs flex justify-between items-center font-bold"
                                  >
                                    <span className="text-slate-855 flex items-center gap-1">
                                      <span>{c.name}</span>
                                      {c.isFrozen && <span className="text-[10px] text-sky-500 font-normal">❄️</span>}
                                    </span>
                                    <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-655 font-extrabold">{c.score} pts</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                        
                        <div className="text-xs text-slate-400 font-semibold uppercase mt-4">
                          *Score rules applied automatically to {students[activeStudentIndex]?.name}!*
                        </div>

                      </div>
                    )}

                    {/* Master Actions evaluation keys row */}
                    <div className="w-full border-t border-slate-100 pt-6 mt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
                      
                      {/* Left return action */}
                      <button
                        onClick={handleCloseActiveBox}
                        className="px-4.5 py-2.5 text-xs font-black text-slate-500 hover:text-slate-800 transition flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Go Back Grid</span>
                      </button>

                      {/* Right active scoring controller tool */}
                      {activeBox.type === 'word' ? (
                        <div className="flex gap-2 w-full sm:w-auto">
                          <button
                            onClick={() => handleScoreWordResult(false)}
                            className="flex-1 sm:flex-initial bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 px-5 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer active:scale-95 text-center"
                          >
                            👎 Keep Trying!
                          </button>
                          
                          <button
                            onClick={() => handleScoreWordResult(true)}
                            className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 text-white px-6 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer active:scale-95 text-center flex items-center justify-center gap-1.5"
                          >
                            <Check className="w-4 h-4 text-white" />
                            <span>👍 Mastered Correct! (+10 pts)</span>
                          </button>
                        </div>
                      ) : (
                        // Dismiss event layout
                        activeBox.contentValue !== 'swap' && (
                          <button
                            onClick={handleCloseActiveBox}
                            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-bold text-sm shadow-md transition active:scale-95 cursor-pointer text-center"
                          >
                            Next Round
                          </button>
                        )
                      )}

                    </div>

                  </div>
                )}

              </div>

              {/* LIVE LEADERBOARD STANDINGS PANEL (RIGHT COL) */}
              {showScoreboardPanel && (
                <div className="lg:col-span-4 bg-slate-950 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-amber-400" />
                      <span>Live Classroom Standings</span>
                    </h3>
                    
                    <span className="text-[10px] bg-indigo-900/60 text-indigo-300 border border-indigo-700 px-2 py-0.5 rounded font-mono font-bold">
                      {students.length} Playing
                    </span>
                  </div>

                  {/* Leaderboards List items */}
                  <div className="space-y-2 divide-y divide-slate-900 max-h-[360px] overflow-y-auto pr-1">
                    {leaderList.map((st, pos) => {
                      // Styling decorations for first place
                      const isFirst = pos === 0 && st.score > 0;
                      
                      return (
                        <div key={st.id} className="flex items-center justify-between pt-2.5 first:pt-0">
                          
                          <div className="flex items-center gap-2">
                            {/* Position Badge */}
                            <span className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-[10px] font-mono font-extrabold ${
                              isFirst 
                                ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300 animate-pulse' 
                                : pos === 1 && st.score > 0 
                                  ? 'bg-slate-300 text-slate-900' 
                                  : 'bg-slate-850 text-slate-400'
                            }`}>
                              {pos + 1}
                            </span>
                            
                            <div className="text-left">
                              <span className="text-xs font-bold text-slate-100 flex items-center gap-1">
                                <span>{st.name}</span>
                                {st.isFrozen && <span className="text-[9px] bg-sky-500 text-white rounded px-1">❄️</span>}
                                {st.hasRocketBoost && <span className="text-[9px] bg-amber-400 text-slate-950 rounded px-1 py-0.2 animate-pulse font-black">🚀 x2</span>}
                              </span>
                              <span className="text-[9px] text-slate-500 block">Attempts: {st.roundsCount} rounds</span>
                            </div>
                          </div>

                          {/* Editable student points trigger */}
                          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl p-1 px-2">
                            <button
                              onClick={() => handleQuickAdjustValue(st.id, -10)}
                              className="p-1 rounded text-slate-400 hover:text-slate-100 transition cursor-pointer"
                              title="Deduct 10 PTS"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            
                            <span className="text-xs font-black text-amber-300 font-mono w-8 text-center">
                              {st.score}
                            </span>
                            
                            <button
                              onClick={() => handleQuickAdjustValue(st.id, 10)}
                              className="p-1 rounded text-emerald-400 hover:text-emerald-300 transition cursor-pointer"
                              title="Award 10 PTS"
                            >
                              <Plus className="w-3 h-3" />
                            </button>

                            {/* Freeze toggle widget */}
                            <button
                              type="button"
                              onClick={() => toggleFreezeManual(st.id)}
                              className={`p-1 rounded text-[10px] transition font-bold leading-none ml-1 ${
                                st.isFrozen ? 'text-sky-400 hover:text-slate-400' : 'text-slate-500 hover:text-sky-400'
                              }`}
                              title={st.isFrozen ? 'Thaw student' : 'Freeze student turn'}
                            >
                              ❄️
                            </button>
                          </div>

                        </div>
                      );
                    })}
                  </div>

                  {/* Reset Scores action inside floating scoreboard */}
                  <div className="border-t border-slate-800 pt-3 flex justify-between items-center text-[10px] text-slate-500 font-semibold uppercase">
                    <span>Rankings Update Real-Time</span>
                    <button
                      type="button"
                      onClick={resetAllStudentScores}
                      className="text-slate-400 hover:text-rose-400 transition font-black cursor-pointer"
                    >
                      Clear scores &amp; reset
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

      </main>

      {/* --- FLOATING TOAST POPUPS FOR REALTIME CLASSROOM HIGHLIGHTS --- */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border-2 border-[#fcb045] text-white font-black text-sm p-4 px-6 rounded-2xl shadow-2xl flex items-center gap-3 select-none">
          <span className="text-2xl animate-bounce">⚡</span>
          <p className="tracking-wide leading-snug">{toastMessage}</p>
        </div>
      )}

      {/* --- FOOTER COPYRIGHT AND ATTRIBUTION INFO --- */}
      <footer className="shrink-0 bg-slate-950 text-slate-500 text-center py-5 border-t border-slate-900 text-xs mt-auto">
        <p className="font-semibold tracking-wide block">
          Designed for Classroom Projector/Smartboard Screen View.
        </p>
        <p className="text-[10px] text-slate-650 mt-1 leading-normal">
          Standard American English TTS integration • Responsive Interactive Reveal Engine
        </p>
      </footer>

    </div>
  );
}
