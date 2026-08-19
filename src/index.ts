export interface Env {
  BOT_TOKEN: string;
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

async function sendMessage(token: string, chatId: number, text: string) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: text,
      parse_mode: "HTML",
    }),
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === "GET") {
      return new Response("KazinoGrok Telegram Bot is running ✅", {
        status: 200,
        headers: { "Content-Type": "text/plain" },
      });
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    try {
      const update: TelegramUpdate = await request.json();

      if (update.message?.text) {
        const chatId = update.message.chat.id;
        const text = update.message.text;
        const name = update.message.from?.first_name || "друг";

        if (text === "/start") {
          await sendMessage(
            env.BOT_TOKEN,
            chatId,
            `Привет, <b>${name}</b>! \n\nЯ бот KazinoGrok. Пока я в разработке, но скоро здесь будет интересно 🚀`
          );
        } else {
          await sendMessage(
            env.BOT_TOKEN,
            chatId,
            `Ты написал: <b>${text}</b>`
          );
        }
      }

      return new Response("OK", { status: 200 });
    } catch (err) {
      console.error("Error:", err);
      return new Response("Error", { status: 500 });
    }
  },
};