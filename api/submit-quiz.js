/* eslint-env node */
import { triggerManyChatFlow } from "./_lib/manychat.js";
import { sendTelegramNotification } from "./_lib/telegram.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Обов'язково дістаємо user_name, який присилає фронтенд
  const { user_id, username, is_solvent, answers, source } = req.body;

  if (!user_id) {
    return res.status(400).json({ error: "Bad Request", message: "User ID missing" });
  }

  try {
    // Спочатку зберігаємо анкету. Якщо не вдалося — ManyChat не запускаємо,
    // щоб повторна спроба не надіслала людині повідомлення двічі
    const saved = await sendTelegramNotification(user_id, is_solvent, answers, username, source);

    if (!saved) {
      return res.status(502).json({ error: "Lead was not saved" });
    }

    const manychat = await startManyChatFlow(user_id, is_solvent);

    return res.status(200).json({
      success: true,
      message: "Data processed successfully",
      details: { manychat, saved },
    });
  } catch (error) {
    console.error("API Error:", error);
    return res.status(500).json({ error: "Internal Server Error", message: error.message });
  }
}

// Анкета вже збережена, тому помилка ManyChat не повинна змушувати людину надсилати її ще раз
async function startManyChatFlow(userId, isSolvent) {
  try {
    const result = await triggerManyChatFlow(userId, isSolvent);
    if (result?.status === "success") return true;
    console.error("ManyChat flow error:", result);
  } catch (error) {
    console.error("ManyChat flow error:", error);
  }

  return false;
}
