(function () {
  'use strict';

  const GAME_DURATION = 30;
  const TARGET_SCORE = 10;
  const SPAWN_INTERVAL = 900;
  const PIECE_LIFETIME = 2500;
  const GOOD_RATIO = 0.6;

  const SPRITES = {
    good: ['assets/good-1.png', 'assets/good-2.png', 'assets/good-3.png'],
    broken: ['assets/broken-1.png', 'assets/broken-2.png', 'assets/broken-3.png'],
  };

  const screens = {
    welcome: document.getElementById('welcome-screen'),
    game: document.getElementById('game-screen'),
    result: document.getElementById('result-screen'),
  };

  const startBtn = document.getElementById('start-btn');
  const replayBtn = document.getElementById('replay-btn');
  const timerEl = document.getElementById('timer');
  const scoreEl = document.getElementById('score');
  const gameArea = document.getElementById('game-area');
  const feedbackEl = document.getElementById('feedback');
  const resultIcon = document.getElementById('result-icon');
  const resultTitle = document.getElementById('result-title');
  const resultMessage = document.getElementById('result-message');
  const resultScore = document.getElementById('result-score');

  let score = 0;
  let timeLeft = GAME_DURATION;
  let timerId = null;
  let spawnId = null;
  let gameActive = false;

  /* ===== Sprites ===== */

  function getPieceSize() {
    const size = getComputedStyle(document.documentElement)
      .getPropertyValue('--piece-size')
      .trim();
    return parseInt(size, 10) || 180;
  }

  function pickSprite(type) {
    const list = SPRITES[type];
    return list[Math.floor(Math.random() * list.length)];
  }

  function createPieceImage(src, alt) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    img.className = 'piece-img';
    img.draggable = false;
    return img;
  }

  /* ===== Screen Management ===== */

  function showScreen(name) {
    Object.keys(screens).forEach(function (key) {
      screens[key].classList.toggle('active', key === name);
    });
  }

  /* ===== Game Logic ===== */

  function updateTimerDisplay() {
    timerEl.textContent = timeLeft;
    timerEl.classList.toggle('warning', timeLeft <= 10);
  }

  function updateScoreDisplay() {
    scoreEl.textContent = score;
    scoreEl.classList.remove('pulse');
    void scoreEl.offsetWidth;
    scoreEl.classList.add('pulse');
  }

  function showFeedback(text, isGood) {
    feedbackEl.textContent = text;
    feedbackEl.style.color = isGood ? 'var(--green-good)' : 'var(--red-broken)';
    feedbackEl.classList.add('show');
    setTimeout(function () {
      feedbackEl.classList.remove('show');
    }, 600);
  }

  function getRandomPosition() {
    const pieceSize = getPieceSize();
    const padding = 10;
    const maxX = gameArea.clientWidth - pieceSize - padding;
    const maxY = gameArea.clientHeight - pieceSize - padding;

    return {
      x: padding + Math.random() * Math.max(0, maxX),
      y: padding + Math.random() * Math.max(0, maxY),
    };
  }

  function spawnPiece() {
    if (!gameActive) return;

    const isGood = Math.random() < GOOD_RATIO;
    const pos = getRandomPosition();
    const spriteSrc = pickSprite(isGood ? 'good' : 'broken');

    const piece = document.createElement('div');
    piece.className = 'piece ' + (isGood ? 'good' : 'broken');
    piece.style.left = pos.x + 'px';
    piece.style.top = pos.y + 'px';
    piece.setAttribute('role', 'button');
    piece.setAttribute(
      'aria-label',
      isGood ? 'Pieza intacta — suma 1 punto' : 'Pieza rota — resta 1 punto'
    );

    if (!isGood) {
      piece.style.setProperty('--piece-rotation', (Math.random() * 16 - 8) + 'deg');
    }

    piece.appendChild(
      createPieceImage(
        spriteSrc,
        isGood ? 'Pieza de cerámica intacta' : 'Pieza de cerámica rota'
      )
    );

    piece.addEventListener('click', function onClick(e) {
      e.stopPropagation();
      if (piece.classList.contains('clicked') || !gameActive) return;

      piece.classList.add('clicked');

      if (isGood) {
        score += 1;
        showFeedback('+1 punto', true);
      } else {
        score = Math.max(0, score - 1);
        showFeedback('−1 punto', false);
      }

      updateScoreDisplay();

      if (score >= TARGET_SCORE) {
        endGame(true);
      }
    });

    gameArea.appendChild(piece);

    setTimeout(function () {
      if (piece.parentNode && !piece.classList.contains('clicked')) {
        piece.style.opacity = '0';
        setTimeout(function () {
          if (piece.parentNode) piece.parentNode.removeChild(piece);
        }, 300);
      }
    }, PIECE_LIFETIME);
  }

  function clearGameArea() {
    gameArea.innerHTML = '';
  }

  function stopTimers() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (spawnId) {
      clearInterval(spawnId);
      spawnId = null;
    }
  }

  function endGame(won) {
    if (!gameActive) return;
    gameActive = false;
    stopTimers();

    setTimeout(function () {
      showResult(won);
    }, 400);
  }

  function showResult(won) {
    if (won) {
      resultIcon.className = 'result-icon win';
      resultIcon.innerHTML =
        '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M12 24 L20 32 L36 16" stroke="#F5EDE3" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>';
      resultTitle.className = 'result-title win';
      resultTitle.textContent = '¡Victoria!';
      resultMessage.textContent =
        'Reuniste 10 piezas buenas. ¡Eres un experto en cerámica artesanal!';
    } else {
      resultIcon.className = 'result-icon lose';
      resultIcon.innerHTML =
        '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M16 16 L32 32 M32 16 L16 32" stroke="#F5EDE3" stroke-width="3" stroke-linecap="round"/>' +
        '</svg>';
      resultTitle.className = 'result-title lose';
      resultTitle.textContent = 'Tiempo agotado';
      resultMessage.textContent =
        'No alcanzaste las 10 piezas a tiempo. ¡Gracias por intentarlo!';
    }

    resultScore.textContent = 'Puntaje final: ' + score + ' / ' + TARGET_SCORE;
    showScreen('result');
  }

  function startGame() {
    score = 0;
    timeLeft = GAME_DURATION;
    gameActive = true;

    updateScoreDisplay();
    updateTimerDisplay();
    clearGameArea();
    showScreen('game');

    spawnPiece();

    spawnId = setInterval(spawnPiece, SPAWN_INTERVAL);

    timerId = setInterval(function () {
      timeLeft -= 1;
      updateTimerDisplay();

      if (timeLeft <= 0) {
        if (score >= TARGET_SCORE) {
          endGame(true);
        } else {
          endGame(false);
        }
      }
    }, 1000);
  }

  /* ===== Event Listeners ===== */

  startBtn.addEventListener('click', startGame);
  replayBtn.addEventListener('click', startGame);
})();
