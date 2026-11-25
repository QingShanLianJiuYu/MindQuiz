/**
 * 彩纸粒子庆祝动画模块 - 使用 Canvas API 实现
 */

export class ConfettiAnimation {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.animationId = null;
    this.isRunning = false;

    // 彩纸颜色
    this.colors = [
      '#7c3aed', '#ec4899', '#f59e0b', '#10b981',
      '#3b82f6', '#ef4444', '#8b5cf6', '#f472b6',
      '#fbbf24', '#34d399', '#60a5fa', '#a78bfa'
    ];
  }

  /**
   * 初始化 Canvas 尺寸
   */
  resize() {
    const parent = this.canvas.parentElement;
    if (parent) {
      this.canvas.width = parent.offsetWidth;
      this.canvas.height = parent.offsetHeight;
    }
  }

  /**
   * 创建粒子
   */
  createParticles(count = 40) {
    this.particles = [];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: -20 - Math.random() * 100,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        color: this.colors[Math.floor(Math.random() * this.colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 8,
        speedX: (Math.random() - 0.5) * 3,
        speedY: 1.5 + Math.random() * 3,
        opacity: 0.8 + Math.random() * 0.2,
        wobble: Math.random() * 10,
        wobbleSpeed: 0.03 + Math.random() * 0.05
      });
    }
  }

  /**
   * 更新粒子位置
   */
  update() {
    let allDone = true;
    this.particles.forEach(p => {
      p.y += p.speedY;
      p.x += p.speedX + Math.sin(p.wobble) * 0.5;
      p.rotation += p.rotationSpeed;
      p.wobble += p.wobbleSpeed;
      p.opacity -= 0.003;

      if (p.y < this.canvas.height + 20 && p.opacity > 0) {
        allDone = false;
      }
    });
    return !allDone;
  }

  /**
   * 绘制粒子
   */
  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.particles.forEach(p => {
      if (p.opacity <= 0) return;
      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate((p.rotation * Math.PI) / 180);
      this.ctx.globalAlpha = Math.max(0, p.opacity);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      this.ctx.restore();
    });
  }

  /**
   * 动画循环
   */
  animate() {
    if (!this.isRunning) return;
    const hasActive = this.update();
    this.draw();
    if (hasActive) {
      this.animationId = requestAnimationFrame(() => this.animate());
    } else {
      this.stop();
    }
  }

  /**
   * 开始动画
   */
  start() {
    this.resize();
    this.createParticles();
    this.isRunning = true;
    this.animate();

    // 3秒后自动停止
    setTimeout(() => {
      this.stop();
    }, 3500);
  }

  /**
   * 停止动画
   */
  stop() {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    // 清除画布
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}
