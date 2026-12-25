const TOKEN = process.env.BOT_TOKEN, APP_URL = process.env.APP_URL;
const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }).then(r => r.json());

async function run() {
  if (!TOKEN || !APP_URL) return console.log('BOT_TOKEN ወይም APP_URL የለም');
  let offset = 0;
  while (true) {
    try {
      const data = await api('getUpdates', { offset, timeout: 30 });
      if (!data.ok) {
        console.log(data.description);
        await new Promise(r => setTimeout(r, 5000));
        continue;
      }
      for (const u of data.result) {
        offset = u.update_id + 1;
        const m = u.message;
        if (!m || !m.text || !m.text.startsWith('/start')) continue;
        await api('sendMessage', {
          chat_id: m.chat.id,
          text: 'እንኳን ወደ ቢንጎ በደህና መጡ! 🎉',
          reply_markup: { inline_keyboard: [[{ text: 'ቢንጎ ተጫወት', web_app: { url: APP_URL } }]] }
        });
      }
    } catch (e) {
      console.log(e.message);
      await new Promise(r => setTimeout(r, 5000));
    }
  }
}
run();
