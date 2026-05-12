/* ===================================================
   28微米计划 · 极密任务 — Game Logic
   =================================================== */

// ─── STATE ───────────────────────────────────────────
const G = {
    startTime: 0,
    level1Found: 0,
    level2Steps: [false, false, false],
    level3Pos: 0,
    level3Neg: 0,
    accuracy: 100,
    pendingRebuttal: null
};

// ─── DATA ─────────────────────────────────────────────
const DIFF_TOPICS = [
    { title: '28μm 超薄壁层', body: '赤尾铂金至薄采用 28 微米工艺，是头发丝直径的 1/3，打破日本垄断 45 年。' },
    { title: '无储精囊设计', body: '全新无储精囊结构，贴合感更自然，消除异物感，让亲密真正无隔阂。' },
    { title: '乳胶分子均匀分布', body: '制药级品控工艺使乳胶分子分布均匀，厚度误差 < 0.5μm，远超行业标准。' },
    { title: '表面润滑涂层', body: '医药级润滑配方，专利涂层技术，全程舒适，经皮肤安全性测试认证。' },
    { title: '材质韧性强化', body: '15 项国家发明专利支撑，铂金系列抗拉强度提升 40%，极薄却更可靠。' }
];

// Generate random positions (15-85% range to avoid edges)
function generateRandomPoints(count) {
    const points = [];
    const minDist = 18; // minimum distance between points
    for (let i = 0; i < count; i++) {
        let attempts = 0;
        let pos;
        do {
            pos = {
                x: 15 + Math.random() * 70, // 15% - 85%
                y: 15 + Math.random() * 70
            };
            attempts++;
        } while (attempts < 50 && points.some(p => Math.hypot(p.x - pos.x, p.y - pos.y) < minDist));
        points.push(pos);
    }
    return points;
}

// Puzzle config: 3 rows x 3 cols = 9 pieces
// Row 0: 7,8,% (78%) | Row 1: 4,5,% (45%) | Row 2: 6,2,% (62%)
const PUZZLE_ANSWER = [
    ['7', '8', '%'],
    ['4', '5', '%'],
    ['6', '2', '%']
];
const PUZZLE_PIECES = ['7', '8', '%', '4', '5', '%', '6', '2', '%', '0', '1', '2', '3', '9']; // 9 needed + 4 distractors

const PATENT_BADGES = [0, 2, 4, 6, 8]; // 9格中哪些是徽章
const PATENT_EMOJIS = ['🧪', '⚗️', '🔬', '🛡️', '💊', '🔩', '📋', '🧬', '🏅'];
const PATENT_LABELS = ['实验室', '化学', '显微', '防护', '医药', '精工', '认证', '基因', '专利'];

const POS_MSGS = [
    '国货之光 🇨🇳', '真的好薄！', '赤尾yyds', '28微米绝了',
    '支持国产', '质感超好', '终于超日货了', '买了不后悔',
    '技术太强了', '这才叫科技', '中国智造加油', '安心感满分'
];
const NEG_MSGS = [
    { text: '肯定没日本好用', rebuttal: '谣言', fact: '赤尾铂金至薄以 <strong>28μm</strong> 打破日本 45 年垄断纪录，入选《Men\'s Health》<strong>全球十大超薄</strong>，已获权威认证。' },
    { text: '国产能有啥专利', rebuttal: '数据说话', fact: '赤尾已获得 <strong>15 项国家发明专利</strong>，建立独属中国的"赤尾红科技"技术体系。' },
    { text: '感觉质量一般', rebuttal: '制药级品控', fact: '全系产品遵循 <strong>药品研发与生产标准</strong>，以"实验室级严谨"保障安全，非普通器械级可比。' },
    { text: '不会是假数据吧', rebuttal: '权威认证', fact: '获新华网、人民日报等权威关注；天猫 <strong>年度科技创新品牌</strong>，数据可溯可查。' },
    { text: '这价格不值', rebuttal: '价值对等', fact: '赤尾铂金至薄集 <strong>28μm+15专利+制药级品控</strong> 于一身，代表中国顶级技术水准。' },
    { text: '国产就是差点意思', rebuttal: '中国智造', fact: '赤尾从"跟跑"到"领跑"，<strong>打破日本 45 年垄断</strong>，这就是中国自研科技实力的证明。' }
];

const KNOWLEDGE = {
    L1: { icon: '🔬', title: '28微米——中国的新标准', body: '赤尾铂金至薄厚度仅 <strong>28μm = 头发丝的 1/3</strong><br>打破日本垄断 45 年，入选《Men\'s Health》全球十大超薄' },
    L2: { icon: '⚗️', title: '制药级品控 · 15项专利', body: '全系产品遵循药品研发标准<br>拥有 <strong>15 项国家发明专利</strong><br>制药级严谨，守护每一次亲密' },
    L3: { icon: '🏆', title: '从跟跑到领跑', body: '赤尾红科技让中国在两性健康领域<br>实现了 <strong>从"中国制造"到"中国智造"</strong> 的跨越' }
};

// (ranking data removed — replaced by story timeline)

// ─── UTILS ────────────────────────────────────────────
let toastTimer;
function toast(msg, type = '') {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = 'show ' + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.className = '', 2000);
}

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function renderDots(containerId, total, current) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';
    for (let i = 0; i < total; i++) {
        const d = document.createElement('div');
        d.className = 'dot' + (i < current ? ' done' : i === current ? ' active' : '');
        el.appendChild(d);
    }
}

function showKnowledge(key, cb) {
    const d = KNOWLEDGE[key];
    document.getElementById('kp-icon').textContent = d.icon;
    document.getElementById('kp-title').textContent = d.title;
    document.getElementById('kp-body').innerHTML = d.body;
    document.getElementById('knowledge-popup').classList.add('active');
    document.getElementById('kp-btn').onclick = () => {
        document.getElementById('knowledge-popup').classList.remove('active');
        cb && cb();
    };
}

// ─── INTRO ────────────────────────────────────────────
function initIntro() {
    const num = document.getElementById('intro-num');
    const desc = document.getElementById('intro-desc');
    const btn = document.getElementById('intro-btn');
    let n = 45;
    const t = setInterval(() => {
        n--;
        num.textContent = n;
        if (n <= 0) {
            clearInterval(t);
            num.style.transition = 'all 0.5s';
            num.style.color = '#fff';
            num.textContent = '28';
            setTimeout(() => {
                num.style.color = 'var(--red)';
                desc.style.animation = 'fadeIn 1s forwards';
                btn.style.animation = 'fadeIn 1s 0.3s forwards';
            }, 400);
        }
    }, 70);
    btn.onclick = () => {
        G.startTime = Date.now();
        initCipher();
        showScreen('cipher-screen');
    };
}

// ─── CIPHER ───────────────────────────────────────────
function initCipher() {
    renderDots('progress-dots', 4, 0);
    const msg = '任务代号：极密计划\n目标：捍卫赤尾28微米技术机密\n\n请输入四位解密码以解锁任务...\n\n> _';
    const el = document.getElementById('cipher-msg');
    let i = 0;
    el.textContent = '';
    const t = setInterval(() => {
        el.textContent = msg.slice(0, i++) + '▌';
        if (i > msg.length) clearInterval(t);
    }, 30);

    const digits = [0, 1, 2, 3].map(i => document.getElementById('d' + i));
    digits.forEach((d, idx) => {
        d.value = '';
        d.oninput = () => {
            d.value = d.value.replace(/[^0-9]/g, '').slice(0, 1);
            if (d.value && idx < 3) digits[idx + 1].focus();
            if (digits.every(x => x.value)) checkCipher(digits);
        };
        d.onkeydown = e => { if (e.key === 'Backspace' && !d.value && idx > 0) digits[idx - 1].focus(); };
    });
    setTimeout(() => digits[0].focus(), 1500);
}

function checkCipher(digits) {
    const code = digits.map(d => d.value).join('');
    if (code === '2815') { // 28微米 + 15专利
        toast('解密成功 ✓', 'success');
        setTimeout(() => { initLevel1(); showScreen('level1-screen'); }, 800);
    } else {
        const wrap = document.querySelector('.cipher-inputs');
        wrap.classList.add('cipher-wrong');
        setTimeout(() => wrap.classList.remove('cipher-wrong'), 400);
        digits.forEach(d => d.value = '');
        digits[0].focus();
        G.accuracy = Math.max(60, G.accuracy - 5);
        toast('密码错误，再试一次', 'error');
    }
}

// ─── LEVEL 1: MICROSCOPE ──────────────────────────────
let microTimer, microSec = 60;
let level1Queue = []; // remaining topics to spawn
let level1Spawned = []; // already spawned points

function initLevel1() {
    renderDots('progress-dots1', 4, 1);
    G.level1Found = 0;
    microSec = 60;
    document.getElementById('found-count').textContent = '0';
    document.getElementById('diff-cards').innerHTML = '';

    // Draw cell patterns via canvas
    drawCells('micro-left', false);
    drawCells('micro-right', true);

    // Slider logic
    const stage = document.getElementById('slider-stage');
    const divider = document.getElementById('micro-divider');
    const handle = document.getElementById('micro-handle');
    const rightImg = document.getElementById('micro-right');
    let dragging = false;

    function setPos(x) {
        const rect = stage.getBoundingClientRect();
        const pct = Math.max(10, Math.min(90, (x - rect.left) / rect.width * 100));
        divider.style.left = pct + '%';
        handle.style.left = pct + '%';
        rightImg.style.clipPath = `inset(0 0 0 ${pct}%)`;
    }
    stage.addEventListener('mousedown', e => { dragging = true; setPos(e.clientX); });
    stage.addEventListener('touchstart', e => { dragging = true; setPos(e.touches[0].clientX); }, { passive: true });
    window.addEventListener('mousemove', e => { if (dragging) setPos(e.clientX); });
    window.addEventListener('touchmove', e => { if (dragging) setPos(e.touches[0].clientX); }, { passive: true });
    window.addEventListener('mouseup', () => dragging = false);
    window.addEventListener('touchend', () => dragging = false);

    // Clear existing points
    const existingPoints = stage.querySelectorAll('.diff-point');
    existingPoints.forEach(p => p.remove());

    // Prepare queue: shuffle topics
    level1Queue = [...DIFF_TOPICS].sort(() => Math.random() - 0.5);
    level1Spawned = [];

    // Spawn first point
    spawnNextPoint();

    // Timer
    clearInterval(microTimer);
    const timerEl = document.getElementById('micro-timer');
    timerEl.textContent = microSec;
    timerEl.classList.remove('danger');
    microTimer = setInterval(() => {
        microSec--;
        timerEl.textContent = microSec;
        if (microSec <= 10) timerEl.classList.add('danger');
        if (microSec <= 0) {
            clearInterval(microTimer);
            G.accuracy = Math.max(50, G.accuracy - 20);
            toast('时间到！继续下一关', 'error');
            setTimeout(() => showKnowledge('L1', () => { initLevel2(); showScreen('level2-screen'); }), 600);
        }
    }, 1000);
}

function spawnNextPoint() {
    if (level1Queue.length === 0) return;
    
    const stage = document.getElementById('slider-stage');
    const topic = level1Queue.shift();
    
    // Generate random position, avoiding existing points
    let pos;
    let attempts = 0;
    do {
        pos = {
            x: 15 + Math.random() * 70,
            y: 15 + Math.random() * 70
        };
        attempts++;
    } while (attempts < 50 && level1Spawned.some(p => Math.hypot(p.x - pos.x, p.y - pos.y) < 18));
    
    level1Spawned.push(pos);
    
    const el = document.createElement('div');
    el.className = 'diff-point';
    el.style.left = pos.x + '%';
    el.style.top = pos.y + '%';
    el.dataset.found = '0';
    el.style.animation = 'pointPopIn 0.4s ease';
    el.onclick = () => {
        if (el.dataset.found === '1') return;
        el.dataset.found = '1';
        el.classList.add('found');
        G.level1Found++;
        document.getElementById('found-count').textContent = G.level1Found;

        // Show card
        const card = document.createElement('div');
        card.className = 'diff-card visible fade-up';
        card.innerHTML = `<div class="diff-card-title">✓ ${topic.title}</div><div class="diff-card-body">${topic.body}</div>`;
        document.getElementById('diff-cards').appendChild(card);

        if (G.level1Found >= 5) {
            clearInterval(microTimer);
            setTimeout(() => showKnowledge('L1', () => { initLevel2(); showScreen('level2-screen'); }), 400);
        } else {
            // Spawn next point immediately
            spawnNextPoint();
        }
    };
    stage.appendChild(el);
}

function drawCells(id, isChiwei) {
    const container = document.getElementById(id);
    container.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.width = 340; canvas.height = 300;
    canvas.style.width = '100%'; canvas.style.height = '100%';
    const ctx = canvas.getContext('2d');

    // Background gradient
    if (isChiwei) {
        const g = ctx.createRadialGradient(170, 150, 20, 170, 150, 150);
        g.addColorStop(0, '#2a0010'); g.addColorStop(1, '#12000a');
        ctx.fillStyle = g;
    } else {
        const g = ctx.createRadialGradient(170, 150, 20, 170, 150, 150);
        g.addColorStop(0, '#0d0520'); g.addColorStop(1, '#0a0a12');
        ctx.fillStyle = g;
    }
    ctx.fillRect(0, 0, 340, 300);

    // Grid lines
    ctx.strokeStyle = isChiwei ? 'rgba(230,0,18,0.08)' : 'rgba(100,100,180,0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 340; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 300); ctx.stroke(); }
    for (let y = 0; y < 300; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(340, y); ctx.stroke(); }

    // Cells
    const cells = isChiwei
        ? [{x:60,y:70,r:22},{x:140,y:110,r:18},{x:220,y:65,r:25},{x:90,y:190,r:20},{x:200,y:180,r:19},{x:280,y:130,r:23},{x:165,y:240,r:17},{x:310,y:220,r:15}]
        : [{x:55,y:75,r:28},{x:145,y:115,r:32},{x:215,y:60,r:35},{x:85,y:195,r:30},{x:205,y:185,r:31},{x:275,y:135,r:29},{x:160,y:245,r:26},{x:305,y:215,r:27}];

    cells.forEach(c => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        if (isChiwei) {
            const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
            g.addColorStop(0, 'rgba(230,0,18,0.6)'); g.addColorStop(0.7, 'rgba(230,0,18,0.15)'); g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
        } else {
            const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
            g.addColorStop(0, 'rgba(100,100,220,0.5)'); g.addColorStop(0.7, 'rgba(100,100,220,0.1)'); g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
        }
        ctx.fill();
        ctx.strokeStyle = isChiwei ? 'rgba(230,0,18,0.5)' : 'rgba(100,100,220,0.3)';
        ctx.lineWidth = isChiwei ? 1 : 2;
        ctx.stroke();
    });

    // Thickness indicator
    if (isChiwei) {
        ctx.fillStyle = 'rgba(230,0,18,0.9)';
        ctx.font = 'bold 11px Courier New';
        ctx.fillText('28μm ◄', 240, 290);
    } else {
        ctx.fillStyle = 'rgba(150,150,200,0.6)';
        ctx.font = '11px Courier New';
        ctx.fillText('45μm+', 245, 290);
    }
    container.appendChild(canvas);
}

// ─── LEVEL 2: PRODUCTION ──────────────────────────────
function initLevel2() {
    renderDots('progress-dots2', 4, 2);
    G.level2Steps = [false, false, false];
    initStep1();
}

function initStep1() {
    const pool = document.getElementById('puzzle-pool');
    pool.innerHTML = '';
    
    // Clear slots
    document.querySelectorAll('.puzzle-slot').forEach(s => {
        s.innerHTML = '';
        s.classList.remove('filled', 'correct');
        s.dataset.value = '';
    });
    
    // Create shuffled pieces
    const pieces = [...PUZZLE_PIECES].sort(() => Math.random() - 0.5);
    pieces.forEach(val => {
        const p = document.createElement('div');
        p.className = 'puzzle-piece';
        p.textContent = val;
        p.dataset.value = val;
        p.draggable = true;
        
        // Drag events
        p.ondragstart = (e) => {
            e.dataTransfer.setData('text/plain', val);
            e.dataTransfer.setData('piece-id', p.dataset.pieceId || Math.random().toString(36));
            p.classList.add('dragging');
        };
        p.ondragend = () => p.classList.remove('dragging');
        
        // Touch support
        p.ontouchstart = handleTouchStart;
        p.ontouchmove = handleTouchMove;
        p.ontouchend = handleTouchEnd;
        
        pool.appendChild(p);
    });
    
    // Slot drop zones
    document.querySelectorAll('.puzzle-slot').forEach(slot => {
        slot.ondragover = (e) => e.preventDefault();
        slot.ondrop = (e) => {
            e.preventDefault();
            const val = e.dataTransfer.getData('text/plain');
            dropPieceToSlot(val, slot);
        };
        slot.onclick = () => {
            // Click to return piece to pool
            if (slot.dataset.value) {
                returnPieceToPool(slot.dataset.value);
                slot.innerHTML = '';
                slot.classList.remove('filled');
                slot.dataset.value = '';
            }
        };
    });
    
    document.getElementById('puzzle-confirm').onclick = checkPuzzle;
}

let draggedPiece = null, touchOffset = {x:0, y:0};

function handleTouchStart(e) {
    draggedPiece = e.target;
    const touch = e.touches[0];
    const rect = draggedPiece.getBoundingClientRect();
    touchOffset.x = touch.clientX - rect.left;
    touchOffset.y = touch.clientY - rect.top;
    draggedPiece.classList.add('dragging');
}

function handleTouchMove(e) {
    if (!draggedPiece) return;
    e.preventDefault();
    const touch = e.touches[0];
    draggedPiece.style.position = 'fixed';
    draggedPiece.style.zIndex = '1000';
    draggedPiece.style.left = (touch.clientX - touchOffset.x) + 'px';
    draggedPiece.style.top = (touch.clientY - touchOffset.y) + 'px';
}

function handleTouchEnd(e) {
    if (!draggedPiece) return;
    const touch = e.changedTouches[0];
    draggedPiece.style.position = '';
    draggedPiece.style.zIndex = '';
    draggedPiece.style.left = '';
    draggedPiece.style.top = '';
    draggedPiece.classList.remove('dragging');
    
    // Find drop target
    const slots = document.querySelectorAll('.puzzle-slot');
    for (const slot of slots) {
        const rect = slot.getBoundingClientRect();
        if (touch.clientX >= rect.left && touch.clientX <= rect.right &&
            touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
            dropPieceToSlot(draggedPiece.dataset.value, slot);
            break;
        }
    }
    draggedPiece = null;
}

function dropPieceToSlot(val, slot) {
    // If slot already has piece, return it
    if (slot.dataset.value) {
        returnPieceToPool(slot.dataset.value);
    }
    
    // Remove from pool
    const poolPiece = document.querySelector(`.puzzle-piece[data-value="${val}"]:not(.placed)`);
    if (poolPiece) poolPiece.classList.add('placed');
    
    // Place in slot
    slot.textContent = val;
    slot.dataset.value = val;
    slot.classList.add('filled');
}

function returnPieceToPool(val) {
    const placed = document.querySelector(`.puzzle-piece[data-value="${val}"].placed`);
    if (placed) placed.classList.remove('placed');
}

function checkPuzzle() {
    const slots = document.querySelectorAll('.puzzle-slot');
    let allFilled = true;
    let allCorrect = true;
    
    slots.forEach((slot, idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        const val = slot.dataset.value;
        const correct = PUZZLE_ANSWER[row][col];
        
        if (!val) {
            allFilled = false;
        } else if (val === correct) {
            slot.classList.add('correct');
        } else {
            allCorrect = false;
            slot.classList.remove('correct');
        }
    });
    
    if (!allFilled) {
        toast('还有空位，请填满所有格子', 'error');
        return;
    }
    
    if (allCorrect) {
        completeStep(1);
        toast('配方还原成功 ✓', 'success');
    } else {
        G.accuracy = Math.max(50, G.accuracy - 10);
        toast('配方有误，红色数字位置不对', 'error');
        // Clear wrong slots after delay
        setTimeout(() => {
            document.querySelectorAll('.puzzle-slot:not(.correct)').forEach(slot => {
                if (slot.dataset.value) {
                    returnPieceToPool(slot.dataset.value);
                    slot.innerHTML = '';
                    slot.classList.remove('filled');
                    slot.dataset.value = '';
                }
            });
        }, 800);
    }
}

let flashTimer, flashNum, flashActive = false, flashDone = false;
function initStep2() {
    flashDone = false;
    const display = document.getElementById('flash-display');
    const btn = document.getElementById('flash-btn');
    const hint = document.getElementById('flash-hint');
    display.textContent = '--';
    display.classList.remove('correct');
    btn.disabled = false;
    hint.textContent = '准备好了吗？数字即将开始闪烁...';

    setTimeout(() => {
        hint.textContent = '看到 28 时，立刻按下按钮！';
        flashActive = true;
        let count = 0, targetShown = false;
        const nums = [35, 42, 51, 29, 38, 28, 44, 33, 28, 47, 28, 36]; // 28出现3次
        let ni = 0;
        flashTimer = setInterval(() => {
            if (!flashActive) return;
            flashNum = nums[ni % nums.length];
            display.textContent = flashNum;
            ni++;
            count++;
            if (count > 15) {
                clearInterval(flashTimer);
                flashActive = false;
                if (!flashDone) {
                    hint.textContent = '没有捕捉到！重新开始';
                    G.accuracy = Math.max(50, G.accuracy - 10);
                    setTimeout(initStep2, 1500);
                }
            }
        }, 400);
    }, 1200);

    btn.onclick = () => {
        if (!flashActive) return;
        if (flashNum === 28) {
            flashDone = true;
            flashActive = false;
            clearInterval(flashTimer);
            display.textContent = '28';
            display.classList.add('correct');
            hint.textContent = '完美！捕捉到 28μm ✓';
            btn.disabled = true;
            setTimeout(() => completeStep(2), 800);
        } else {
            hint.textContent = `捕捉了 ${flashNum}μm，不是目标值！`;
            G.accuracy = Math.max(50, G.accuracy - 8);
            toast('不是28！继续观察', 'error');
        }
    };
}

function initStep3() {
    const grid = document.getElementById('patent-grid');
    grid.innerHTML = '';
    document.getElementById('patent-hint').textContent = '记住专利徽章的位置！';

    // 固定9格：5个徽章位置随机分配
    const positions = [...Array(9).keys()];
    const shuffled = [...positions].sort(() => Math.random() - 0.5);
    const badgePositions = new Set(shuffled.slice(0, 5));

    // 第一阶段：全部翻开，展示内容
    const cards = [];
    positions.forEach(i => {
        const card = document.createElement('div');
        card.className = 'patent-card flipped';
        const isBadge = badgePositions.has(i);
        card.dataset.badge = isBadge ? '1' : '0';
        card.dataset.index = i;
        if (isBadge) {
            card.classList.add('badge');
            card.innerHTML = `<span style="font-size:24px;">🏅</span><div class="patent-card-label">专利徽章</div>`;
        } else {
            const emojiIdx = i % PATENT_EMOJIS.length;
            card.innerHTML = `<span style="font-size:24px;">${PATENT_EMOJIS[emojiIdx]}</span><div class="patent-card-label">${PATENT_LABELS[emojiIdx]}</div>`;
        }
        grid.appendChild(card);
        cards.push(card);
    });

    // 2秒后翻回背面并打乱顺序
    let countdown = 2;
    const countEl = document.getElementById('patent-hint');
    countEl.textContent = `记住位置！${countdown} 秒后翻背...`;
    const cTimer = setInterval(() => {
        countdown--;
        if (countdown > 0) {
            countEl.textContent = `记住位置！${countdown} 秒后翻背...`;
        } else {
            clearInterval(cTimer);
            countEl.textContent = '翻背中...';
            // 翻回背面
            cards.forEach(c => {
                c.classList.remove('flipped', 'badge');
                c.innerHTML = `<span style="font-size:24px;">❓</span><div class="patent-card-label">?</div>`;
            });

            // 打乱DOM顺序（视觉洗牌）
            setTimeout(() => {
                const shuffledCards = [...cards].sort(() => Math.random() - 0.5);
                shuffledCards.forEach(c => grid.appendChild(c));
                countEl.textContent = '翻开卡片，找出5枚专利徽章！';

                // 第二阶段：玩家点击猜测
                let foundBadges = 0;
                let wrongCount = 0;
                shuffledCards.forEach(card => {
                    card.onclick = () => {
                        if (card.classList.contains('flipped')) return;
                        card.classList.add('flipped');
                        const isBadge = card.dataset.badge === '1';
                        const idx = parseInt(card.dataset.index);
                        if (isBadge) {
                            card.classList.add('badge');
                            card.innerHTML = `<span style="font-size:24px;">🏅</span><div class="patent-card-label">专利徽章</div>`;
                            foundBadges++;
                            countEl.textContent = `已找到 ${foundBadges}/5 枚徽章`;
                            toast(`找到专利徽章 ${foundBadges}/5 ✓`, 'success');
                            if (foundBadges >= 5) setTimeout(() => completeStep(3), 600);
                        } else {
                            const emojiIdx = idx % PATENT_EMOJIS.length;
                            card.innerHTML = `<span style="font-size:24px;">${PATENT_EMOJIS[emojiIdx]}</span><div class="patent-card-label">${PATENT_LABELS[emojiIdx]}</div>`;
                            wrongCount++;
                            G.accuracy = Math.max(50, G.accuracy - 4);
                            toast('不是徽章，继续找！', 'error');
                        }
                    };
                });
            }, 600);
        }
    }, 1000);
}

function completeStep(step) {
    G.level2Steps[step - 1] = true;
    const statusEl = document.getElementById('step' + step + '-status');
    statusEl.classList.add('done');
    statusEl.textContent = '✓';
    document.getElementById('step' + step).classList.remove('active');
    document.getElementById('step' + step).classList.add('done');

    if (step === 1) {
        document.getElementById('step2').classList.add('active');
        initStep2();
    } else if (step === 2) {
        document.getElementById('step3').classList.add('active');
        initStep3();
    } else if (step === 3) {
        const completeBtn = document.getElementById('prod-complete');
        completeBtn.style.display = 'block';
        completeBtn.classList.add('fade-up');
        completeBtn.onclick = () => showKnowledge('L2', () => { initLevel3(); showScreen('level3-screen'); });
    }
}

// ─── LEVEL 3: BULLET ──────────────────────────────────
let bulletInterval, bulletNegShown = new Set();

function initLevel3() {
    renderDots('progress-dots3', 4, 3);
    G.level3Pos = 0; G.level3Neg = 0;
    document.getElementById('pos-count').textContent = '0';
    document.getElementById('neg-count').textContent = '0';
    document.getElementById('pos-bar').style.width = '0%';
    document.getElementById('neg-bar').style.width = '0%';
    document.getElementById('pos-bar-num').textContent = '0';
    document.getElementById('neg-bar-num').textContent = '0';
    document.getElementById('bullet-field').innerHTML = '';
    bulletNegShown.clear();

    document.getElementById('rebuttal-btn').onclick = () => {
        document.getElementById('rebuttal-popup').classList.remove('active');
    };

    let tick = 0;
    clearInterval(bulletInterval);
    bulletInterval = setInterval(() => {
        tick++;
        spawnBullet(tick);
        checkBulletWin();
    }, 1200);
}

function spawnBullet(tick) {
    const field = document.getElementById('bullet-field');
    const rect = field.getBoundingClientRect();
    const isNeg = Math.random() < 0.4 && G.level3Neg < 5;
    const data = isNeg
        ? NEG_MSGS[Math.floor(Math.random() * NEG_MSGS.length)]
        : { text: POS_MSGS[Math.floor(Math.random() * POS_MSGS.length)] };

    const el = document.createElement('div');
    el.className = 'bullet-msg ' + (isNeg ? 'negative' : 'positive');
    el.textContent = data.text;

    const top = Math.random() * (rect.height - 60);
    el.style.top = top + 'px';
    el.style.left = '100%';
    el.style.transition = 'left 5s linear';

    el.onclick = () => {
        if (el.classList.contains('clicked')) return;
        el.classList.add('clicked');
        if (isNeg) {
            G.level3Neg++;
            document.getElementById('neg-count').textContent = G.level3Neg;
            document.getElementById('neg-bar-num').textContent = G.level3Neg;
            document.getElementById('neg-bar').style.width = (G.level3Neg / 5 * 50) + '%';
            // Show rebuttal
            document.getElementById('rebuttal-claim').textContent = '"' + data.text + '"';
            document.getElementById('rebuttal-fact').innerHTML = data.fact;
            document.getElementById('rebuttal-popup').classList.add('active');
        } else {
            G.level3Pos++;
            document.getElementById('pos-count').textContent = G.level3Pos;
            document.getElementById('pos-bar-num').textContent = G.level3Pos;
            document.getElementById('pos-bar').style.width = (G.level3Pos / 10 * 50) + '%';
            toast('+1 好评收集', 'success');
        }
        checkBulletWin();
    };

    field.appendChild(el);
    requestAnimationFrame(() => { el.style.left = '-200px'; });

    setTimeout(() => {
        if (!el.classList.contains('clicked')) el.classList.add('missed');
        setTimeout(() => el.remove(), 300);
    }, 5200);
}

function checkBulletWin() {
    if (G.level3Pos >= 10 && G.level3Neg >= 5) {
        clearInterval(bulletInterval);
        setTimeout(() => showKnowledge('L3', () => showFinal()), 300);
    }
}

// ─── FINAL ────────────────────────────────────────────
const STORY_STEPS = [
    { year: '2016', icon: '🔬', title: '突破开始', body: '赤尾研发团队历时3年，成功突破28微米超薄工艺壁垒' },
    { year: '2018', icon: '📜', title: '专利矩阵', body: '15项国家发明专利正式授权，建立赤尾红科技核心壁垒' },
    { year: '2020', icon: '💊', title: '制药级品控', body: '以药品研发标准管控生产线，远超行业器械级标准' },
    { year: '2022', icon: '🏆', title: '全球认证', body: '入选《Men\'s Health》全球十大超薄，中国品牌首次登榜' },
    { year: 'NOW', icon: '🇨🇳', title: '中国智造', body: '28微米——中国人自己的超薄标准<br><strong>赤尾红科技 · 让爱在探索中增进</strong>' }
];

function showFinal() {
    showScreen('final-screen');
    const elapsed = Math.floor((Date.now() - G.startTime) / 1000);
    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(elapsed % 60).padStart(2, '0');

    // Grade based on time + accuracy
    const elapsedSec = Math.floor((Date.now() - G.startTime) / 1000);
    let grade, gradeLabel;
    if (elapsedSec <= 60 && G.accuracy >= 95) {
        grade = 'SSS';
        gradeLabel = '极密任务 · 传奇完成';
    } else if (elapsedSec <= 90 && G.accuracy >= 85) {
        grade = 'SS';
        gradeLabel = '极密任务 · 卓越完成';
    } else if (elapsedSec <= 120 && G.accuracy >= 75) {
        grade = 'S';
        gradeLabel = '极密任务 · 完美完成';
    } else if (elapsedSec <= 180 && G.accuracy >= 60) {
        grade = 'A';
        gradeLabel = '极密任务 · 优秀完成';
    } else if (G.accuracy >= 50) {
        grade = 'B';
        gradeLabel = '极密任务 · 完成';
    } else {
        grade = 'C';
        gradeLabel = '极密任务 · 勉强完成';
    }

    // Story timeline animation (replaces ranking board)
    const board = document.getElementById('story-board');
    board.innerHTML = '';
    STORY_STEPS.forEach((step, idx) => {
        const row = document.createElement('div');
        row.className = 'story-row';
        row.style.opacity = '0';
        row.style.transform = 'translateY(16px)';
        row.innerHTML = `
            <div class="story-year">${step.year}</div>
            <div class="story-dot"></div>
            <div class="story-content">
                <div class="story-title">${step.icon} ${step.title}</div>
                <div class="story-body">${step.body}</div>
            </div>`;
        board.appendChild(row);
        setTimeout(() => {
            row.style.transition = 'opacity 0.5s, transform 0.5s';
            row.style.opacity = '1';
            row.style.transform = 'translateY(0)';
        }, idx * 300 + 100);
    });

    // Cert
    setTimeout(() => {
        document.getElementById('cert-grade').textContent = grade;
        document.getElementById('cert-grade-label').textContent = gradeLabel[grade];
        document.getElementById('cert-time').textContent = `${mins}:${secs}`;
        document.getElementById('cert-accuracy').textContent = G.accuracy + '%';
        document.getElementById('cert-number').textContent = 'AGENT NO.' + String(Math.floor(Math.random() * 9000) + 1000);
    }, STORY_STEPS.length * 300 + 200);

    document.getElementById('share-btn').onclick = () => {
        const text = `我完成了赤尾28微米计划极密任务！等级 ${grade} · 精准度 ${G.accuracy}% · 用时 ${mins}:${secs}\n#赤尾红科技 #28微米 #中国智造`;
        if (navigator.share) {
            navigator.share({ title: '28微米计划 · 极密任务', text, url: location.href });
        } else {
            navigator.clipboard.writeText(text).then(() => toast('分享文案已复制 ✓', 'success'));
        }
    };
}

// ─── BOOT ─────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', initIntro);
