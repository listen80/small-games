var mines = function(){

	var config = {
		width: 40,
		height: 20,
		mines: 140
	}

	var LOADING_RESOURCES = [
		'images/1.png', 'images/2.png', 'images/3.png', 'images/4.png',
		'images/5.png', 'images/6.png', 'images/7.png', 'images/8.png',
		'images/flag.jpg', 'images/mine.jpg', 'images/mine_right.jpg', 'images/mine_wrong.jpg',
		'images/win.jpg', 'images/lose.jpg'
	]

	var MIN_LOAD_TIME = 600;

	var LIMITS = {
		width: { min: 9, max: 40 },
		height: { min: 9, max: 24 },
		mineMinDensity: 0.08,
		mineMaxDensity: 0.35,
		mineSafe: 9
	}

	var levelConfig = {
		width: 40,
		height: 20,
		mines: 140
	}

	var game_arr = [];
	var gameStatus = 0; // 0 进行中, 1 胜利, -1 失败
	var w, h, mines, flags, safeLeft, isFirst, initStatus;
	var game;
	var mode = 'open'; // 'open' 翻开 | 'flag' 插旗（触屏）
	var timerId = null;
	var seconds = 0;

	var menuEl, mineCountEl, modeBtn, timerEl, startBtn, levelEl;

	function start(_) {
		setConfig(_)
		if(!initStatus) {
			initStatus = true;
			bindDom();
		}

		w = config.width,
		h = config.height,
		mines = config.mines;

		game_arr = [];
		gameStatus = 0;
		flags = mines;
		safeLeft = w * h - mines;
		isFirst = 1;

		stopTimer();
		seconds = 0;
		renderTimer();

		setInfo();
		createDom();
		createArr();
		fitCell();
	}

	/* 按列数与视口宽度自适应格子尺寸，窄屏贴合、宽盘保留横滑兜底 */
	function fitCell() {
		if(!game) return;
		var gap = 3;
		var avail = Math.max(240, window.innerWidth - 40);
		var isMobile = avail <= 640;
		var min = isMobile ? 18 : 24;
		var max = isMobile ? 30 : 40;
		var cellAvail = avail - (w - 1) * gap;
		var cell = Math.min(max, Math.max(min, Math.floor(cellAvail / w)));
		game.style.setProperty('--cell', cell + 'px');
		game.style.setProperty('--gap', gap + 'px');
	}

	function setConfig(_config) {
		if(typeof _config === "object") {
			var w = _config.width || _config.w || config.width,
			h = _config.height || _config.h || config.height,
			mines = _config.mines || _config.m || config.mines;

			if(!(mines < w * h) || !(mines > 0)) {
				return '配置错误';
			}
		} else if(typeof _config === "number") {
			var w = config.width,
			h = config.height,
			mines = _config;
			if(!(mines < w * h) || !(mines > 0)) {
				return '配置错误';
			}
		} else {
			return config;
		}
		return config = {
			width: w,
			height: h,
			mines: mines
		}
	}

	function createDom() {
		game.innerHTML = '';
		var div = document.createDocumentFragment();
		for (var j = 0; j < h; j++) {
			var ul = document.createElement('ul');
			for (var i = 0; i < w; i++) {
				var li = document.createElement('li');
				li.x = i;
				li.y = j;
				li.tabIndex = 0;
				li.setAttribute('role', 'button');
				li.setAttribute('aria-label', '第 ' + (j + 1) + ' 行第 ' + (i + 1) + ' 列');
				li.style.setProperty('--d', (j + i) * 4 + 'ms');
				ul.appendChild(li);
			}
			div.appendChild(ul);
		}
		game.appendChild(div);
	}

	function createArr() {
		game_arr = [];
		for (var j = 0; j < h; j++) {
			var arr = [];
			for (var i = 0; i < w; i++) {
				arr.push({})
			}
			game_arr.push(arr);
		}
	}

	function shuffle(arr) {
		for (var i = arr.length - 1; i > 0; i--) {
			var k = rand(i + 1);
			var t = arr[i];
			arr[i] = arr[k];
			arr[k] = t;
		}
	}

	function createMap(y, x) {
		// 首击安全区：起点及其 8 邻域不布雷，保证首点开出生一片
		var safe = {};
		for (var dy = -1; dy <= 1; dy++) {
			for (var dx = -1; dx <= 1; dx++) {
				var ny = y + dy, nx = x + dx;
				if (exist(ny, nx)) safe[ny + ',' + nx] = 1;
			}
		}
		var candidates = [];
		for (var j = 0; j < h; j++) {
			for (var i = 0; i < w; i++) {
				if (!safe[j + ',' + i]) candidates.push([j, i]);
			}
		}
		shuffle(candidates);
		for (var m = 0; m < mines; m++) {
			game_arr[candidates[m][0]][candidates[m][1]].num = -1;
		}
		for (var j2 = 0; j2 < h; j2++) {
			for (var i2 = 0; i2 < w; i2++) {
				var el = game_arr[j2][i2];
				if (typeof el.num === 'undefined') {
					el.num = getNum(j2, i2);
				}
			}
		}
	}

	function rand(n) {
		return Math.floor(Math.random() * n);
	}

	function exist(y, x) {
		return y >= 0 && y < h && x >= 0 && x < w;
	}

	function getMines(y, x) {
		if(exist(y, x)) {
			if(game_arr[y][x].num === -1) {
				return 1;
			}
		}
		return 0;
	}

	function getNum(y, x) {
		var count =
			getMines(y + 1, x + 1) +
			getMines(y, x + 1) +
			getMines(y - 1, x + 1) +
			getMines(y + 1, x - 1) +
			getMines(y, x - 1) +
			getMines(y - 1, x - 1) +
			getMines(y - 1, x) +
			getMines(y + 1, x);
		return count;
	}

	function mineBounds(w, h) {
		var total = w * h;
		var min = Math.max(1, Math.ceil(total * LIMITS.mineMinDensity));
		var max = Math.min(total - LIMITS.mineSafe, Math.floor(total * LIMITS.mineMaxDensity));
		return { min: min, max: max, total: total };
	}

	function validateLevel(cfg) {
		if (cfg.width < LIMITS.width.min || cfg.width > LIMITS.width.max) {
			return { ok: false, reason: '宽度需在 ' + LIMITS.width.min + ' ~ ' + LIMITS.width.max + ' 之间' };
		}
		if (cfg.height < LIMITS.height.min || cfg.height > LIMITS.height.max) {
			return { ok: false, reason: '高度需在 ' + LIMITS.height.min + ' ~ ' + LIMITS.height.max + ' 之间' };
		}
		var b = mineBounds(cfg.width, cfg.height);
		if (cfg.mines < b.min) {
			return { ok: false, reason: '雷数至少 ' + b.min + ' 颗（雷太少会太简单）' };
		}
		if (cfg.mines > b.max) {
			return { ok: false, reason: '雷数至多 ' + b.max + ' 颗（雷太多会太密集）' };
		}
		return { ok: true, reason: '' };
	}

	function setInfo() {
		mineCountEl.textContent = '剩' + flags + '雷';
	}

	function setEl(y, x, cl) {
		game.childNodes[y].childNodes[x].className = cl;
	}

	/* 计时器 */
	function startTimer() {
		stopTimer();
		seconds = 0;
		renderTimer();
		timerId = setInterval(function() {
			seconds++;
			renderTimer();
		}, 1000);
	}

	function stopTimer() {
		if (timerId) {
			clearInterval(timerId);
			timerId = null;
		}
	}

	function renderTimer() {
		timerEl.textContent = String(Math.min(seconds, 999)).padStart(3, '0');
	}

	function checkWin() {
		if (safeLeft === 0 && gameStatus !== 1) {
			gameStatus = 1;
			stopTimer();
			setMsg(1);
		}
	}

	var winTimer;
	var delayed;
	function setWinHide() {
		delayed = 0;
		document.querySelector('#win').className = 'hide';
	}

	function setMsg(win) {
		setTimeout(function(){
			delayed = 1;
		}, 1000);
		winTimer = setTimeout(setWinHide, 3333);
		document.querySelector('#win').style.display = 'table';
		document.querySelector('#result').src = 'images/' + (win ? 'win.jpg' : 'lose.jpg');
	}

	function searchBlank(y, x) {
		if(!exist(y, x)) return false;
		var start = game_arr[y][x];
		if(start.open || start.flag) return false;

		function openCell(ry, rx) {
			var el = game_arr[ry][rx];
			el.open = 1;
			safeLeft--;
			setEl(ry, rx, 'num' + el.num);
			checkWin();
		}

		var queue = [[y, x]];
		openCell(y, x);

		while(queue.length) {
			var cur = queue.shift();
			var cy = cur[0], cx = cur[1];
			if(game_arr[cy][cx].num !== 0) continue;

			for(var dy = -1; dy <= 1; dy++) {
				for(var dx = -1; dx <= 1; dx++) {
					if(dy === 0 && dx === 0) continue;
					var ny = cy + dy, nx = cx + dx;
					if(!exist(ny, nx)) continue;
					var n = game_arr[ny][nx];
					if(n.open || n.flag) continue;
					openCell(ny, nx);
					if(n.num === 0) queue.push([ny, nx]);
				}
			}
		}
	}

	/* 踩雷后 BFS 全盘暴露雷格，替代原递归 setTimeout 链 */
	function searchBoom(y, x) {
		var seen = {};
		var queue = [[y, x]];
		seen[y + ',' + x] = 1;
		while(queue.length) {
			var cur = queue.shift();
			var cy = cur[0], cx = cur[1];
			var el = game_arr[cy][cx];
			if(!el.boom) {
				el.boom = 1;
				if(el.flag) {
					setEl(cy, cx, el.num === -1 ? 'mine_right' : 'mine_wrong');
				} else if(el.num === -1) {
					setEl(cy, cx, 'mine');
				}
			}
			for(var dy = -1; dy <= 1; dy++) {
				for(var dx = -1; dx <= 1; dx++) {
					if(dy === 0 && dx === 0) continue;
					var ny = cy + dy, nx = cx + dx;
					if(!exist(ny, nx)) continue;
					var key = ny + ',' + nx;
					if(!seen[key]) {
						seen[key] = 1;
						queue.push([ny, nx]);
					}
				}
			}
		}
	}

	function getFlag(y, x) {
		if(exist(y, x)) {
			if(game_arr[y][x].flag) {
				return 1;
			}
		}
		return 0;
	}

	function getFlags(y, x) {
		return (
			getFlag(y + 1, x + 1) +
			getFlag(y, x + 1) +
			getFlag(y - 1, x + 1) +
			getFlag(y + 1, x - 1) +
			getFlag(y, x - 1) +
			getFlag(y - 1, x - 1) +
			getFlag(y - 1, x) +
			getFlag(y + 1, x)
		);
	}

	function click(y, x) {
		if(exist(y, x)) {
			var el = game_arr[y][x];
			if(!el.open && !el.flag) {
				var num = el.num;
				if(num === -1) {
					gameStatus = -1;
					stopTimer();
					setMsg();
					searchBoom(y, x);
				} else if(num === 0) {
					searchBlank(y, x);
				} else {
					setEl(y, x, 'num' + num);
					el.open = 1;
					safeLeft--;
					checkWin();
				}
			}
		}
	}

	function dblclick(y, x) {
		var el = game_arr[y][x];
		var num = el.num;
		if(num > 0) {
			var neighborFlags = getFlags(y, x);
			if(num === neighborFlags) {
				click(y + 1, x + 1);
				click(y, x + 1);
				click(y - 1, x + 1);
				click(y + 1, x - 1);
				click(y, x - 1);
				click(y - 1, x - 1);
				click(y - 1, x);
				click(y + 1, x);
			}
		}
	}

	function contextmenu(y, x) {
		var el = game_arr[y][x];
		if(!el.open) {
			if(el.flag) {
				flags++;
				delete el.flag;
				setEl(y, x, '');
			} else if(flags){
				flags--;
				el.flag = 1;
				setEl(y, x, 'flag');
			}
		}
	}

	function bindLevel() {
		levelEl = document.querySelector('#level');
		var startBtn = document.querySelector('#level-start');
		var tip = document.querySelector('#level-tip');

		function refresh() {
			document.querySelector('#val-width').textContent = levelConfig.width;
			document.querySelector('#val-height').textContent = levelConfig.height;
			document.querySelector('#val-mines').textContent = levelConfig.mines;

			var presetBtns = document.querySelectorAll('.preset');
			for (var p = 0; p < presetBtns.length; p++) {
				var btn = presetBtns[p];
				var on = +btn.dataset.w === levelConfig.width &&
					+btn.dataset.h === levelConfig.height &&
					+btn.dataset.m === levelConfig.mines;
				if (on) {
					btn.classList.add('active');
				} else {
					btn.classList.remove('active');
				}
			}

			var v = validateLevel(levelConfig);
			if (v.ok) {
				var density = Math.round(levelConfig.mines / (levelConfig.width * levelConfig.height) * 100);
				tip.className = 'level-tip ok';
				tip.textContent = '共 ' + (levelConfig.width * levelConfig.height) + ' 格，雷密度 ' + density + '%';
				startBtn.disabled = false;
			} else {
				tip.className = 'level-tip err';
				tip.textContent = v.reason;
				startBtn.disabled = true;
			}
		}

		function clampMines() {
			var b = mineBounds(levelConfig.width, levelConfig.height);
			if (levelConfig.mines < b.min) levelConfig.mines = b.min;
			if (levelConfig.mines > b.max) levelConfig.mines = b.max;
		}

		var presetBtns = document.querySelectorAll('.preset');
		for (var p = 0; p < presetBtns.length; p++) {
			presetBtns[p].onclick = function() {
				levelConfig.width = +this.dataset.w;
				levelConfig.height = +this.dataset.h;
				levelConfig.mines = +this.dataset.m;
				refresh();
			};
		}

		var stepBtns = document.querySelectorAll('.field .inc, .field .dec');
		for (var s = 0; s < stepBtns.length; s++) {
			stepBtns[s].onclick = function() {
				var key = this.dataset.key;
				var step = this.classList.contains('inc') ? 1 : -1;
				if (key === 'mines') {
					var b = mineBounds(levelConfig.width, levelConfig.height);
					levelConfig.mines = Math.max(b.min, Math.min(b.max, levelConfig.mines + step));
				} else {
					var lim = LIMITS[key];
					levelConfig[key] = Math.max(lim.min, Math.min(lim.max, levelConfig[key] + step));
					clampMines();
				}
				refresh();
			};
		}

		startBtn.onclick = function() {
			var v = validateLevel(levelConfig);
			if (!v.ok) return;
			levelEl.classList.add('hide');
			levelEl.style.display = 'none';
			start(levelConfig);
		};

		refresh();
	}

	function bindDom() {
		menuEl = document.querySelector('#menu-btn');
		mineCountEl = document.querySelector('#mine-count');
		modeBtn = document.querySelector('#mode-btn');
		timerEl = document.querySelector('#timer');
		startBtn = document.querySelector('#start');

		document.querySelector('#win').onclick = function(){
			if(delayed) {
				clearTimeout(winTimer);
				setWinHide();
			}
		}

		document.querySelector('#win').addEventListener("transitionend", function(){
			this.removeAttribute('style');
			this.removeAttribute('class');
			startBtn.classList.remove('colorful');
		})

		startBtn.onclick = function(){
			startBtn.classList.remove('colorful');
			start();
		}

		/* 返回难度选择面板 */
		menuEl.onclick = function() {
			stopTimer();
			seconds = 0;
			renderTimer();
			gameStatus = 0;
			levelEl = document.querySelector('#level');
			levelEl.classList.remove('hide');
			levelEl.style.display = 'flex';
			game.innerHTML = '';
		}

		/* 触屏翻开/插旗模式切换 */
		modeBtn.onclick = function() {
			mode = mode === 'open' ? 'flag' : 'open';
			var on = mode === 'flag';
			modeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
			modeBtn.textContent = on ? '插旗中' : '插旗';
		}

		document.body.onselectstart = function(){
			return false;
		}

		game = document.querySelector('#game');
		window.addEventListener('resize', fitCell);

		function targetCell(event) {
			var target = event.target;
			if(target && target.tagName === 'LI') {
				return { y: target.y, x: target.x };
			}
			return null;
		}

		function prepareFirst(y, x) {
			if(isFirst) {
				createMap(y, x);
				isFirst = 0;
				startTimer();
			}
		}

		game.onclick = function(event){
			if(!gameStatus) {
				var cell = targetCell(event);
				if(cell) {
					prepareFirst(cell.y, cell.x);
					if(mode === 'flag') {
						contextmenu(cell.y, cell.x);
					} else {
						click(cell.y, cell.x);
					}
					setInfo();
				}
			}
			return false;
		}

		game.oncontextmenu = function(event) {
			if(!gameStatus) {
				var cell = targetCell(event);
				if(cell) {
					contextmenu(cell.y, cell.x);
					setInfo();
				}
			}
			return false;
		}

		game.ondblclick = function(event){
			if(!gameStatus) {
				var cell = targetCell(event);
				if(cell) {
					dblclick(cell.y, cell.x);
					checkWin();
					setInfo();
				}
			}
			return false;
		}

		/* 键盘无障碍：Enter/Space 翻开，F 插旗 */
		game.onkeydown = function(event) {
			if(!gameStatus) {
				var cell = targetCell(event);
				if(!cell) return;
				if(event.code === 'Enter' || event.code === 'Space') {
					event.preventDefault();
					prepareFirst(cell.y, cell.x);
					if(mode === 'flag') contextmenu(cell.y, cell.x); else click(cell.y, cell.x);
					setInfo();
				} else if(event.code === 'KeyF') {
					event.preventDefault();
					contextmenu(cell.y, cell.x);
					setInfo();
				}
			}
		}
	}

	function boot() {
		var loading = document.querySelector('#loading');
		var bar = loading.querySelector('.loading-bar i');
		var percent = loading.querySelector('.loading-percent');
		var finished = false;
		var t0 = Date.now();

		function finish() {
			if (finished) return;
			finished = true;
			var wait = Math.max(0, MIN_LOAD_TIME - (Date.now() - t0));
			setTimeout(function() {
				loading.classList.add('hide');
				setTimeout(function() {
					loading.style.display = 'none';
				}, 500);
				bindLevel();
			}, wait);
		}

		function tick(ratio) {
			var pct = Math.round(ratio * 100);
			bar.style.width = pct + '%';
			percent.innerHTML = pct + '%';
		}

		var total = LOADING_RESOURCES.length;
		if (total === 0) {
			finish();
			return;
		}

		var loaded = 0;
		LOADING_RESOURCES.forEach(function(src) {
			var img = new Image();
			var settle = function() {
				loaded++;
				tick(loaded / total);
				if (loaded === total) finish();
			};
			img.onload = settle;
			img.onerror = settle;
			img.src = src;
		});

		loading.addEventListener('click', finish);
		loading.addEventListener('touchstart', finish);
	}

	return {
		start: start,
		boot: boot
	}
}();

mines.boot();
