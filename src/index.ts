export interface Env {
  BOT_TOKEN: string;
  ASSETS: Fetcher;
}

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from?: {
      id: number;
      first_name?: string;
      username?: string;
    };
    chat: {
      id: number;
      type: string;
    };
    text?: string;
  };
  callback_query?: any;
}

async function sendMessage(token: string, chatId: number, text: string, replyMarkup?: any) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: text,
      parse_mode: "HTML",
      reply_markup: replyMarkup,
    }),
  });
}

async function setChatMenuButton(token: string, webAppUrl: string) {
  const url = `https://api.telegram.org/bot${token}/setChatMenuButton`;
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      menu_button: {
        type: "web_app",
        text: "Открыть Казино",
        web_app: { url: webAppUrl },
      },
    }),
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Serve Mini App static assets
    if (url.pathname === "/" || url.pathname.startsWith("/assets") || url.pathname.endsWith(".js") || url.pathname.endsWith(".css") || url.pathname.endsWith(".json") || url.pathname.endsWith(".webp") || url.pathname.endsWith(".png")) {
      // Try to serve from assets binding if available
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
    }

    // Health check / Mini App root
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/app")) {
      // Fallback HTML if assets not ready yet
      return new Response(getMiniAppHtml(url.origin), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    // Telegram webhook
    if (request.method === "POST" && (url.pathname === "/" || url.pathname === "/webhook")) {
      try {
        const update: TelegramUpdate = await request.json();

        if (update.message?.text) {
          const chatId = update.message.chat.id;
          const text = update.message.text;
          const name = update.message.from?.first_name || "друг";
          const webAppUrl = url.origin; // Mini App URL is the worker itself

          if (text === "/start") {
            await sendMessage(
              env.BOT_TOKEN,
              chatId,
              `Привет, <b>${name}</b>!\n\nДобро пожаловать в <b>KazinoGrok</b> — премиум Telegram Casino.\n\nНажми кнопку ниже, чтобы открыть игру.`,
              {
                inline_keyboard: [
                  [
                    {
                      text: "🎰 Открыть Казино",
                      web_app: { url: webAppUrl },
                    },
                  ],
                ],
              }
            );

            // Also set menu button
            await setChatMenuButton(env.BOT_TOKEN, webAppUrl);
          } else {
            await sendMessage(
              env.BOT_TOKEN,
              chatId,
              `Используй кнопку <b>Открыть Казино</b> или команду /start`,
              {
                inline_keyboard: [
                  [
                    {
                      text: "🎰 Открыть Казино",
                      web_app: { url: webAppUrl },
                    },
                  ],
                ],
              }
            );
          }
        }

        return new Response("OK", { status: 200 });
      } catch (err) {
        console.error("Webhook error:", err);
        return new Response("Error", { status: 500 });
      }
    }

    return new Response("Not Found", { status: 404 });
  },
};

function getMiniAppHtml(origin: string): string {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>KazinoGrok Casino</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/pixi.js@8.x/dist/pixi.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #0a0a0f;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #fff;
      user-select: none;
      -webkit-user-select: none;
    }
    #app {
      width: 100%;
      height: 100%;
      position: relative;
    }
    #lobby {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      background: linear-gradient(180deg, #0d0d14 0%, #1a1025 50%, #0a0a0f 100%);
    }
    .header {
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: rgba(0,0,0,0.4);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(255,215,0,0.15);
    }
    .balance {
      font-size: 18px;
      font-weight: 700;
      color: #ffd700;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .balance-icon {
      width: 24px;
      height: 24px;
      background: linear-gradient(135deg, #ffd700, #ffaa00);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      color: #000;
      font-weight: 900;
    }
    .games-grid {
      flex: 1;
      overflow-y: auto;
      padding: 20px 16px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      align-content: start;
    }
    .game-card {
      background: linear-gradient(145deg, #1a1525, #120e1a);
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid rgba(255,215,0,0.12);
      position: relative;
      aspect-ratio: 0.75;
      transition: transform 0.15s ease;
    }
    .game-card:active {
      transform: scale(0.96);
    }
    .game-card-bg {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.85) 100%);
      z-index: 1;
    }
    .game-card-content {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 14px;
      z-index: 2;
    }
    .game-card-title {
      font-size: 15px;
      font-weight: 700;
      margin-bottom: 4px;
    }
    .game-card-badge {
      display: inline-block;
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 6px;
      background: rgba(255,215,0,0.2);
      color: #ffd700;
      font-weight: 600;
    }
    .game-card-art {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
      opacity: 0.3;
    }
    #game-container {
      display: none;
      width: 100%;
      height: 100%;
      position: relative;
    }
    #pixi-canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .back-btn {
      position: absolute;
      top: 16px;
      left: 16px;
      z-index: 100;
      background: rgba(0,0,0,0.6);
      border: 1px solid rgba(255,255,255,0.15);
      color: #fff;
      padding: 10px 16px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
      backdrop-filter: blur(8px);
    }
    .loading-screen {
      position: absolute;
      inset: 0;
      background: #0a0a0f;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 200;
    }
    .loading-bar {
      width: 200px;
      height: 4px;
      background: rgba(255,255,255,0.1);
      border-radius: 2px;
      margin-top: 20px;
      overflow: hidden;
    }
    .loading-fill {
      height: 100%;
      background: linear-gradient(90deg, #ffd700, #ffaa00);
      width: 0%;
      transition: width 0.3s ease;
    }
  </style>
</head>
<body>
  <div id="app">
    <div id="lobby">
      <div class="header">
        <div class="balance">
          <div class="balance-icon">K</div>
          <span id="balance-value">10 000</span>
        </div>
        <div style="font-size:14px;opacity:0.7">KazinoGrok</div>
      </div>
      <div class="games-grid" id="games-grid">
        <!-- Games will be injected -->
      </div>
    </div>

    <div id="game-container">
      <button class="back-btn" id="back-btn">← Лобби</button>
      <canvas id="pixi-canvas"></canvas>
      <div class="loading-screen" id="loading-screen">
        <div style="font-size:18px;font-weight:700;margin-bottom:8px">LOADING GAME</div>
        <div id="loading-percent" style="font-size:14px;opacity:0.6">0%</div>
        <div class="loading-bar"><div class="loading-fill" id="loading-fill"></div></div>
      </div>
    </div>
  </div>

  <script>
    // Telegram WebApp init
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      tg.setHeaderColor('#0a0a0f');
      tg.setBackgroundColor('#0a0a0f');
    }

    // Simple games config (will be expanded)
    const GAMES = [
      { id: 'egypt', name: 'Egypt Gold', type: 'tumble', badge: 'NEW', color: '#c9a227' },
      { id: 'cyber', name: 'Neon Rush', type: 'holdwin', badge: 'HOT', color: '#00f0ff' },
      { id: 'mafia', name: 'Mafia Heist', type: 'freespins', badge: '', color: '#8b0000' },
      { id: 'candy', name: 'Candy Boom', type: 'pick', badge: '', color: '#ff69b4' },
    ];

    const gamesGrid = document.getElementById('games-grid');
    GAMES.forEach(game => {
      const card = document.createElement('div');
      card.className = 'game-card';
      card.innerHTML = \
        <div class="game-card-art" style="color:\
        + game.color + \">●</div>\
        <div class="game-card-bg"></div>\
        <div class="game-card-content">\
          <div class="game-card-title">\
        + game.name + \"</div>\
          \
        + (game.badge ? '<span class="game-card-badge">' + game.badge + '</span>' : '') + \
        </div>\
      ;
      card.onclick = () => openGame(game.id);
      gamesGrid.appendChild(card);
    });

    function openGame(gameId) {
      document.getElementById('lobby').style.display = 'none';
      document.getElementById('game-container').style.display = 'block';
      startLoading(gameId);
    }

    document.getElementById('back-btn').onclick = () => {
      document.getElementById('game-container').style.display = 'none';
      document.getElementById('lobby').style.display = 'flex';
      // TODO: destroy pixi app
    };

    function startLoading(gameId) {
      const fill = document.getElementById('loading-fill');
      const percent = document.getElementById('loading-percent');
      let p = 0;
      const interval = setInterval(() => {
        p += Math.random() * 18 + 5;
        if (p >= 100) {
          p = 100;
          clearInterval(interval);
          setTimeout(() => {
            document.getElementById('loading-screen').style.display = 'none';
            initGame(gameId);
          }, 300);
        }
        fill.style.width = p + '%';
        percent.textContent = Math.floor(p) + '%';
      }, 120);
    }

    // Placeholder game init - will be replaced by real PixiJS ReelEngine
    async function initGame(gameId) {
      const canvas = document.getElementById('pixi-canvas');
      // Basic PixiJS app for now
      const app = new PIXI.Application();
      await app.init({
        canvas: canvas,
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: 0x0a0a0f,
        resolution: window.devicePixelRatio || 1,
        autoDensity: true,
      });

      // Temporary text to show game loaded
      const style = new PIXI.TextStyle({
        fontFamily: 'Arial',
        fontSize: 28,
        fill: 0xffd700,
        fontWeight: 'bold',
      });
      const text = new PIXI.Text({ text: 'Egypt Gold\\nReel Engine Loading...', style });
      text.anchor.set(0.5);
      text.x = app.screen.width / 2;
      text.y = app.screen.height / 2;
      app.stage.addChild(text);

      // Haptic
      if (tg?.HapticFeedback) {
        tg.HapticFeedback.impactOccurred('medium');
      }
    }
  </script>
</body>
</html>`;
}