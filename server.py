
import os
import sys
import time
import sqlite3
import hmac
import threading
import requests

from pathlib import Path
from flask import Flask, request, jsonify
from dotenv import load_dotenv

# =====================================
# 1. НАСТРОЙКИ
# =====================================

BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env", override=True)

BOT_TOKEN = os.getenv("BOT_TOKEN")
CHAT_ID = os.getenv("CHAT_ID")
GIFT_PASSWORD = os.getenv("GIFT_PASSWORD")
SITE_ORIGIN = os.getenv("SITE_ORIGIN", "").rstrip("/")

DB_PATH = BASE_DIR / "gift.db"

app = Flask(__name__)

API_URL = f"https://api.telegram.org/bot{BOT_TOKEN}"

polling_thread = None
polling_lock = threading.Lock()


# =====================================
# 2. БАЗА ДАННЫХ
# =====================================

def get_connection():
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def init_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS gift (
                id INTEGER PRIMARY KEY,
                status TEXT NOT NULL DEFAULT 'ready'
            )
        """)

        columns = [
            row["name"]
            for row in connection.execute(
                "PRAGMA table_info(gift)"
            ).fetchall()
        ]

        if "status" not in columns:
            connection.execute("""
                ALTER TABLE gift
                ADD COLUMN status TEXT NOT NULL DEFAULT 'ready'
            """)

            if "activated" in columns:
                connection.execute("""
                    UPDATE gift
                    SET status = CASE
                        WHEN activated = 1 THEN 'unlocked'
                        ELSE 'ready'
                    END
                    WHERE id = 1
                """)

        connection.execute("""
            INSERT OR IGNORE INTO gift (id, status)
            VALUES (1, 'ready')
        """)

    print("База данных успешно инициализирована.")


def get_status():
    with get_connection() as connection:
        result = connection.execute(
            "SELECT status FROM gift WHERE id = 1"
        ).fetchone()

    if result is None:
        return "ready"

    return result["status"]


def set_status(status):
    with get_connection() as connection:
        connection.execute(
            "UPDATE gift SET status = ? WHERE id = 1",
            (status,)
        )


# =====================================
# 3. TELEGRAM
# =====================================

def telegram_request(method, data=None, timeout=15):
    response = requests.post(
        f"{API_URL}/{method}",
        json=data or {},
        timeout=timeout
    )

    response.raise_for_status()

    result = response.json()

    if not result.get("ok"):
        raise RuntimeError(f"Ошибка Telegram: {result}")

    return result.get("result")


def send_telegram_message(message, buttons):
    keyboard = {
        "inline_keyboard": buttons
    }

    return telegram_request(
        "sendMessage",
        {
            "chat_id": CHAT_ID,
            "text": message,
            "reply_markup": keyboard
        }
    )


def answer_callback(callback_id, message):
    try:
        telegram_request(
            "answerCallbackQuery",
            {
                "callback_query_id": callback_id,
                "text": message
            }
        )
    except Exception as error:
        print("Ошибка ответа Telegram:", error)


# =====================================
# 4. ОБРАБОТКА КНОПОК TELEGRAM
# =====================================

def handle_callback(callback):
    callback_id = callback["id"]

    telegram_user_id = str(callback["from"]["id"])

    # Управлять подарком может только владелец бота
    if telegram_user_id != str(CHAT_ID):
        answer_callback(callback_id, "Нет доступа.")
        return

    action = callback.get("data")

    if action == "unlock":
        if get_status() != "awaiting_unlock":
            answer_callback(
                callback_id,
                "Сейчас подарок нельзя разблокировать."
            )
            return

        set_status("unlocked")

        answer_callback(
            callback_id,
            "Главный подарок разблокирован! ❤️"
        )

        print("Главный подарок разблокирован.")

    elif action == "retry":
        if get_status() != "rejected_waiting_admin":
            answer_callback(
                callback_id,
                "Повторная попытка сейчас недоступна."
            )
            return

        set_status("retry_allowed")

        answer_callback(
            callback_id,
            "Вика может попробовать ещё раз."
        )

        print("Разрешена повторная попытка ввода пароля.")


# =====================================
# 5. ПОЛУЧЕНИЕ ОБНОВЛЕНИЙ TELEGRAM
# =====================================

def telegram_polling():
    offset = None

    print("Telegram-бот ожидает команды...")

    # Отключаем webhook, чтобы использовать getUpdates
    try:
        telegram_request(
            "deleteWebhook",
            {"drop_pending_updates": False}
        )
        print("Webhook отключён.")
    except Exception as error:
        print("Не удалось отключить webhook:", error)

    while True:
        try:
            updates = telegram_request(
                "getUpdates",
                {
                    "offset": offset,
                    "timeout": 30,
                    "allowed_updates": ["callback_query"]
                },
                timeout=40
            )

            for update in updates:
                offset = update["update_id"] + 1

                callback = update.get("callback_query")

                if callback:
                    handle_callback(callback)

        except Exception as error:
            print("Ошибка получения обновлений Telegram:", error)
            time.sleep(3)


def start_telegram_polling():
    global polling_thread

    if not BOT_TOKEN or not CHAT_ID:
        print("Telegram-бот не запущен: отсутствует BOT_TOKEN или CHAT_ID.")
        return

    with polling_lock:
        if polling_thread is not None and polling_thread.is_alive():
            return

        polling_thread = threading.Thread(
            target=telegram_polling,
            daemon=True
        )

        polling_thread.start()


# =====================================
# 6. НАСТРОЙКА CORS
# =====================================

@app.after_request
def add_cors_headers(response):
    origin = request.headers.get("Origin", "")

    allowed = {
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    }

    if SITE_ORIGIN:
        allowed.add(SITE_ORIGIN)

    if origin in allowed:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Vary"] = "Origin"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"

    return response


# =====================================
# 7. ПОЛУЧЕНИЕ СОСТОЯНИЯ ПОДАРКА
# =====================================

@app.route("/api/status", methods=["GET"])
def gift_status():
    return jsonify({
        "success": True,
        "status": get_status()
    })


# =====================================
# 8. ПРОВЕРКА ПАРОЛЯ
# =====================================

@app.route("/api/activate", methods=["POST"])
def activate_gift():

    if not GIFT_PASSWORD:
        return jsonify({
            "success": False,
            "message": "Пароль подарка не настроен."
        }), 500

    if not BOT_TOKEN or not CHAT_ID:
        return jsonify({
            "success": False,
            "message": "Telegram-бот не настроен."
        }), 500

    data = request.get_json(silent=True) or {}
    entered_password = data.get("password", "")

    if not isinstance(entered_password, str) or not entered_password:
        return jsonify({
            "success": False,
            "message": "Введите пароль."
        }), 400

    status = get_status()

    if status == "unlocked":
        return jsonify({
            "success": True,
            "status": "unlocked"
        })

    if status == "awaiting_unlock":
        return jsonify({
            "success": True,
            "status": "awaiting_unlock"
        })

    if status == "rejected_waiting_admin":
        return jsonify({
            "success": True,
            "status": "rejected_waiting_admin"
        })

    password_is_correct = hmac.compare_digest(
        entered_password.encode("utf-8"),
        GIFT_PASSWORD.encode("utf-8")
    )

    if password_is_correct:
        set_status("awaiting_unlock")

        try:
            send_telegram_message(
                "🎁 Вика ввела пароль!\n\n"
                "✅ ПАРОЛЬ ПРАВИЛЬНЫЙ!\n\n"
                "Теперь ты можешь вручную перевести денежный подарок. "
                "После перевода нажми кнопку ниже.",
                [[{
                    "text": "🔓 Разблокировать главный подарок",
                    "callback_data": "unlock"
                }]]
            )

        except Exception as error:
            print("Ошибка отправки Telegram:", error)
            set_status("retry_allowed")

            return jsonify({
                "success": False,
                "message": "Не удалось отправить уведомление."
            }), 503

    else:
        set_status("rejected_waiting_admin")

        try:
            send_telegram_message(
                "🎁 Вика ввела пароль.\n\n"
                "❌ ПАРОЛЬ НЕПРАВИЛЬНЫЙ!\n\n"
                "Разрешить ей повторную попытку?",
                [[{
                    "text": "🔁 Повторная попытка ввода пароля",
                    "callback_data": "retry"
                }]]
            )

        except Exception as error:
            print("Ошибка отправки Telegram:", error)
            set_status("retry_allowed")

            return jsonify({
                "success": False,
                "message": "Не удалось отправить уведомление."
            }), 503

    return jsonify({
        "success": True,
        "status": get_status()
    })


# =====================================
# 9. АВТОМАТИЧЕСКАЯ ИНИЦИАЛИЗАЦИЯ
# =====================================

# Выполняется и при запуске через Gunicorn
init_database()


# =====================================
# 10. ЗАПУСК
# =====================================

if __name__ == "__main__":

    if not BOT_TOKEN or not CHAT_ID or not GIFT_PASSWORD:
        print(
            "ОШИБКА: Проверь настройки "
            "BOT_TOKEN, CHAT_ID и GIFT_PASSWORD."
        )
        sys.exit(1)

    if "--test-telegram" in sys.argv:
        try:
            telegram_request(
                "sendMessage",
                {
                    "chat_id": CHAT_ID,
                    "text": "🎄 Тестовое сообщение! Бот работает ❤️"
                }
            )
            print("Тестовое сообщение успешно отправлено!")

        except Exception as error:
            print("Ошибка:", error)

    else:
        start_telegram_polling()

        port = int(os.environ.get("PORT", 5000))

        print("Новогодний сервер запущен!")
        print(f"Порт: {port}")

        app.run(
            host="0.0.0.0",
            port=port,
            debug=False,
            use_reloader=False
        )

else:
    # Этот блок выполняется при запуске через Gunicorn
    start_telegram_polling()
