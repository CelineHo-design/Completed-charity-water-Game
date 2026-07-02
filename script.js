// Water Hero - game core

const TILE = { EMPTY:0, ROCK:1, MUD:2, VILLAGE:3, START:4, PENALTY:5, ITEM:6 };

const SOUND_FILES = {
  click: 'audio/click.wav',
  collect: 'audio/collect.wav',
  miss: 'audio/miss.wav',
  win: 'audio/win.wav'
};

const MILESTONES = [
  { threshold: 10, text: 'Halfway there!' },
  { threshold: 30, text: 'Keep going!' },
  { threshold: 60, text: 'You are unstoppable!' },
  { threshold: 100, text: 'Village champion!' }
];

const levels = [
  {
    title: 'Village Path',
    width:7, height:7,
    moves: 28,
    tiles: [
      [0,0,1,1,0,2,0],
      [0,1,2,1,6,1,0],
      [0,1,0,1,0,1,0],
      [4,0,0,1,5,0,3],
      [0,0,0,1,2,1,0],
      [0,1,0,0,0,0,6],
      [0,0,0,1,0,1,0]
    ],
    player: { x:0, y:3 }
  },
  {
    title: 'Rocky Ridge',
    width:7,height:7,
    moves:26,
    tiles:[
      [0,0,0,1,0,0,0],
      [0,1,0,1,0,1,0],
      [0,5,0,1,2,1,0],
      [4,0,0,1,0,0,3],
      [0,1,0,1,2,1,0],
      [0,0,0,0,0,0,0],
      [0,1,2,1,0,1,0]
    ],
    player:{ x:0,y:3 }
  },
  {
    title: 'Spring Crossing',
    width:7,height:7,
    moves:30,
    tiles:[
      [0,1,0,1,0,0,0],
      [0,1,2,1,2,1,0],
      [0,0,0,0,0,1,0],
      [4,0,1,1,0,0,3],
      [0,0,2,0,2,0,0],
      [0,1,0,1,0,1,0],
      [0,0,0,1,0,0,0]
    ],
    player:{ x:0,y:3 }
  },
  {
    title: 'Forest Channel',
    width:7,height:7,
    moves:28,
    tiles:[
      [0,1,0,1,0,1,0],
      [0,2,0,1,2,1,0],
      [0,0,0,0,0,0,0],
      [4,1,1,1,0,5,3],
      [0,0,2,1,0,1,0],
      [0,1,0,1,0,1,0],
      [0,0,0,1,0,0,0]
    ],
    player:{ x:0,y:3 }
  },
  {
    title: 'Cliffside Push',
    width:7,height:7,
    moves:24,
    tiles:[
      [0,1,0,1,0,1,0],
      [0,1,5,1,5,1,0],
      [0,0,0,0,0,0,0],
      [4,0,1,1,1,0,3],
      [0,1,0,1,2,1,0],
      [0,1,0,0,0,0,0],
      [0,0,0,1,0,0,0]
    ],
    player:{ x:0,y:3 }
  }
];

const DIFFICULTIES = {
  easy: { label:'Easy', movesMultiplier:1.2, obstacleClear:true, scoreMultiplier:0.8 },
  normal: { label:'Normal', movesMultiplier:1, obstacleClear:false, scoreMultiplier:1 },
  hard: { label:'Hard', movesMultiplier:0.8, obstacleClear:false, scoreMultiplier:1.3 }
};

const state = {
  levelIndex: 0,
  difficulty:'normal',
  grid: null,
  player: {x:0,y:0},
  movesLeft: 0,
  totalScore: 0,
  levelScore: 0,
  animating: false,
  milestonesReached: new Set()
};

// DOM refs
const $ = selector => document.querySelector(selector);
const gridContainer = $('#grid-container');
const playScreen = $('#play-screen');
const startScreen = $('#start-screen');

function saveProgress(){
  localStorage.setItem('waterHero.progress', JSON.stringify({ totalScore: state.totalScore, levelIndex: state.levelIndex }));
}
function loadProgress(){
  const raw = localStorage.getItem('waterHero.progress');
  if (!raw) return;
  try{ const obj = JSON.parse(raw); state.totalScore = obj.totalScore||0; state.levelIndex = obj.levelIndex||0; }catch(e){}
}

function startLevel(index){
  state.levelIndex = index%levels.length;
  const lvl = levels[state.levelIndex];
  const diff = DIFFICULTIES[state.difficulty];
  state.movesLeft = Math.max(5, Math.floor(lvl.moves * diff.movesMultiplier));
  state.levelScore = 0;
  state.grid = lvl.tiles.map(r=>r.slice());
  state.player = { x: lvl.player.x, y: lvl.player.y };
  renderLevel();
  showScreen('play');
  $('#milestone-banner').classList.remove('active');
  checkMilestones();
}

function renderLevel(){
  const lvl = levels[state.levelIndex];
  const difficulty = DIFFICULTIES[state.difficulty];
  $('#level-title').textContent = lvl.title + ` (Level ${state.levelIndex+1})`;
  $('#difficulty-display').textContent = difficulty.label;
  $('#moves-remaining').textContent = state.movesLeft;
  $('#total-score').textContent = state.totalScore;
  $('#level-score').textContent = state.levelScore; 

  // grid element
  const cols = lvl.width;
  const rows = lvl.height;
  gridContainer.innerHTML = '';
  const gridEl = document.createElement('div');
  gridEl.className = 'grid';
  gridEl.style.gridTemplateColumns = `repeat(${cols}, auto)`;

  for (let y=0;y<rows;y++){
    for (let x=0;x<cols;x++){
      const tileType = state.grid[y][x];
      const cell = document.createElement('div');
      cell.className = 'tile';
      cell.dataset.x = x; cell.dataset.y = y;
      if (x === state.player.x && y === state.player.y){
        cell.classList.add('player');
        cell.textContent = '💧';
      } else if (tileType === TILE.ROCK) { cell.classList.add('rock'); cell.textContent='⛰'; }
      else if (tileType === TILE.MUD) { cell.classList.add('mud'); cell.textContent='!'; }
      else if (tileType === TILE.VILLAGE){ cell.classList.add('village'); cell.textContent='🏠'; }
      else if (tileType === TILE.PENALTY){ cell.classList.add('mud'); cell.textContent='!'; }
      else if (tileType === TILE.ITEM){ cell.classList.add('item'); cell.textContent='💎'; }
      else { cell.classList.add('empty'); cell.textContent=''; }
      gridEl.appendChild(cell);
    }
  }
  gridContainer.appendChild(gridEl);
}

function showScreen(name){
  startScreen.classList.toggle('active', name==='start');
  playScreen.classList.toggle('active', name==='play');
}

function canMoveTo(x,y){
  const lvl = levels[state.levelIndex];
  if (x<0||y<0||x>=lvl.width||y>=lvl.height) return false;
  const t = state.grid[y][x];
  if (t===TILE.ROCK) return false;
  return true;
}

function movePlayer(dx,dy){
  if (state.animating) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  const lvl = levels[state.levelIndex];
  if (!canMoveTo(nx,ny)) return; // blocked
  const tile = state.grid[ny][nx];
  const cost = tile===TILE.MUD?2:1;
  if (state.movesLeft < cost) { state.movesLeft = 0; updateMoves(); checkLose(); return; }
  state.player.x = nx; state.player.y = ny;
  state.movesLeft -= cost;
  updateMoves();
  if (tile===TILE.ITEM){ collectItem(nx, ny); }
  if (tile===TILE.PENALTY || tile===TILE.MUD){ handleSpecialTile(tile); }
  if (tile===TILE.PENALTY){ removeObstacle(nx, ny); }
  if (tile===TILE.MUD && DIFFICULTIES[state.difficulty].obstacleClear){ removeObstacle(nx, ny); }
  renderLevel();
  checkWin();
}

// handle special tiles after move
function handleSpecialTile(tile){
  const t = tile !== undefined ? tile : state.grid[state.player.y][state.player.x];
  if (t === TILE.PENALTY || t === TILE.MUD){
    const penalty = t === TILE.PENALTY ? 10 : 5;
    state.totalScore = Math.max(0, state.totalScore - penalty);
    state.levelScore = Math.max(0, state.levelScore - penalty);
    showFloatingText(state.player.x, state.player.y, `-${penalty}`, '#ff8c8c');
    $('#total-score').textContent = state.totalScore;
    $('#level-score').textContent = state.levelScore;
    saveProgress();
    playSound('miss');
  }
}

function removeObstacle(x,y){
  if (state.grid[y][x]===TILE.MUD || state.grid[y][x]===TILE.PENALTY){
    state.grid[y][x] = TILE.EMPTY;
    const cell = gridContainer.querySelector(`.tile[data-x='${x}'][data-y='${y}']`);
    if (cell){ cell.className = 'tile empty'; cell.textContent = ''; cell.classList.add('cleared');
      setTimeout(()=> cell.classList.remove('cleared'), 600);
    }
  }
}

function showFloatingText(x,y,text,color){
  const cell = gridContainer.querySelector(`.tile[data-x='${x}'][data-y='${y}']`);
  if (!cell) return;
  const r = cell.getBoundingClientRect();
  const el = document.createElement('div');
  el.style.position='fixed';
  el.style.left = (r.left + r.width/2) + 'px';
  el.style.top = (r.top + r.height/2) + 'px';
  el.style.color = color || '#ffddde';
  el.style.fontWeight='700';
  el.style.transform='translate(-50%,-50%)';
  el.style.pointerEvents='none';
  el.style.zIndex='1000';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(()=>{ el.style.transition='all 900ms ease'; el.style.transform='translate(-50%,-160%)'; el.style.opacity='0'; },20);
  setTimeout(()=>el.remove(),1200);
}

function updateMoves(){ $('#moves-remaining').textContent = state.movesLeft; }

function checkWin(){
  const t = state.grid[state.player.y][state.player.x];
  if (t===TILE.VILLAGE){
    const difficulty = DIFFICULTIES[state.difficulty];
    const base = 100;
    const bonus = state.movesLeft * 10;
    const rawTotal = base + bonus;
    const total = Math.floor(rawTotal * difficulty.scoreMultiplier);
    state.levelScore += total;
    state.totalScore += total;
    $('#base-score').textContent = `+${base}`;
    $('#moves-bonus').textContent = `+${bonus}`;
    $('#win-total').textContent = `+${total}`;
    $('#level-score').textContent = state.levelScore;
    $('#total-score').textContent = state.totalScore;
    saveProgress();
    showModal('win');
    playSound('win');
    celebrate();
    checkMilestones();
  }
}

function checkLose(){
  if (state.movesLeft<=0){ showModal('lose'); }
}

function showModal(which){
  if (which==='lose'){
    $('#modal-lose').setAttribute('aria-hidden','false');
  } else {
    $('#modal-win').setAttribute('aria-hidden','false');
  }
}
function hideModals(){
  $('#modal-lose').setAttribute('aria-hidden','true');
  $('#modal-win').setAttribute('aria-hidden','true');
}

function playSound(name){
  if (!SOUND_FILES[name]) return;
  try{
    const audio = new Audio(SOUND_FILES[name]);
    audio.currentTime = 0;
    audio.play();
  }catch(e){ }
}

function collectItem(x,y){
  state.grid[y][x] = TILE.EMPTY;
  const value = 20;
  state.totalScore += value;
  state.levelScore += value;
  $('#total-score').textContent = state.totalScore;
  $('#level-score').textContent = state.levelScore;
  showFloatingText(x, y, `+${value}`, '#8ef9ff');
  saveProgress();
  playSound('collect');
  checkMilestones();
}

function checkMilestones(){
  MILESTONES.forEach(ms => {
    if (state.totalScore >= ms.threshold && !state.milestonesReached.has(ms.threshold)){
      state.milestonesReached.add(ms.threshold);
      showMilestoneMessage(ms.text);
    }
  });
}

function showMilestoneMessage(message){
  const banner = $('#milestone-banner');
  banner.textContent = message;
  banner.classList.add('active');
  clearTimeout(banner.hideTimer);
  banner.hideTimer = setTimeout(()=> banner.classList.remove('active'), 2400);
}

// Input handlers
window.addEventListener('keydown', e=>{
  const k = e.key.toLowerCase();
  if (['arrowup','w'].includes(e.key) || k==='w') { e.preventDefault(); movePlayer(0,-1); }
  else if (['arrowdown','s'].includes(e.key) || k==='s') { e.preventDefault(); movePlayer(0,1); }
  else if (['arrowleft','a'].includes(e.key) || k==='a') { e.preventDefault(); movePlayer(-1,0); }
  else if (['arrowright','d'].includes(e.key) || k==='d') { e.preventDefault(); movePlayer(1,0); }
});

// On-screen controls
document.addEventListener('click', e=>{
  const dir = e.target.closest('.dir');
  if (dir){
    playSound('click');
    const d = dir.dataset.dir;
    if (d==='up') movePlayer(0,-1);
    if (d==='down') movePlayer(0,1);
    if (d==='left') movePlayer(-1,0);
    if (d==='right') movePlayer(1,0);
  }
});

// UI buttons
$('#play-btn').addEventListener('click', ()=>{ playSound('click'); startLevel(state.levelIndex); });
$('#retry-btn').addEventListener('click', ()=>{ playSound('click'); hideModals(); startLevel(state.levelIndex); });
$('#home-from-lose').addEventListener('click', ()=>{ playSound('click'); hideModals(); showScreen('start'); });
$('#home-from-win').addEventListener('click', ()=>{ playSound('click'); hideModals(); showScreen('start'); });
$('#next-level').addEventListener('click', ()=>{ playSound('click'); hideModals(); startLevel(state.levelIndex+1); });
$('#reset-game').addEventListener('click', ()=>{ playSound('click'); localStorage.removeItem('waterHero.progress'); state.totalScore=0; state.levelIndex=0; state.milestonesReached.clear(); $('#total-score').textContent=0; renderLevelButtons(); showScreen('start'); });

// celebrate - simple confetti
function celebrate(){
  // play a short celebratory chime
  playWinSound();
  const colors = ['#FFD166','#EF476F','#06D6A0','#118AB2','#06AED5'];
  const count = 80;
  for (let i=0;i<count;i++){
    const el = document.createElement('div'); el.className='confetti-piece';
    el.style.left = Math.random()*100 + '%';
    el.style.background = colors[Math.floor(Math.random()*colors.length)];
    el.style.width = (6+Math.random()*14)+'px'; el.style.height = (8+Math.random()*16)+'px';
    el.style.opacity = 0.95;
    const dur = 1800 + Math.floor(Math.random()*1600);
    el.style.animationDuration = dur + 'ms';
    el.style.transform = `translateY(-10vh) rotate(${Math.random()*360}deg)`;
    document.body.appendChild(el);
    setTimeout(()=>el.remove(), dur + 200);
  }
}

// small WebAudio chime for the win celebration
function playWinSound(){
  try{
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o1.type = 'sine'; o2.type = 'triangle';
    o1.frequency.setValueAtTime(660, now);
    o2.frequency.setValueAtTime(880, now);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    o1.connect(g); o2.connect(g); g.connect(ctx.destination);
    o1.start(now); o2.start(now);
    o1.stop(now + 1.4); o2.stop(now + 1.4);
  }catch(e){ /* ignore if Audio API not available or blocked */ }
}

// difficulty buttons
function renderDifficultyOptions(){
  const wrap = $('#difficulty-options'); wrap.innerHTML='';
  Object.entries(DIFFICULTIES).forEach(([key,diff])=>{
    const button = document.createElement('button');
    button.className = `level-btn difficulty-btn${state.difficulty===key?' active':''}`;
    button.textContent = diff.label;
    button.addEventListener('click', ()=>{
      state.difficulty = key;
      document.querySelectorAll('.difficulty-btn').forEach(btn=>btn.classList.remove('active'));
      button.classList.add('active');
      $('#difficulty-display').textContent = diff.label;
    });
    wrap.appendChild(button);
  });
}

// level buttons
function renderLevelButtons(){
  const wrap = $('#level-buttons'); wrap.innerHTML='';
  levels.forEach((l,i)=>{
    const b = document.createElement('button'); b.className='level-btn'; b.textContent = i+1; b.addEventListener('click', ()=> startLevel(i));
    wrap.appendChild(b);
  });
}

// init
loadProgress(); renderDifficultyOptions(); renderLevelButtons(); showScreen('start');


