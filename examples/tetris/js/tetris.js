import { Box } from './box.js'
import { BLOCK_TYPE, createRandomHSL } from './block.js'

// 触屏能力探测（规避桌面 Chromium maxTouchPoints 误报）
function detectTouch() {
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches
  const fine = window.matchMedia && matchMedia('(pointer: fine)').matches
  if (coarse) return true
  if ('ontouchstart' in window && !fine) return true
  return false
}

export class Tetris {
    constructor(config = {}) {
        const { el = document.body, side = 35, space = 4, width = 10, height = 14, speed = 300, canvas: externalCanvas = null } = config
        this.side = side // 每个方块边长
        this.space = space
        const totalSide = side + space
        this.totalSide = totalSide

        this.width = width // 一行包含的方块数
        this.height = height // 一列包含的方块数
        this.center = (width - 1) / 2 | 0
        this.speed = speed // 方块下落移动速度
        this.ident = -1 // setInterval的标识
        this.over = false // 游戏是否结束
        this.paused = false // 是否暂停（与结束区分）
        this.score = 0

        this.isTouch = detectTouch()
        if (config.touch === true) this.isTouch = true
        else if (config.touch === false) this.isTouch = false

        // 复用外部画布（引擎场景传入）；否则自建并挂到 el
        const canvas = externalCanvas || document.createElement('canvas')
        canvas.width = totalSide * (width + 6) + space
        // 触屏时底部预留一行多的安全区放按键，避免遮挡主区方块
        const padH = this.isTouch ? Math.round(totalSide * 1.6) : 0
        canvas.height = totalSide * height + space + padH
        if (!externalCanvas) {
            // 纯离屏缓冲画布，不挂载 DOM；触摸由引擎场景在主画布上监听后转发
            canvas.style.pointerEvents = "none"
        }
        this._externalCanvas = !!externalCanvas
        this.canvas = canvas
        this._padH = padH
        this.paints = canvas.getContext('2d')

        this.initData()
        this._bindKeyboard()
        this._bindTouch()
    }

    /** 场景销毁：停掉定时器、解绑事件、摘除自建画布 */
    destroy() {
        clearInterval(this.ident)
        this.ident = -1
        document.removeEventListener('keydown', this._onKeydown)
        document.removeEventListener('dblclick', this._onDblclick)
        if (this._onTouchTap) this.canvas.removeEventListener('touchend', this._onTouchTap)
        if (this._onTouchStart) this.canvas.removeEventListener('touchstart', this._onTouchStart)
        if (this._onTouchMove) this.canvas.removeEventListener('touchmove', this._onTouchMove)
        if (this._onTouchEnd) this.canvas.removeEventListener('touchend', this._onTouchEnd)
        if (this._onTouchEnd) this.canvas.removeEventListener('touchcancel', this._onTouchEnd)
        if (!this._externalCanvas && this.canvas.parentElement) {
            this.canvas.parentElement.removeChild(this.canvas)
        }
    }

    // ---- 动作方法：键盘与触屏按钮共用 ----
    _locked() { return this.over || this.paused }
    actionLeft()  { if (!this._locked()) this.calcBoxes([-1, 0]) }
    actionRight() { if (!this._locked()) this.calcBoxes([1, 0]) }
    actionDown()  { if (!this._locked()) this.calcBoxes([0, 1]) }
    actionRotate() {
        if (this._locked()) return
        if (this.downBox.downBoxType === 4) return
        this.calcBoxes(box => box.rotate(this.downBox[0]))
    }
    // 暂停 / 继续 / 重开
    actionToggle() {
        if (this.over) {
            this.over = false
            this.paused = false
            this.initData()
            this.gameStart()
        } else if (this.paused) {
            this.paused = false
            this.gameStart()
        } else {
            this.pause()
        }
    }

    _bindKeyboard() {
        const keydown = (e) => {
            switch (e.keyCode) {
                case 40: this.actionDown(); break       // 下
                case 32: this.actionRotate(); break     // 空格 旋转
                case 37: this.actionLeft(); break       // 左
                case 39: this.actionRight(); break      // 右
                case 13: this.actionToggle(); break     // 回车 暂停/重开
            }
            this.draw()
        }
        document.addEventListener('keydown', keydown)
        this._onKeydown = keydown

        // 桌面双击：暂停 / 继续 / 重开
        const dblclick = () => this.actionToggle()
        document.addEventListener('dblclick', dblclick)
        this._onDblclick = dblclick
    }

    _bindTouch() {
        if (!this.isTouch) return

        // 按钮几何（像素，相对画布）；排在底部预留安全区内
        const btn = Math.max(44, this.side)
        const margin = this.space
        const btnH = btn
        const padTop = this.canvas.height - (this._padH || 0)
        const yBottom = padTop + ((this._padH || 0) - btnH) / 2
        const buttons = [
            { id: 'left',   x: margin,                 y: yBottom,          w: btn, h: btnH, label: '◀', act: () => this.actionLeft() },
            { id: 'down',   x: margin + btn + margin,  y: yBottom,          w: btn, h: btnH, label: '▼', act: () => this.actionDown() },
            { id: 'right',  x: margin + 2 * (btn + margin), y: yBottom,    w: btn, h: btnH, label: '▶', act: () => this.actionRight() },
            { id: 'rotate', x: this.canvas.width - btn - margin, y: yBottom, w: btn, h: btnH, label: '⟳', act: () => this.actionRotate() },
        ]
        this._touchButtons = buttons
        this._activeTouches = new Map() // 触点 id -> 按钮 id

        this._hitButton = (x, y) => buttons.find(b =>
            x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)

        const toLocal = (clientX, clientY) => {
            const rect = this.canvas.getBoundingClientRect()
            return {
                x: (clientX - rect.left) / rect.width * this.canvas.width,
                y: (clientY - rect.top) / rect.height * this.canvas.height,
            }
        }

        const start = (e) => {
            e.preventDefault()
            for (const t of e.changedTouches) {
                const p = toLocal(t.clientX, t.clientY)
                const b = this._hitButton(p.x, p.y)
                if (b) {
                    this._activeTouches.set(t.identifier, b.id)
                    b.act()
                    this.draw()
                }
            }
        }
        const move = (e) => {
            e.preventDefault()
            // 拖动到新按钮时切换归属；离开已有按钮不重复触发
            for (const t of e.changedTouches) {
                const prev = this._activeTouches.get(t.identifier)
                if (!prev) continue
                const p = toLocal(t.clientX, t.clientY)
                const b = this._hitButton(p.x, p.y)
                if (b && b.id !== prev) {
                    this._activeTouches.set(t.identifier, b.id)
                    b.act()
                    this.draw()
                }
            }
        }
        const end = (e) => {
            e.preventDefault()
            for (const t of e.changedTouches) this._activeTouches.delete(t.identifier)
        }

        this.canvas.addEventListener('touchstart', start, { passive: false })
        this.canvas.addEventListener('touchmove', move, { passive: false })
        this.canvas.addEventListener('touchend', end)
        this.canvas.addEventListener('touchcancel', end)
        this._onTouchStart = start
        this._onTouchMove = move
        this._onTouchEnd = end

        // 点按画布中部：暂停 / 继续 / 重开
        const tap = (e) => {
            const t = e.changedTouches[0]
            const p = toLocal(t.clientX, t.clientY)
            this.tapAt(p.x, p.y)
        }
        this.canvas.addEventListener('touchend', tap)
        this._onTouchTap = tap
    }

    /** 按离屏逻辑坐标触发一次点按（按钮优先，否则切换暂停/重开）；供外部场景转发触摸 */
    tapAt(x, y) {
        const b = this._hitButton?.(x, y)
        if (b) {
            b.act()
        } else {
            this.actionToggle()
        }
        this.draw()
    }

    initData() {
        this.staticBox = []
        this.downBox = []
        this.createBlock()
        this.map = new Array(this.height).fill(0)
    }
    createBlock() {
        const color = createRandomHSL()
        const type = BLOCK_TYPE.length * Math.random() | 0
        this.showBox = []
        this.showBox.downBoxType = type
        BLOCK_TYPE[type].forEach((arg) => {
            this.showBox.push(new Box(this, color, this.width + 2 + arg[0], arg[1] + 1))
        })
    }
    clearRect() {
        this.paints.fillStyle = "#111"
        this.paints.fillRect(0, 0, this.canvas.width, this.canvas.height)
    }
    draw() {
        this.clearRect()

        this.paints.beginPath()
        this.downBox.forEach(box => {
            box.draw()
        })
        this.staticBox.forEach(box => {
            box.draw()
        })
        this.showBox.forEach(box => {
            box.draw()
        })
        this.drawScore(this.score, this.over ? "点按重开" : this.paused ? "点按继续" : "")
        this.paints.closePath()

        if (this.isTouch && this._touchButtons) this._drawButtons()
    }
    _drawButtons() {
        const ctx = this.paints
        this._touchButtons.forEach(b => {
            const active = this._activeTouches && [...this._activeTouches.values()].includes(b.id)
            ctx.fillStyle = active ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.18)"
            const r = 12
            ctx.beginPath()
            ctx.moveTo(b.x + r, b.y)
            ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r)
            ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r)
            ctx.arcTo(b.x, b.y + b.h, b.x, b.y, r)
            ctx.arcTo(b.x, b.y, b.x + b.w, b.y, r)
            ctx.closePath()
            ctx.fill()

            ctx.fillStyle = "#fff"
            ctx.font = `bold ${this.side}px Arial`
            ctx.textAlign = "center"
            ctx.textBaseline = "middle"
            ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2)
        })
    }
    drawScore(score = 0, msg) {

        this.paints.beginPath();

        this.paints.moveTo(this.width * this.totalSide + this.space, 0);
        this.paints.lineTo(this.width * this.totalSide + this.space, this.canvas.height);
        this.paints.strokeStyle = '#0cc';
        this.paints.stroke();

        this.paints.font = ` ${this.side}px '微软雅黑','宋体'`; //设置字体
        this.paints.fillStyle = "red";
        this.paints.textBaseline = "top";
        this.paints.textAlign = "center";
        this.paints.fillText("得分: " + score, (this.width + 3) * this.totalSide, (this.height - 3) * this.totalSide);
        if (msg) {
            this.paints.fillText(msg, (this.width + 3) * this.totalSide, (this.height - 5) * this.totalSide);
        }
    }
    pause() {
        clearInterval(this.ident)
        this.ident = -1
        this.paused = true
        this.draw()
    }
    gameStop() {
        clearInterval(this.ident)
        this.ident = -1
        this.over = true
        this.paused = false
        this.draw()
    }
    // 游戏开始
    gameStart() {
        this.calcBoxes()
        this.ident = setInterval(() => this.calcBoxes([0, 1]), this.speed)
    }

    calcBoxes(argu) {
        if (!argu) {
            return
        }
        if (this.downBox.length === 0) {
            this.downBox = this.showBox
            this.downBox.forEach(box => {
                box.x -= (2 + this.width - this.center)
                box.y -= 2
            })
            this.createBlock()
        } else {
            const distArr = []
            const length = this.downBox.length
            for (let i = 0; i < length; i++) {
                const box = this.downBox[i]
                let x = box.x
                let y = box.y
                if (typeof argu === 'function') {
                    const re = argu(box)
                    x = re.x, y = re.y
                } else if (argu) {
                    const [deltaX, deltaY] = argu
                    x = box.x + deltaX, y = box.y + deltaY
                }

                let cannot = y >= this.height || x < 0 || x >= this.width || this.staticBox.some((box) => box.x === x && box.y === y)
                if (!cannot) {
                    distArr.push({ x, y })
                } else {
                    break
                }
            }
            if (distArr.length === length) {
                for (let i = 0; i < length; i++) {
                    const box = this.downBox[i]
                    box.x = distArr[i].x
                    box.y = distArr[i].y
                }
            } else if (argu[1]) {
                this.staticBox.push(...this.downBox)
                if (this.downBox.some(box => box.y <= 0)) {
                    this.gameStop()
                }
                this.downBox.forEach(box => {
                    this.map[box.y]++
                })

                let line = 0
                for (let row = this.map.length - 1; row >= 0; row--) {
                    let n = this.map[row]
                    if (n === this.width) {
                        this.score += this.width * 100 * 2 ** line++
                        this.map.splice(row, 1)
                        this.map.unshift(0)
                        let i = this.staticBox.length
                        while (i) {
                            i--
                            if (this.staticBox[i].y === row) {
                                this.staticBox.splice(i, 1)
                            } else {
                                if (this.staticBox[i].y < row) {
                                    this.staticBox[i].y++
                                }
                            }
                        }
                        row++
                    } else if (n === 0) {
                        break
                    }
                }
                this.downBox.length = 0
            }
        }
        this.draw()
    }
}
