import { computed, reactive } from 'vue'

export function useJumpGame() {
  const playerX = 90
  const size = 30
  const obstacleWidth = 54
  const obstacles = [
    { x: 620, height: 34, label: '加班' },
    { x: 1010, height: 40, label: '内耗' },
    { x: 1400, height: 46, label: '焦虑' },
  ]
  const game = reactive({
    phase: 'ready',
    score: 0,
    height: 0,
    distance: 0,
  })
  // 最后一块障碍的右边缘就是跨年线。
  const finishX = computed(() => obstacles[obstacles.length - 1].x + obstacleWidth - game.distance)
  let velocity = 0
  let lastTime = 0

  function resetGame() {
    game.phase = 'ready'
    game.score = 0
    game.height = 0
    game.distance = 0
    velocity = 0
    lastTime = 0
  }

  function jump() {
    if (game.phase === 'over' || game.phase === 'won') resetGame()
    if (game.height > 0 || game.score === obstacles.length) return
    game.phase = 'running'
    velocity = 480
  }

  function advanceGame(now: number, tracking: boolean) {
    if (!tracking || game.phase !== 'running') {
      lastTime = 0
      return
    }
    // 用秒计算运动，限制单步时长，避免切回页面时直接穿过障碍。
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0
    lastTime = now
    velocity -= 1200 * dt
    game.height = Math.max(0, game.height + velocity * dt)
    if (game.height === 0 && velocity < 0) velocity = 0

    game.distance += 240 * dt
    const obstacle = obstacles[game.score]
    if (obstacle) {
      const left = obstacle.x - game.distance
      const right = left + obstacleWidth
      if (left < playerX + size && right > playerX && game.height < obstacle.height) {
        game.phase = 'over'
        return
      }
      // 得分后只检查下一个烦恼，最后一跳落地才通关。
      if (right <= playerX) game.score++
    }
    if (game.score === obstacles.length && game.height === 0) game.phase = 'won'
  }

  return { game, obstacles, finishX, playerX, size, obstacleWidth, jump, advanceGame, resetGame }
}
