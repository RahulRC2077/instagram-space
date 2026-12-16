// Optional notifier: pings you after each auto-post.
// Prefers Telegram (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID), then a generic
// webhook (NOTIFY_WEBHOOK, Discord/Slack compatible). Nothing set -> no-op.
import { config } from './config.js';

export async function notify(text) {
  try {
    if (config.telegramToken && config.telegramChat) {
      await fetch(`https://api.telegram.org/bot${config.telegramToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: config.telegramChat, text, disable_web_page_preview: false }),
      });
      return;
    }
    if (config.notifyWebhook) {
      await fetch(config.notifyWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, text }), // content=Discord, text=Slack
      });
    }
  } catch (e) {
    console.error('notify failed:', e.message);
  }
}
