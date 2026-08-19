# KazinoGrok Telegram Bot

Telegram-бот на Cloudflare Workers.

## Деплой

1. Подключи репозиторий к Cloudflare Workers
2. Добавь Secret `BOT_TOKEN`
3. Deploy
4. Установи webhook:

```bash
curl "https://api.telegram.org/bot<ТВОЙ_ТОКЕН>/setWebhook?url=https://kazinogrok.<твой-subdomain>.workers.dev"
```
