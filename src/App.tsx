import { useEffect, useRef } from 'react';

// Declare Phaser as a global variable since it's loaded via CDN
declare const Phaser: any;

class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    this.cameras.main.setBackgroundColor('#000000');
    
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    
    // Detailed Run Cycle (4 frames for fluid motion)
    const createRunFrame = (key: string, l1: number[], l2: number[], a1: number[], a2: number[]) => {
      graphics.clear();
      graphics.fillStyle(0xffffff);
      graphics.fillCircle(16, 8, 6); // Head
      graphics.fillRect(15, 14, 2, 22); // Body
      
      // Arms
      graphics.lineStyle(2, 0xffffff);
      graphics.lineBetween(16, 18, a1[0], a1[1]);
      graphics.lineBetween(16, 18, a2[0], a2[1]);
      
      // Legs
      graphics.lineBetween(16, 36, l1[0], l1[1]);
      graphics.lineBetween(16, 36, l2[0], l2[1]);
      
      graphics.generateTexture(key, 32, 64);
    };

    createRunFrame('run1', [8, 55], [24, 55], [4, 30], [28, 30]);
    createRunFrame('run2', [12, 55], [20, 45], [8, 35], [24, 25]);
    createRunFrame('run3', [24, 55], [8, 55], [28, 30], [4, 30]);
    createRunFrame('run4', [20, 45], [12, 55], [24, 25], [8, 35]);

    // Jump Frame
    graphics.clear();
    graphics.fillStyle(0xffffff);
    graphics.fillCircle(16, 16, 6);
    graphics.fillRect(15, 20, 2, 20);
    graphics.lineStyle(2, 0xffffff);
    graphics.lineBetween(16, 25, 4, 10); // Arm 1 up
    graphics.lineBetween(16, 25, 28, 10); // Arm 2 up
    graphics.lineBetween(16, 40, 8, 55); // Leg 1
    graphics.lineBetween(16, 40, 24, 55); // Leg 2
    graphics.generateTexture('jump', 32, 64);
    
    // Obstacles
    // 1. Spike (Triangle)
    graphics.clear();
    graphics.fillStyle(0xffffff);
    graphics.fillTriangle(16, 0, 0, 32, 32, 32);
    graphics.generateTexture('spike', 32, 32);

    // 2. Tall Block
    graphics.clear();
    graphics.fillStyle(0xffffff);
    graphics.fillRect(8, 0, 16, 48);
    graphics.generateTexture('tall', 32, 48);

    // 3. Small Circle
    graphics.clear();
    graphics.fillStyle(0xffffff);
    graphics.fillCircle(16, 16, 10);
    graphics.generateTexture('ball', 32, 32);

    // 4. Control Button Icon
    graphics.clear();
    graphics.lineStyle(2, 0xffffff);
    graphics.strokeCircle(24, 24, 20);
    graphics.fillStyle(0xffffff, 0.3);
    graphics.fillCircle(24, 24, 15);
    graphics.generateTexture('control-button', 48, 48);
  }

  create() {
    this.scene.start('MenuScene');
  }
}

class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    const { width, height } = this.scale;
    const highScore = localStorage.getItem('nom_high_score') || '0';

    // Subtitle
    this.add.text(width / 2, 60, 'ONE BUTTON LOGIC', {
      fontSize: '10px',
      color: '#ffffff',
      fontFamily: 'Courier New',
    }).setOrigin(0.5).setAlpha(0.5);

    this.add.text(width / 2, 80, `HIGH SCORE: ${highScore.padStart(5, '0')}`, {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'Courier New',
    }).setOrigin(0.5).setAlpha(0.8);

    // Title Block (Artistic Flair Style)
    const titleContainer = this.add.container(width / 2, 170);
    
    const titleMain = this.add.text(0, 0, 'NOM', {
      fontSize: '100px',
      color: '#ffffff',
      fontStyle: '900',
      fontFamily: 'Arial Black',
    }).setOrigin(0.5);

    const border = this.add.graphics();
    border.lineStyle(4, 0xffffff);
    border.strokeRect(-120, -60, 240, 120);
    titleContainer.add([border, titleMain]);

    // Pulsing effect
    this.tweens.add({
      targets: titleContainer,
      alpha: 0.8,
      duration: 500,
      yoyo: true,
      repeat: -1
    });

    const games = [
      { id: 'RUN', name: '01. RUNNING MAN' },
      { id: 'FALL', name: '02. FALLING SKY' },
      { id: 'TIMING', name: '03. ENDLESS VOID' }
    ];

    games.forEach((game, index) => {
      const btn = this.add.text(width / 2, 380 + (index * 60), game.name, {
        fontSize: '20px',
        color: '#ffffff',
        backgroundColor: '#000000',
        padding: { x: 30, y: 12 },
        fontFamily: 'Arial Black',
        fontStyle: 'bold'
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.scene.start('GameScene', { gameId: game.id });
      });

      btn.on('pointerover', () => {
        btn.setStyle({ backgroundColor: '#ffffff', color: '#000000' });
        this.cameras.main.shake(50, 0.002);
      });
      btn.on('pointerout', () => {
        btn.setStyle({ backgroundColor: '#000000', color: '#ffffff' });
      });
    });

    this.add.text(width / 2, 570, '[ CLICK TO SELECT ]', {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'Courier New',
      fontStyle: 'italic'
    }).setOrigin(0.5).setAlpha(0.4);
  }
}

class GameScene extends Phaser.Scene {
  gameId: string = '';
  score: number = 0;
  isGameOver: boolean = false;
  scoreText: any;
  player: any;
  obstacles: any;
  jumpCount: number = 0;
  maxJumps: number = 3;
  spawnTimer: any;
  instructionText: any;
  targetRotation: number = 0;
  trailGraphics: any;
  playerHistory: any[] = [];
  difficulty: number = 1;
  controlButton: any;

  isGameStarted: boolean = false;
  tutorialText: any;

  constructor() {
    super('GameScene');
  }

  init(data: { gameId: string }) {
    this.gameId = data.gameId;
    this.score = 0;
    this.isGameOver = false;
    this.jumpCount = 0;
    this.targetRotation = 0;
    this.playerHistory = [];
    this.difficulty = 1;
    this.isGameStarted = false;
  }

  create() {
    const { width, height } = this.scale;
    
    this.cameras.main.setOrigin(0.5, 0.5);
    this.cameras.main.centerOn(width / 2, height / 2);

    this.trailGraphics = this.add.graphics();
    this.trailGraphics.setAlpha(0.3);

    this.scoreText = this.add.text(width / 2, height / 2 - 250, '00000', {
      fontSize: '48px',
      color: '#ffffff',
      fontFamily: 'Arial Black',
      fontStyle: 'bold'
    }).setOrigin(0.5).setAlpha(0).setScrollFactor(0);

    this.player = this.physics.add.sprite(width / 2, height / 2, 'run1');
    this.player.setScale(1.2);
    this.player.setDamping(true);
    this.player.setDrag(0.1); 
    
    if (!this.anims.exists('run')) {
      this.anims.create({
        key: 'run',
        frames: [{ key: 'run1' }, { key: 'run2' }, { key: 'run3' }, { key: 'run4' }],
        frameRate: 15,
        repeat: -1
      });
    }
    this.player.play('run');

    // Tutorial Information
    this.tutorialText = this.add.container(width / 2, height / 2);
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.8);
    bg.fillRect(-150, -100, 300, 200);
    
    const head = this.add.text(0, -60, 'HOW TO PLAY', { fontSize: '20px', color: '#fff', fontFamily: 'Arial Black' }).setOrigin(0.5);
    const line1 = this.add.text(0, -20, 'INPUT: CLICK / SPACE', { fontSize: '14px', color: '#fff', fontFamily: 'Courier New' }).setOrigin(0.5);
    const line2 = this.add.text(0, 5, 'ACTION: JUMP', { fontSize: '14px', color: '#fff', fontFamily: 'Courier New' }).setOrigin(0.5);
    const line3 = this.add.text(0, 30, 'LIMIT: 3 TIMES', { fontSize: '14px', color: '#fff', fontFamily: 'Courier New' }).setOrigin(0.5);
    const foot = this.add.text(0, 70, '[ CLICK TO START ]', { fontSize: '12px', color: '#fff', fontFamily: 'Courier New', fontStyle: 'italic' }).setOrigin(0.5);
    
    this.tutorialText.add([bg, head, line1, line2, line3, foot]);

    // Control Button Icon (Bottom Right)
    this.controlButton = this.add.image(width - 60, height - 60, 'control-button')
      .setAlpha(0.2)
      .setScrollFactor(0)
      .setDepth(100);

    this.input.on('pointerdown', () => this.startGame());
    this.input.keyboard.on('keydown-SPACE', () => this.startGame());
    
    this.input.keyboard.on('keydown-ESC', () => {
      this.scene.start('MenuScene');
    });

    this.obstacles = this.physics.add.group();
    this.physics.add.overlap(this.player, this.obstacles, () => this.gameOver());
  }

  startGame() {
    if (this.isGameStarted) {
      this.handleInput();
      return;
    }
    
    this.isGameStarted = true;
    this.scoreText.setAlpha(0.2);
    
    this.tweens.add({
      targets: this.tutorialText,
      alpha: 0,
      scale: 2,
      duration: 300,
      onComplete: () => this.tutorialText.destroy()
    });

    this.spawnTimer = this.time.addEvent({
      delay: 1000,
      callback: this.spawnObstacle,
      callbackScope: this,
      loop: true
    });

    this.cameras.main.flash(500, 255, 255, 255);
  }

  spawnObstacle() {
    if (this.isGameOver || !this.isGameStarted) return;
    const { width, height } = this.scale;
    
    const angle = Phaser.Math.DegToRad(this.targetRotation);
    const spawnDist = 450;
    
    const types = ['spike', 'ball', 'tall'];
    const type = types[Phaser.Math.Between(0, types.length - 1)];
    
    const offsetX = Math.cos(angle) * spawnDist;
    const offsetY = Math.sin(angle) * spawnDist;
    
    const obs = this.obstacles.create(width / 2 + offsetX, height / 2 + offsetY, type);
    
    const speed = 450 + (this.score / 10);
    obs.setVelocity(-Math.cos(angle) * speed, -Math.sin(angle) * speed);
    
    this.tweens.add({
      targets: obs,
      scale: 1.2,
      duration: 300,
      yoyo: true,
      repeat: -1
    });
  }

  update() {
    if (this.isGameOver || !this.isGameStarted) return;
    const { width, height } = this.scale;

    this.score += 1;
    this.scoreText.setText(Math.floor(this.score).toString().padStart(5, '0'));

    // Difficulty scaling
    if (Math.floor(this.score) % 1000 === 0 && this.score > 0) {
      if (this.spawnTimer) {
        this.spawnTimer.reset({ delay: Math.max(400, 1000 - (this.score/20)), callback: this.spawnObstacle, callbackScope: this, loop: true });
      }
    }

    // Pull towards center
    const centerX = width / 2;
    const centerY = height / 2;
    const dx = centerX - this.player.x;
    const dy = centerY - this.player.y;
    this.player.body.velocity.x += dx * 0.2;
    this.player.body.velocity.y += dy * 0.2;

    // Hard Clamping
    const margin = 80;
    this.player.x = Phaser.Math.Clamp(this.player.x, margin, width - margin);
    this.player.y = Phaser.Math.Clamp(this.player.y, margin, height - margin);

    // Character Auto-Rotation / World Rotation Logic
    const rotationInterval = 500;
    if (Math.floor(this.score) > 0 && Math.floor(this.score) % rotationInterval === 0 && !this.isRotating) {
      this.rotateWorld();
    }
    if (Math.floor(this.score) % rotationInterval !== 0) {
      this.isRotating = false;
    }

    // Smooth camera rotation
    this.cameras.main.rotation = Phaser.Math.Linear(this.cameras.main.rotation, Phaser.Math.DegToRad(this.targetRotation), 0.1);

    // Trail Logic
    this.playerHistory.push({ x: this.player.x, y: this.player.y, angle: this.player.angle });
    if (this.playerHistory.length > 12) this.playerHistory.shift();

    this.trailGraphics.clear();
    this.playerHistory.forEach((p, i) => {
      const alpha = (i / this.playerHistory.length) * 0.3;
      this.trailGraphics.lineStyle(2, 0xffffff, alpha);
      this.trailGraphics.strokeRect(p.x - 16, p.y - 32, 32, 64);
    });

    // Cleanup obstacles
    this.obstacles.getChildren().forEach((obs: any) => {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, obs.x, obs.y);
      if (dist > 800) {
        obs.destroy();
        this.score += 50; 
      }
    });

    // Keep UI components level
    if (this.controlButton) {
      this.controlButton.rotation = -this.cameras.main.rotation;
    }
    if (this.scoreText) {
      this.scoreText.rotation = -this.cameras.main.rotation;
    }
  }

  isRotating = false;

  rotateWorld() {
    this.isRotating = true;
    this.targetRotation += 90;
    this.cameras.main.shake(300, 0.012);
    this.cameras.main.flash(400, 255, 255, 255);
    
    // Sophisticated Bizarre Effect: Rapid scale pulse
    this.tweens.add({
      targets: this.cameras.main,
      zoom: 1.1,
      duration: 100,
      yoyo: true
    });
  }

  handleInput() {
    if (this.isGameOver) return;
    
    // Pulse animation for control button
    if (this.controlButton) {
      this.controlButton.setAlpha(1);
      this.tweens.add({
        targets: this.controlButton,
        scale: 1.5,
        alpha: 0.2,
        duration: 200,
        ease: 'Power2',
        onComplete: () => {
          this.controlButton.setScale(1);
        }
      });
    }

    // Multi Jump + Dash feel
    if (this.jumpCount < this.maxJumps) {
      this.jumpCount++;
      const angle = Phaser.Math.DegToRad(this.targetRotation + 90); // Jump perpendicular to current rotation
      this.player.setVelocity(Math.cos(angle) * 400, Math.sin(angle) * 400);
      
      this.player.stop();
      this.player.setTexture('jump');
      
      this.tweens.add({
        targets: this.player,
        angle: this.player.angle + 180,
        duration: 200
      });

      this.cameras.main.shake(100, 0.005);
    }
  }

  gameOver() {
    this.isGameOver = true;
    this.player.stop();
    this.cameras.main.flash(500, 255, 255, 255);
    this.time.delayedCall(500, () => {
      this.scene.start('ScoreScene', { score: Math.floor(this.score), gameId: this.gameId });
    });
  }
}

class ScoreScene extends Phaser.Scene {
  constructor() {
    super('ScoreScene');
  }

  create(data: { score: number, gameId: string }) {
    const { width, height } = this.scale;

    // Save High Score
    const currentHigh = parseInt(localStorage.getItem('nom_high_score') || '0');
    let isNewHigh = false;
    if (data.score > currentHigh) {
      localStorage.setItem('nom_high_score', data.score.toString());
      isNewHigh = true;
    }

    this.add.text(width / 2, height / 2 - 120, isNewHigh ? 'NEW RECORD' : 'RESULT', {
      fontSize: '24px',
      color: isNewHigh ? '#ff0000' : '#ffffff',
      fontFamily: 'Arial Black',
    }).setOrigin(0.5);

    const scoreDisplay = this.add.text(width / 2, height / 2, `${data.score}`, {
      fontSize: '80px',
      color: '#ffffff',
      align: 'center',
      fontFamily: 'Arial Black',
      fontStyle: '900'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 60, data.gameId, {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'Courier New'
    }).setOrigin(0.5).setAlpha(0.5);

    const restartBtn = this.add.text(width / 2, height / 2 + 150, 'BACK TO MENU', {
      fontSize: '20px',
      color: '#ffffff',
      backgroundColor: '#000000',
      padding: { x: 30, y: 15 },
      fontFamily: 'Arial Black'
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => {
      this.scene.start('MenuScene');
    });

    restartBtn.on('pointerover', () => restartBtn.setStyle({ backgroundColor: '#ffffff', color: '#000000' }));
    restartBtn.on('pointerout', () => restartBtn.setStyle({ backgroundColor: '#000000', color: '#ffffff' }));
    
    scoreDisplay.setScale(0);
    this.tweens.add({
      targets: scoreDisplay,
      scale: 1,
      duration: 500,
      ease: 'Back.easeOut'
    });
  }
}

export default function App() {
  const gameRef = useRef<any>(null);

  useEffect(() => {
    const config = {
      type: Phaser.AUTO,
      width: 400,
      height: 600,
      parent: 'phaser-game',
      backgroundColor: '#000000',
      render: {
        pixelArt: true
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false
        }
      },
      scene: [BootScene, MenuScene, GameScene, ScoreScene]
    };

    if (!gameRef.current) {
      gameRef.current = new Phaser.Game(config);
    }

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black">
      <div id="phaser-game" className="relative shadow-2xl border border-white/10 overflow-hidden"></div>
      
      <div className="scanner-line"></div>
      <div className="crt-overlay"></div>
      
      <div className="fixed top-0 right-0 p-4 flex flex-col items-end opacity-20 pointer-events-none z-10">
        <div className="text-4xl font-black text-white">01</div>
        <div className="text-[8px] text-white tracking-widest uppercase font-mono">Est. 2026</div>
      </div>
      <div className="fixed bottom-0 left-0 p-4 flex flex-col opacity-20 pointer-events-none z-10">
        <div className="text-4xl font-black text-white">놈</div>
        <div className="text-[8px] text-white tracking-widest uppercase font-mono">NOM-ONE ENGINE v1.0</div>
      </div>
    </div>
  );
}
