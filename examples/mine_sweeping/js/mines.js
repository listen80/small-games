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
	var gameStatus = 0;
	var w, h, mines, flags, space, isFirst, initStatus;
	var game;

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
		space = w * h;
		flags = mines;

		isFirst = 1;
		if(!(mines < w * h)) {
			w = 40,
			h = 20,
			mines = 80;
		}

		setInfo();
		createDom();
		createArr();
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
		var lis = game.getElementsByTagName('li');
		var len = lis.length
		if(len) {
			for(var x = 0; x < len; x++) {
				lis.removeAttribute('className');
			}
		} else {
			var div = document.createDocumentFragment();
			for (var j = 0; j < h; j++) {
				var ul = document.createElement('ul');
				for (var i = 0; i < w; i++) {
					var li = document.createElement('li');
					li.x = i;
					li.y = j;
					li.style.setProperty('--d', (j + i) * 4 + 'ms');
					ul.appendChild(li);
				}
				div.appendChild(ul);
			}
			game.appendChild(div);
		}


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

	function createMap(y, x) {
		var _mines = mines;
		while(true) {
			var _h = rand(h);
			var _w = rand(w);
			if(_h === y && _w === x) {
				continue;
			}
			var el = game_arr[_h][_w]
			if(typeof el.num === 'undefined') {
				el.num = -1;
				_mines--;
				if(_mines === 0) {
					break;
				}
			}
		}
		for (var j = 0; j < h; j++) {
			for (var i = 0; i < w; i++) {
				var el = game_arr[j][i];
				if(typeof el.num === 'undefined') {
					el.num = getNum(j, i);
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
		document.querySelector('#start').innerHTML = '剩' + flags + '雷';
	}

	function setEl(y, x, cl) {
		game.childNodes[y].childNodes[x].className = cl;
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
			space--;
			setEl(ry, rx, 'num' + el.num);
			if(space === flags && gameStatus !== 1) {
				gameStatus = 1;
				setMsg(1);
			}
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

	function searchBoom(y, x, time) {
		time = time || 50;
		if(exist(y, x)) {
			var el = game_arr[y][x];
			var num = el.num;
			if(!el.boom) {
				el.boom = 1;
				if(el.flag) {
					if(num === -1) {
						setEl(y, x, 'mine_right');
					} else {
						setEl(y, x, 'mine_wrong');
					}
				} else if(num === -1){
					setEl(y, x, 'mine');
				}
				if(time > 30) {
					time -= 3;
				}
				setTimeout(function(){
					searchBoom(y + 1, x + 1, time);
					searchBoom(y, x + 1, time);
					searchBoom(y - 1, x + 1, time);

					searchBoom(y + 1, x - 1, time);
					searchBoom(y, x - 1, time);
					searchBoom(y - 1, x - 1, time);

					searchBoom(y - 1, x, time);
					searchBoom(y + 1, x, time);
				}, time);
			}
		} else {
			return false;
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
		var count =
			getFlag(y + 1, x + 1) +
			getFlag(y, x + 1) +
			getFlag(y - 1, x + 1) +
			getFlag(y + 1, x - 1) +
			getFlag(y, x - 1) +
			getFlag(y - 1, x - 1) +
			getFlag(y - 1, x) +
			getFlag(y + 1, x);
		return count;
	}

	function click(y, x) {
		if(exist(y, x)) {
			var el = game_arr[y][x];
			if(!el.open && !el.flag) {
				var num = el.num;
				if(num === -1) {
					gameStatus = -1;
					setMsg();
					searchBoom(y, x);
				} else if(num === 0) {
					searchBlank(y, x);
				} else {
					setEl(y, x, 'num' + num);
					el.open = 1;
					space--;

					if(space === flags) {
						gameStatus = 1;
						setMsg(1);
					}
				}
			}
		}
	}

	function dblclick(y, x) {
		var el = game_arr[y][x];
		var num = el.num;
		if(num > 0) {
			var flags = getFlags(y, x);
			if(num === flags) {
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
				space++;
				delete el.flag;
				setEl(y, x, '');
			} else if(flags){
				flags--;
				space--;
				el.flag = 1;
				setEl(y, x, 'flag');
			}
		}
	}

	function bindLevel() {
		var levelEl = document.querySelector('#level');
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
			setTimeout(function() {
				levelEl.style.display = 'none';
			}, 500);
			start(levelConfig);
		};

		refresh();
	}

	function bindDom() {

		document.querySelector('#win').onclick = function(){
			if(delayed) {
				clearTimeout(winTimer);
				setWinHide();
			}
		}

		document.querySelector('#win').addEventListener("transitionend", function(){
			this.removeAttribute('style');
			this.removeAttribute('class');
			document.querySelector('#start').innerHTML = '点击开始';
			document.querySelector('#start').className = 'colorful';
		})

		document.querySelector('#start').onclick = function(){
			this.removeAttribute('class');
			start();
		}

		document.body.onselectstart = function(){
			return false;
		}

		game = document.querySelector('#game');

		game.ondblclick = function(event){
			if(!gameStatus) {
				var target = event.target;
				if(target.tagName === 'LI') {
					var y = target.y, x = target.x;
					dblclick(y, x);
				}
				if(space === flags) {
					gameStatus = 1;
					setMsg(1);
				}
				setInfo();
			}
			return false;
		}

		game.onclick = function(event){
			if(!gameStatus) {
				var target = event.target;
				if(target.tagName === 'LI') {
					var y = target.y, x = target.x;
					if(isFirst) {
						createMap(y, x);
						isFirst = 0;
					}
					click(y, x);
				}
			}
			return false;
		}

		game.oncontextmenu = function() {
			if(!gameStatus) {
				var target = event.target;
				if(target.tagName === 'LI') {
					var y = target.y, x = target.x;
					contextmenu(y, x)
				}
				setInfo();
			}
			return false;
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