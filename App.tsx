import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, Position, Difficulty, Ball, Fielder } from './types';
import { 
  PITCH_WIDTH, PITCH_HEIGHT, BATSMAN_WIDTH, BATSMAN_HEIGHT, BALL_SIZE, 
  STUMPS_WIDTH, STUMPS_HEIGHT, MAX_WICKETS, BALL_START_Y, BATSMAN_START_Y,
  STUMPS_Y, BAT_SWING_DURATION, HIT_SPEED_MULTIPLIER, MESSAGE_DURATION, DIFFICULTY_SETTINGS,
  FIELDER_SIZE, NUM_FIELDERS
} from './constants';

// --- HELPER SVGs ---
const BatIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 mr-2">
    <path d="M14.75 2.502a.75.75 0 00-1.06-.002l-6.25 6.25a.75.75 0 000 1.06l8.5 8.5a.75.75 0 001.06 0l6.25-6.25a.75.75 0 000-1.06l-8.5-8.5zm-2.12 1.122L5.87 10.384l.707.707 6.75-6.75-.707-.707z" />
  </svg>
);
const WicketIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-red-400">
    <path fillRule="evenodd" d="M8.25 3.75a.75.75 0 01.75.75v14.25a.75.75 0 01-1.5 0V4.5a.75.75 0 01.75-.75zM15.75 3.75a.75.75 0 01.75.75v14.25a.75.75 0 01-1.5 0V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
    <path d="M12 2.25a.75.75 0 01.75.75v14.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75z" />
  </svg>
);


// --- UI COMPONENTS ---

const Scoreboard: React.FC<{ score: number; wickets: number }> = ({ score, wickets }) => (
  <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-gray-800 bg-opacity-70 text-white p-4 rounded-xl shadow-lg w-64 text-center z-20">
    <div className="flex justify-around items-center">
      <div>
        <div className="text-sm font-semibold uppercase text-gray-300">Score</div>
        <div className="text-4xl font-bold text-green-400">{score}</div>
      </div>
      <div>
        <div className="text-sm font-semibold uppercase text-gray-300">Wickets</div>
        <div className="flex items-center justify-center mt-2 space-x-1">
          {Array.from({ length: MAX_WICKETS }).map((_, i) => (
            <div key={i} className={`w-3 h-3 rounded-full ${i < wickets ? 'bg-red-500' : 'bg-gray-500'}`}></div>
          ))}
        </div>
        <div className="text-lg font-bold text-red-400">{wickets} / {MAX_WICKETS}</div>
      </div>
    </div>
  </div>
);

const GameMessage: React.FC<{ message: string | null }> = ({ message }) => {
  if (!message) return null;
  const color = message === 'OUT!' ? 'text-red-500' : 'text-yellow-300';
  return (
    <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-6xl font-extrabold ${color} drop-shadow-lg animate-ping-pong z-30`}>
      {message}
    </div>
  );
};

const StartScreen: React.FC<{ onStart: (difficulty: Difficulty) => void }> = ({ onStart }) => (
  <div className="w-full h-full flex flex-col justify-center items-center bg-green-800 text-white text-center p-8">
    <h1 className="text-6xl font-bold mb-4">Cricket Batter Challenge</h1>
    <p className="text-xl mb-8 max-w-lg">Step up to the crease and show your batting skills!</p>
    <div className="bg-gray-900 bg-opacity-50 p-6 rounded-lg mb-8">
      <h2 className="text-2xl font-semibold mb-4">Controls</h2>
      <p className="mb-2"><span className="font-bold bg-gray-700 px-2 py-1 rounded">W, A, S, D</span> to Move</p>
      <p><span className="font-bold bg-gray-700 px-2 py-1 rounded">SPACE</span> to Hit</p>
    </div>
    <div className="w-full max-w-md">
      <h3 className="text-2xl font-semibold mb-4">Select Difficulty</h3>
      <div className="flex flex-col sm:flex-row justify-center space-y-4 sm:space-y-0 sm:space-x-4">
        {(Object.keys(DIFFICULTY_SETTINGS) as unknown as (keyof typeof DIFFICULTY_SETTINGS)[]).map((level) => {
          const settings = DIFFICULTY_SETTINGS[level];
          return (
            <button
              key={settings.label}
              onClick={() => onStart(level)}
              className={`w-full flex items-center justify-center text-white font-bold py-4 px-8 rounded-full text-2xl transition-transform transform hover:scale-105 ${settings.color}`}
            >
              <BatIcon />
              {settings.label}
            </button>
          )
        })}
      </div>
    </div>
  </div>
);

const GameOverScreen: React.FC<{ score: number; onRestart: () => void }> = ({ score, onRestart }) => (
  <div className="w-full h-full flex flex-col justify-center items-center bg-gray-900 text-white text-center p-8">
    <h1 className="text-5xl font-bold mb-2">Game Over</h1>
    <p className="text-xl mb-6">Your final score is</p>
    <p className="text-8xl font-extrabold text-green-400 mb-10">{score}</p>
    <button
      onClick={onRestart}
      className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-full text-xl transition-transform transform hover:scale-105"
    >
      Play Again
    </button>
  </div>
);


// --- GAME COMPONENT ---

const Game: React.FC<{ 
  setScore: (updater: (prev: number) => number) => void; 
  setWickets: (updater: (prev: number) => number) => void; 
  setGameState: (state: GameState) => void; 
  difficulty: Difficulty;
}> = ({ setScore, setWickets, setGameState, difficulty }) => {
  const [batsmanPos, setBatsmanPos] = useState<Position>({ x: PITCH_WIDTH / 2, y: BATSMAN_START_Y });
  const [balls, setBalls] = useState<Ball[]>([]);
  const [fielders, setFielders] = useState<Fielder[]>([]);
  const [isSwinging, setIsSwinging] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  
  const gameLoopRef = useRef<number | null>(null);
  const keysPressed = useRef<Record<string, boolean>>({});
  const nextBallId = useRef(0);
  
  const difficultySettings = DIFFICULTY_SETTINGS[difficulty];

  const showMessage = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), MESSAGE_DURATION);
  };

  const spawnBall = useCallback(() => {
    const randomX = (Math.random() - 0.5) * 0.5; // Slight deviation
    const startX = PITCH_WIDTH / 2 + (Math.random() - 0.5) * 50;
    
    const newBall: Ball = {
      id: nextBallId.current++,
      pos: { x: startX, y: BALL_START_Y },
      velocity: { x: randomX, y: difficultySettings.ballSpeed },
    };
    setBalls(prev => [...prev, newBall]);
  }, [difficultySettings.ballSpeed]);

  const gameTick = useCallback(() => {
    setBalls(prevBalls => {
      const updatedBalls: Ball[] = [];
      let wicketFellThisTick = false;

      for (const ball of prevBalls) {
        let currentBall: Ball | null = { ...ball, pos: { x: ball.pos.x + ball.velocity.x, y: ball.pos.y + ball.velocity.y } };

        // Check for hit
        const hitBox = { x: batsmanPos.x - BATSMAN_WIDTH / 2, y: batsmanPos.y, width: BATSMAN_WIDTH, height: 20 };
        if (isSwinging && ball.velocity.y > 0 &&
            currentBall.pos.x > hitBox.x && currentBall.pos.x < hitBox.x + hitBox.width &&
            currentBall.pos.y > hitBox.y && currentBall.pos.y < hitBox.y + hitBox.height) {
          
          const hitStrength = Math.random() * 0.5 + 0.8;
          const hitAngle = (currentBall.pos.x - batsmanPos.x) / (BATSMAN_WIDTH / 2);
          
          currentBall.velocity = {
            x: hitAngle * 5,
            y: -difficultySettings.ballSpeed * HIT_SPEED_MULTIPLIER * hitStrength
          };
          const runs = Math.abs(hitAngle) > 0.7 ? 6 : 4;
          setScore(prev => prev + runs);
          showMessage(`${runs}!`);
        }

        // Check for fielder collision
        for (const fielder of fielders) {
          const dx = currentBall.pos.x - fielder.pos.x;
          const dy = currentBall.pos.y - fielder.pos.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < (BALL_SIZE / 2 + FIELDER_SIZE / 2)) {
            setScore(prev => prev + 1);
            showMessage('1 Run');
            currentBall = null; // Remove ball
            break; 
          }
        }
        if (!currentBall) continue;


        // Check for out (hit stumps)
        const stumpsHitBox = { left: PITCH_WIDTH / 2 - STUMPS_WIDTH / 2, right: PITCH_WIDTH / 2 + STUMPS_WIDTH / 2 };
        if (currentBall.pos.y > STUMPS_Y && currentBall.pos.y < STUMPS_Y + STUMPS_HEIGHT &&
            currentBall.pos.x > stumpsHitBox.left && currentBall.pos.x < stumpsHitBox.right) {
          
          if (!wicketFellThisTick) {
            wicketFellThisTick = true;
            showMessage("OUT!");
            setWickets(prev => {
              const newWickets = prev + 1;
              if (newWickets >= MAX_WICKETS) {
                setTimeout(() => setGameState(GameState.GameOver), 1000);
              }
              return newWickets;
            });
          }
          currentBall = null; // Remove ball
        }
        if (!currentBall) continue;

        // Check if ball is out of bounds
        if (currentBall.pos.y < -50 || currentBall.pos.y > PITCH_HEIGHT + 50 || currentBall.pos.x < -50 || currentBall.pos.x > PITCH_WIDTH + 50) {
          currentBall = null; // Remove ball
        }

        if (currentBall) {
          updatedBalls.push(currentBall);
        }
      }
      return updatedBalls;
    });
  }, [batsmanPos.x, batsmanPos.y, isSwinging, fielders, difficultySettings.ballSpeed, setScore, setWickets, setGameState]);

  useEffect(() => {
    // Generate fielder positions
    const newFielders: Fielder[] = [];
    for (let i = 0; i < NUM_FIELDERS; i++) {
        const angle = (Math.PI * 1.5) + (Math.random() * Math.PI) - (Math.PI / 2); // Spread in front
        const radius = PITCH_HEIGHT / 2.5 + Math.random() * (PITCH_HEIGHT / 3);
        newFielders.push({
            id: i,
            pos: {
                x: PITCH_WIDTH / 2 + Math.sin(angle) * radius * 0.7,
                y: PITCH_HEIGHT - BATSMAN_HEIGHT - 50 - Math.cos(angle) * radius
            }
        });
    }
    setFielders(newFielders);
  }, []);

  useEffect(() => {
    gameLoopRef.current = requestAnimationFrame(function loop() {
      gameTick();
      gameLoopRef.current = requestAnimationFrame(loop);
    });
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [gameTick]);
  
  useEffect(() => {
    const ballSpawner = setInterval(spawnBall, difficultySettings.ballSpawnRate);
    return () => clearInterval(ballSpawner);
  }, [spawnBall, difficultySettings.ballSpawnRate]);

  useEffect(() => {
      const moveSpeed = difficultySettings.batsmanSpeed;
      const updateMovement = () => {
        setBatsmanPos(prev => {
            let newX = prev.x;
            let newY = prev.y;
            if (keysPressed.current['w'] || keysPressed.current['ArrowUp']) newY -= moveSpeed;
            if (keysPressed.current['s'] || keysPressed.current['ArrowDown']) newY += moveSpeed;
            if (keysPressed.current['a'] || keysPressed.current['ArrowLeft']) newX -= moveSpeed;
            if (keysPressed.current['d'] || keysPressed.current['ArrowRight']) newX += moveSpeed;

            newX = Math.max(BATSMAN_WIDTH / 2, Math.min(PITCH_WIDTH - BATSMAN_WIDTH / 2, newX));
            newY = Math.max(PITCH_HEIGHT / 2, Math.min(PITCH_HEIGHT - BATSMAN_HEIGHT, newY));

            return { x: newX, y: newY };
        });
      };
      
      const interval = setInterval(updateMovement, 16);
      return () => clearInterval(interval);
  }, [difficultySettings.batsmanSpeed]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = true;
      if (e.code === 'Space' && !isSwinging) {
        setIsSwinging(true);
        setTimeout(() => setIsSwinging(false), BAT_SWING_DURATION);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isSwinging]);

  return (
    <div className="relative w-full h-full flex justify-center items-center overflow-hidden bg-green-700 font-sans">
      <div 
        className="relative bg-yellow-800 border-8 border-white overflow-hidden shadow-2xl"
        style={{ width: PITCH_WIDTH, height: PITCH_HEIGHT }}
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-2 bg-white bg-opacity-50"></div>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-2 bg-white bg-opacity-50"></div>
        <div className="absolute top-1/2 left-0 w-full h-1 bg-white bg-opacity-50"></div>
        <div 
            className="absolute left-1/2 -translate-x-1/2 bg-white bg-opacity-70"
            style={{ width: STUMPS_WIDTH, height: STUMPS_HEIGHT, top: STUMPS_Y }}
        >
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-800"></div>
          <div className="absolute right-0 top-0 bottom-0 w-1 bg-gray-800"></div>
          <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-1 bg-gray-800"></div>
          <div className="absolute left-0 right-0 top-0 h-1 bg-gray-800"></div>
        </div>

        {/* Fielders */}
        {fielders.map(fielder => (
          <div 
            key={fielder.id}
            className="absolute bg-red-500 rounded-full border-2 border-white flex items-center justify-center text-white text-xs font-bold"
            style={{ 
              width: FIELDER_SIZE, height: FIELDER_SIZE,
              left: fielder.pos.x - FIELDER_SIZE / 2, 
              top: fielder.pos.y - FIELDER_SIZE / 2,
            }}
          >
            F
          </div>
        ))}
        
        {/* Batsman */}
        <div
          className="absolute"
          style={{ 
            width: BATSMAN_WIDTH, height: BATSMAN_HEIGHT,
            left: batsmanPos.x - BATSMAN_WIDTH / 2, 
            top: batsmanPos.y,
            transition: 'transform 0.1s linear',
          }}
        >
          <div className="w-full h-full bg-blue-500 rounded-t-full rounded-b-lg border-2 border-white flex justify-center items-end pb-1 text-white font-bold">YOU</div>
          <div 
            className="absolute bottom-0 left-1/2 w-4 h-24 bg-yellow-600 rounded origin-top transition-transform duration-100 ease-in-out border-2 border-black"
            style={{ transform: isSwinging ? 'translateX(-50%) rotate(-60deg)' : 'translateX(-50%) rotate(0deg)'}}
          ></div>
        </div>
        
        {/* Balls */}
        {balls.map(ball => (
           <div 
            key={ball.id}
            className="absolute bg-red-600 rounded-full border-2 border-black shadow-md"
            style={{ 
              width: BALL_SIZE, height: BALL_SIZE,
              left: ball.pos.x - BALL_SIZE / 2, 
              top: ball.pos.y - BALL_SIZE / 2,
            }}
          ></div>
        ))}
      </div>
      <GameMessage message={message} />
    </div>
  );
};


// --- MAIN APP ---

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.Idle);
  const [score, setScore] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.Medium);

  const startGame = (selectedDifficulty: Difficulty) => {
    setScore(0);
    setWickets(0);
    setDifficulty(selectedDifficulty);
    setGameState(GameState.Playing);
  };
  
  const restartGame = () => {
    setGameState(GameState.Idle);
  };

  const renderContent = () => {
    switch (gameState) {
      case GameState.Playing:
        return <Game setScore={setScore} setWickets={setWickets} setGameState={setGameState} difficulty={difficulty} />;
      case GameState.GameOver:
        return <GameOverScreen score={score} onRestart={restartGame} />;
      case GameState.Idle:
      default:
        return <StartScreen onStart={startGame} />;
    }
  };

  return (
    <main className="bg-gray-900 w-screen h-screen flex flex-col items-center justify-center font-sans">
      <div className="w-full h-full max-w-screen-lg max-h-screen-lg aspect-[9/16] lg:aspect-video relative shadow-2xl">
        {gameState === GameState.Playing && <Scoreboard score={score} wickets={wickets} />}
        {renderContent()}
      </div>
    </main>
  );
};

export default App;
