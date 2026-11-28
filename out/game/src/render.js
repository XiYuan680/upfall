// Drawing the world: a near-black sky with a few stars, chunky shaded blocks, the two islands, the
// sunshards' glow, the beacon, the player's little suit, mining particles and the lighting falloff
// that gathers around the player. HUD and the title/win/fail cards live in hud.js.
import { AIR, BLOCKS, EMBERGLASS, SUNSHARD, TILE, VIEW } from './config.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SKY_TOP = '#05060c';
const SKY_BOTTOM = '#131a2b';

/** A stable 0..1 number for a cell, so each block's shade never flickers. */
function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  const particles = [];
  let shake = 0;
  let time = 0;
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({ x: hash(i, 7) * VIEW.width, y: hash(3, i) * VIEW.height * 0.85, r: hash(i, i) * 1.4 + 0.4, a: 0.25 + hash(i, 21) * 0.55 });
  }

  /** A burst of block-coloured chips where a block broke. */
  function burst(px, py, color) {
    for (let i = 0; i < 12; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 110;
      particles.push({
        x: px, y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.45 + Math.random() * 0.4,
        max: 0.85,
        size: 2 + Math.random() * 4,
        color,
      });
    }
  }

  /** A soft ring of light, used when gravity flips. */
  function ring(px, py, color) {
    for (let i = 0; i < 26; i += 1) {
      const angle = (i / 26) * Math.PI * 2;
      particles.push({
        x: px, y: py,
        vx: Math.cos(angle) * 150,
        vy: Math.sin(angle) * 150,
        life: 0.5,
        max: 0.5,
        size: 3,
        color,
        glow: true,
      });
    }
  }

  function addShake(amount) {
    shake = Math.min(12, shake + amount);
  }

  function stepParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.vx *= 0.98;
    }
    shake = Math.max(0, shake - dt * 40);
  }

  function drawSky(offsetX, offsetY, game) {
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, SKY_TOP);
    sky.addColorStop(0.62, '#0b0f19');
    sky.addColorStop(1, SKY_BOTTOM);
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    // Stars drift a little slower than the world, for depth.
    for (const star of stars) {
      const sx = (star.x - offsetX * 0.12 + VIEW.width) % VIEW.width;
      const sy = (star.y - offsetY * 0.08 + VIEW.height) % VIEW.height;
      g.globalAlpha = star.a * (0.7 + 0.3 * Math.sin(time * 1.5 + star.x));
      g.fillStyle = '#cfe2ff';
      g.fillRect(sx, sy, star.r, star.r);
    }
    g.globalAlpha = 1;
    // Warm air under the upper island, cold air over the lower one: the palette read.
    if (game) {
      const { world } = game;
      const warmY = (world.state.upperBottom[Math.floor(world.width / 2)] ?? 34) * TILE - offsetY;
      const coldY = (world.state.lowerTop[Math.floor(world.width / 2)] ?? 58) * TILE - offsetY;
      const warm = g.createRadialGradient(VIEW.width / 2, warmY, 20, VIEW.width / 2, warmY, VIEW.width * 0.62);
      warm.addColorStop(0, 'rgba(255,146,88,0.16)');
      warm.addColorStop(0.5, 'rgba(200,110,120,0.06)');
      warm.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = warm;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
      const cold = g.createRadialGradient(VIEW.width / 2, coldY + 140, 40, VIEW.width / 2, coldY + 140, VIEW.width * 0.7);
      cold.addColorStop(0, 'rgba(92,128,200,0.12)');
      cold.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = cold;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  function drawTiles(game) {
    const { world, camera } = game;
    const ox = Math.round(camera.x);
    const oy = Math.round(camera.y);
    const x0 = Math.max(0, Math.floor(ox / TILE));
    const y0 = Math.max(0, Math.floor(oy / TILE));
    const x1 = Math.min(world.width - 1, Math.ceil((ox + VIEW.width) / TILE));
    const y1 = Math.min(world.height - 1, Math.ceil((oy + VIEW.height) / TILE));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const sx = Math.round(x * TILE - ox);
        const sy = Math.round(y * TILE - oy);
        const block = BLOCKS[id];
        const shade = hash(x, y);
        g.fillStyle = block.color;
        g.fillRect(sx, sy, TILE, TILE);
        // Chunky inner face, lighter or darker per block, so no two look alike.
        g.fillStyle = shade > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.10)';
        g.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
        if (id === SUNSHARD) {
          const mid = TILE / 2;
          g.fillStyle = 'rgba(255,196,92,0.32)';
          g.fillRect(sx - 4, sy - 4, TILE + 8, TILE + 8);
          g.fillStyle = '#ffd98a';
          g.beginPath();
          g.moveTo(sx + mid, sy + 3);
          g.lineTo(sx + TILE - 4, sy + mid);
          g.lineTo(sx + mid, sy + TILE - 3);
          g.lineTo(sx + 4, sy + mid);
          g.closePath();
          g.fill();
          g.fillStyle = '#fff6da';
          g.beginPath();
          g.moveTo(sx + mid, sy + 6);
          g.lineTo(sx + TILE - 8, sy + mid);
          g.lineTo(sx + mid, sy + TILE - 8);
          g.lineTo(sx + 8, sy + mid);
          g.closePath();
          g.fill();
        }
        if (id === EMBERGLASS) {
          g.fillStyle = 'rgba(255,214,170,0.35)';
          g.fillRect(sx + 6, sy + 6, TILE - 12, TILE - 12);
        }
        // Top edge catches the sky; bottom edge sits in shadow: the voxel read.
        g.fillStyle = 'rgba(255,255,255,0.13)';
        g.fillRect(sx, sy, TILE, 3);
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.fillRect(sx, sy + TILE - 3, TILE, 3);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(sx + TILE - 2, sy, 2, TILE);
      }
    }
  }

  function drawSunshardGlow(game) {
    const { world, camera } = game;
    for (const shard of world.state.sunshards) {
      if (world.get(shard.x, shard.y) !== SUNSHARD) continue;
      const sx = (shard.x + 0.5) * TILE - camera.x;
      const sy = (shard.y + 0.5) * TILE - camera.y;
      const pulse = 0.55 + 0.45 * Math.sin(time * 3 + shard.x);
      const glow = g.createRadialGradient(sx, sy, 2, sx, sy, TILE * 3.2);
      glow.addColorStop(0, `rgba(255,206,120,${0.52 * pulse})`);
      glow.addColorStop(0.45, `rgba(255,170,70,${0.2 * pulse})`);
      glow.addColorStop(1, 'rgba(255,150,60,0)');
      g.fillStyle = glow;
      g.fillRect(sx - TILE * 4, sy - TILE * 4, TILE * 8, TILE * 8);
    }
  }

  function drawBeacon(game) {
    const { world, camera } = game;
    const bx = (world.state.beacon.x + 0.5) * TILE - camera.x;
    const by = (world.state.beacon.y + 1) * TILE - camera.y;
    const open = game.run.sunshards >= game.run.sunshardGoal;
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
    const beam = g.createLinearGradient(bx, by - 260, bx, by);
    beam.addColorStop(0, 'rgba(255,190,100,0)');
    beam.addColorStop(1, open ? `rgba(255,198,110,${0.36 + 0.2 * pulse})` : 'rgba(120,140,190,0.16)');
    g.fillStyle = beam;
    g.fillRect(bx - 22, by - 260, 44, 260);
    g.fillStyle = open ? '#ffcf78' : '#5b6a8c';
    g.fillRect(bx - 7, by - 46, 14, 46);
    g.fillStyle = open ? '#fff0c4' : '#8fa3c9';
    g.fillRect(bx - 13, by - 52, 26, 8);
    g.fillStyle = open ? `rgba(255,220,150,${0.6 + 0.4 * pulse})` : 'rgba(140,160,200,0.35)';
    g.beginPath();
    g.arc(bx, by - 56, 6 + pulse * 2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#cfe0ff';
    g.font = `bold 12px ${FONT}`;
    g.textAlign = 'center';
    g.fillText(open ? 'BEACON OPEN' : 'BEACON SEALED', bx, by - 70);
  }

  function drawPlayer(game) {
    const b = game.player.body;
    const { camera } = game;
    const px = b.x * TILE - camera.x;
    const py = b.y * TILE - camera.y;
    const w = 0.86 * TILE;
    const h = 1.7 * TILE;
    const flip = game.run.gravity < 0;
    g.save();
    g.translate(px + w / 2, py + h / 2);
    if (flip) g.scale(1, -1);
    const lean = b.facing > 0 ? 1 : -1;
    // Boots, legs, amber suit, dark helmet with a bright visor, tanks on the back.
    g.fillStyle = '#232634';
    g.fillRect(-w / 2 - 3, h / 2 - 12, 5, 12);
    g.fillRect(w / 2 - 2, h / 2 - 12, 5, 12);
    g.fillStyle = '#d9963c';
    g.fillRect(-w / 2 + 2, h / 2 - 20, w - 4, 10);
    g.fillStyle = '#f0b04a';
    g.fillRect(-w / 2 + 1, -h / 2 + 12, w - 2, h - 34);
    g.fillStyle = '#c98a34';
    g.fillRect(-w / 2 + 1, h / 2 - 26, w - 2, 6);
    g.fillStyle = '#2b2f3e';
    g.fillRect(-w / 2 - 4, -h / 2 + 14, 5, h - 36);
    g.fillStyle = '#1a1c26';
    g.fillRect(-w / 2, -h / 2 + 1, w, 15);
    g.fillStyle = '#bfe6ff';
    g.fillRect(-w / 2 + 3 + (lean > 0 ? 5 : 0), -h / 2 + 5, 7, 6);
    g.fillStyle = 'rgba(191,230,255,0.35)';
    g.fillRect(-w / 2 + 1 + (lean > 0 ? 5 : 0), -h / 2 + 4, 11, 2);
    g.fillStyle = '#ffd27a';
    g.fillRect(-w / 2 + 2, -h / 2 + 18, 4, h - 42);
    g.restore();
    // A small comet of light shows which way gravity is pulling.
    const dir = flip ? -1 : 1;
    const tx = px + w + 8;
    const ty = py + h / 2;
    g.fillStyle = 'rgba(255,210,122,0.85)';
    g.beginPath();
    g.moveTo(tx, ty + dir * 13);
    g.lineTo(tx + 5, ty - dir * 3);
    g.lineTo(tx - 5, ty - dir * 3);
    g.closePath();
    g.fill();
  }

  function drawParticles() {
    for (const p of particles) {
      const a = Math.max(0, Math.min(1, p.life / p.max));
      g.globalAlpha = p.glow ? a * 0.8 : a;
      g.fillStyle = p.color;
      g.fillRect(p.x, p.y, p.size, p.size);
    }
    g.globalAlpha = 1;
  }

  /** Darkness gathering away from the player: the cave read without a tile-by-tile light pass. */
  function drawFalloff(game) {
    const b = game.player.body;
    const cx = (b.x + 0.4) * TILE - game.camera.x;
    const cy = (b.y + 0.8) * TILE - game.camera.y;
    const outer = game.run.mode === 'play' ? 0.4 : 0.28;
    const light = g.createRadialGradient(cx, cy, TILE * 1.4, cx, cy, TILE * 15);
    light.addColorStop(0, 'rgba(4,6,12,0)');
    light.addColorStop(0.5, `rgba(4,6,12,${outer * 0.22})`);
    light.addColorStop(1, `rgba(4,6,12,${outer})`);
    g.fillStyle = light;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  /** Which cell the mouse points at, marked with a chunky bracket. */
  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y) || !game.inWorld(cell.x, cell.y)) return;
    const sx = cell.x * TILE - game.camera.x;
    const sy = cell.y * TILE - game.camera.y;
    const canDig = game.world.get(cell.x, cell.y) !== AIR;
    g.strokeStyle = canDig ? 'rgba(255,255,255,0.9)' : 'rgba(255,190,100,0.8)';
    g.lineWidth = 2;
    g.strokeRect(sx + 1.5, sy + 1.5, TILE - 3, TILE - 3);
    g.fillStyle = 'rgba(255,255,255,0.16)';
    if (!canDig) g.fillRect(sx + 3, sy + 3, TILE - 6, TILE - 6);
  }

  /** Paint the scene; HUD and cards are drawn by hud.js over it. */
  function draw(game, mouse, dt = 0) {
    time += dt;
    stepParticles(dt);
    const shakeX = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    const shakeY = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    g.save();
    g.translate(shakeX, shakeY);
    drawSky(game.camera.x, game.camera.y, game);
    drawTiles(game);
    drawSunshardGlow(game);
    drawBeacon(game);
    drawPlayer(game);
    drawParticles();
    drawFalloff(game);
    if (game.run.mode === 'play') drawAim(game, mouse);
    g.restore();
  }

  return { draw, burst, ring, addShake, stepParticles, context: g };
}
