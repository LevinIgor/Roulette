import { createClient } from "@supabase/supabase-js";

const TG_API_BASE = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

const supabase = createClient(
  process.env.SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || "",
);

// Джерело ліда, якщо в посиланні з ManyChat немає параметра source
const DEFAULT_SOURCE = "Шорти";

function normalizeSource(source) {
  const value = typeof source === "string" ? source.trim().slice(0, 50) : "";
  return value || DEFAULT_SOURCE;
}

export async function processTelegramCallback(chatId, messageId, callbackQueryId, data) {
  const parts = data.split(":");
  const prefix = parts[0];

  if (prefix === "action_processed") {
    await deleteMessageHelper(chatId, messageId);
    await answerCallbackQueryHelper(callbackQueryId, "Заявку видалено з чату");
  }
}

// Повертає true, якщо анкета збереглася хоча б в одному місці (Telegram або Supabase)
export async function sendTelegramNotification(userId, isSolvent, answers, username, source) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const historyChatId = process.env.TELEGRAM_HISTORY_CHAT_ID;

  if (!token || !chatId || !historyChatId) {
    console.error("Telegram credentials missing");
    return false;
  }

  let message = `🚀 <b>Нова анкета</b>\n\n`;
  if (username) {
    message += `🏷️ <b>Нікнейм:</b> <a href="https://instagram.com/${username}">@${username}</a>\n`;
  }
  message += `💰 <b>Тип ліда:</b> ${isSolvent ? "🟢 Цільовий" : "🟡 Нецільовий"}\n\n`;
  message += `📋 <b>Відповіді:</b> \n`;

  if (answers && typeof answers === "object") {
    Object.entries(answers).forEach(([question, answer]) => {
      message += `🔹 <b>${question}:</b> ${answer}\n`;
    });
  }

  const savedToHistory = await sendMessageHelper({
    chat_id: historyChatId,
    text: message,
    parse_mode: "html",
    disable_web_page_preview: true,
  });

  if (!isSolvent) return savedToHistory;

  let savedToDb = false;

  const instaUrl = username
    ? `https://instagram.com/${username}`
    : `https://instagram.com/id_${userId}`;

  try {
    const { data: existingUser, error: userCheckError } = await supabase
      .from("users")
      .select("name")
      .eq("name", instaUrl)
      .maybeSingle();

    if (userCheckError) throw userCheckError;

    if (!existingUser) {
      const { error: userInsertError } = await supabase.from("users").insert([{ name: instaUrl }]);
      if (userInsertError) throw userInsertError;
    }

    const { error: consultInsertError } = await supabase.from("consultations").insert([
      {
        user: instaUrl,
        status: "Підбираємо час",
        source: normalizeSource(source),
      },
    ]);

    if (consultInsertError) throw consultInsertError;
    savedToDb = true;
  } catch (dbError) {
    console.error("Supabase automatic logging error:", dbError);
  }

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: "✅ Опрацьовано",
          callback_data: `action_processed:${userId}`,
        },
      ],
    ],
  };

  const savedToChat = await sendMessageHelper({
    chat_id: chatId,
    text: message,
    parse_mode: "html",
    disable_web_page_preview: true,
    reply_markup: replyMarkup,
  });

  return savedToHistory || savedToDb || savedToChat;
}

async function sendMessageHelper(body) {
  try {
    const response = await fetch(`${TG_API_BASE}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (response.ok) return true;
    console.error("Telegram sendMessage error:", await response.text());
  } catch (e) {
    console.error("Telegram sendMessage error:", e);
  }

  return false;
}

async function deleteMessageHelper(chatId, messageId) {
  return fetch(`${TG_API_BASE}/deleteMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, message_id: messageId }),
  });
}

async function answerCallbackQueryHelper(callbackQueryId, text) {
  return fetch(`${TG_API_BASE}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callback_query_id: callbackQueryId, text: text }),
  });
}
