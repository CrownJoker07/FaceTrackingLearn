import { reactive } from 'vue'

export function useJumpGame() {
  const playerX = 90
  const size = 30
  const obstacleWidth = 26
  const game = reactive({
    phase: 'ready',
    score: 0,
    height: 0,
    obstacles: [{ x: 620, height: 34 }, { x: 1010, height: 48 }],
  })
  let velocity = 0
  let lastTime = 0

  function resetGame() {
    game.phase = 'ready'
    game.score = 0
    game.height = 0
    game.obstacles[0].x = 620
    game.obstacles[1].x = 1010
    velocity = 0
    lastTime = 0
  }

  function jump() {
    if (game.phase === 'over') resetGame()
    if (game.height > 0) return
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

    for (const obstacle of game.obstacles) {
      const oldRight = obstacle.x + obstacleWidth
      obstacle.x -= 240 * dt
      const right = obstacle.x + obstacleWidth
      if (obstacle.x < playerX + size && right > playerX && game.height < obstacle.height) {
        game.phase = 'over'
        return
      }
      // 只有障碍右边缘越过角色左边缘的那一帧得分。
      if (oldRight > playerX && right <= playerX) game.score++
      if (right < 0) obstacle.x += 780
    }
  }

  return { game, playerX, size, obstacleWidth, jump, advanceGame, resetGame }
}
