
// =====================================
// 1. ПАДАЮЩИЙ СНЕГ
// =====================================

const snow = document.getElementById("snow");

for (let i = 0; i < 80; i++) {
    const flake = document.createElement("div");

    flake.className = "snowflake";
    flake.textContent = "❄";

    flake.style.left = Math.random() * 100 + "%";
    flake.style.fontSize = (Math.random() * 12 + 8) + "px";
    flake.style.animationDuration = (Math.random() * 8 + 5) + "s";
    flake.style.animationDelay = Math.random() * 8 + "s";

    snow.appendChild(flake);
}


// =====================================
// 2. ОБРАТНЫЙ ОТСЧЁТ
// =====================================


const mainGiftSection = document.getElementById("mainGiftSection");
const finalGiftSection = document.getElementById("finalGiftSection");

function updateCountdown() {
    const newYear = new Date(2027, 0, 1, 0, 0, 0);
    const now = new Date();

    const difference = newYear - now;

    if (difference <= 0) {
        document.querySelector(".countdown-section h2").textContent =
            "С Новым 2027 годом! 🎄❤️";

        document.querySelector(".countdown").hidden = true;

        mainGiftSection.hidden = false;

        return;
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((difference / (1000 * 60)) % 60);
    const seconds = Math.floor((difference / 1000) % 60);

    document.getElementById("days").textContent = String(days).padStart(2, "0");
    document.getElementById("hours").textContent = String(hours).padStart(2, "0");
    document.getElementById("minutes").textContent = String(minutes).padStart(2, "0");
    document.getElementById("seconds").textContent = String(seconds).padStart(2, "0");
}

updateCountdown();
setInterval(updateCountdown, 1000);





// =====================================
// 3. ОТКРЫТИЕ ПИСЬМА
// =====================================

const letterButton = document.getElementById("letterButton");
const openLetter = document.getElementById("openLetter");
const letterContent = document.getElementById("letterContent");

function showLetter() {
    letterContent.style.display = "block";

    letterContent.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

letterButton.addEventListener("click", () => {
    showLetter();
    startBackgroundMusic();
});

openLetter.addEventListener("click", () => {
    showLetter();
    startBackgroundMusic();
});



 // =====================================
 // 4. НОВОГОДНИЙ ФОТОАЛЬБОМ
 // =====================================

const openAlbum = document.getElementById("openAlbum");
const albumBook = document.getElementById("albumBook");

const leftPhoto = document.getElementById("leftPhoto");
const rightPhoto = document.getElementById("rightPhoto");

const leftCaption = document.getElementById("leftCaption");
const rightCaption = document.getElementById("rightCaption");

const prevPage = document.getElementById("prevPage");
const nextPage = document.getElementById("nextPage");
const pageCounter = document.getElementById("pageCounter");
const albumEnding = document.getElementById("albumEnding");

const albumPages = [
    {
        left: "photo1.jpg",
        right: "photo2.jpg",

    },
    {
        left: "photo3.jpg",
        right: "photo4.jpg",

    },
    {
        left: "photo5.jpg",
        right: "photo6.jpg",

    },
    {
        left: "photo7.jpg",
        right: "photo8.jpg",

    },
    {
        left: "photo9.jpg",
        right: "photo10.jpg",

    }
];

let currentAlbumPage = 0;

function showAlbumPage() {
    const page = albumPages[currentAlbumPage];

    leftPhoto.src = `images/${page.left}`;
    rightPhoto.src = `images/${page.right}`;

    leftCaption.textContent = page.leftText;
    rightCaption.textContent = page.rightText;

    pageCounter.textContent =
        `${currentAlbumPage + 1} / ${albumPages.length}`;

    prevPage.disabled = currentAlbumPage === 0;
    nextPage.disabled =
        currentAlbumPage === albumPages.length - 1;

    albumEnding.hidden = true;

    const spread = document.getElementById("albumSpread");
    spread.style.animation = "none";
    void spread.offsetWidth;
    spread.style.animation = "appear 0.5s ease";
}

openAlbum.addEventListener("click", () => {
    albumBook.hidden = false;
    openAlbum.textContent = "Альбом открыт ❤️";
    openAlbum.disabled = true;

    showAlbumPage();

    albumBook.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
});

prevPage.addEventListener("click", () => {
    if (currentAlbumPage > 0) {
        currentAlbumPage--;
        showAlbumPage();
    }
});

nextPage.addEventListener("click", () => {
    if (currentAlbumPage < albumPages.length - 1) {
        currentAlbumPage++;
        showAlbumPage();

        if (currentAlbumPage === albumPages.length - 1) {
            albumEnding.hidden = false;
        }
    }
});



// =====================================
// 5. ИГРА «НАЙДИ СВОЮ ПАРУ»
// =====================================

const startGame = document.getElementById("startGame");
const memoryGame = document.getElementById("memoryGame");
const pairsFound = document.getElementById("pairsFound");
const movesCount = document.getElementById("movesCount");
const memoryMessage = document.getElementById("memoryMessage");

const symbols = ["❤️", "💝", "🎄", "⭐", "🎁", "❄️"];

let firstCard = null;
let secondCard = null;
let lockBoard = false;
let matchedPairs = 0;
let moves = 0;

function startMemoryGame() {
    memoryGame.innerHTML = "";
    memoryMessage.textContent = "";

    firstCard = null;
    secondCard = null;
    lockBoard = false;
    matchedPairs = 0;
    moves = 0;

    pairsFound.textContent = "Найдено пар: 0 / 6";
    movesCount.textContent = "Ходы: 0";

    const cards = [...symbols, ...symbols];

    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }

    cards.forEach((symbol, index) => {
        const card = document.createElement("button");

        card.className = "memory-card";
        card.type = "button";
        card.textContent = "?";
        card.dataset.symbol = symbol;
        card.dataset.index = index;
        card.setAttribute("aria-label", "Закрытая карточка");

        card.addEventListener("click", () => flipCard(card));

        memoryGame.appendChild(card);
    });

    startGame.textContent = "Начать заново ❤️";
}

function flipCard(card) {
    if (
        lockBoard ||
        card.classList.contains("flipped") ||
        card.classList.contains("matched")
    ) {
        return;
    }

    card.classList.add("flipped");
    card.textContent = card.dataset.symbol;
    card.setAttribute("aria-label", card.dataset.symbol);

    if (!firstCard) {
        firstCard = card;
        return;
    }

    secondCard = card;
    moves++;

    movesCount.textContent = `Ходы: ${moves}`;

    if (firstCard.dataset.symbol === secondCard.dataset.symbol) {
        firstCard.classList.add("matched");
        secondCard.classList.add("matched");

        matchedPairs++;

        pairsFound.textContent = `Найдено пар: ${matchedPairs} / 6`;

        firstCard = null;
        secondCard = null;

        if (matchedPairs === 6) {
            memoryMessage.textContent =
                "Ура! Ты нашла все пары! Вот первая часть пароля 'Хорошо_'";

            startGame.textContent = "Сыграть ещё раз ❤️";
        }

    } else {
        lockBoard = true;

        setTimeout(() => {
            firstCard.classList.remove("flipped");
            secondCard.classList.remove("flipped");

            firstCard.textContent = "?";
            secondCard.textContent = "?";

            firstCard.setAttribute("aria-label", "Закрытая карточка");
            secondCard.setAttribute("aria-label", "Закрытая карточка");

            firstCard = null;
            secondCard = null;
            lockBoard = false;

        }, 900);
    }
}

startGame.addEventListener("click", startMemoryGame);


// =====================================
// 6. МУЗЫКАЛЬНЫЙ ПЛЕЕР
// =====================================

const musicButton = document.getElementById("musicButton");
const backgroundMusic = document.getElementById("backgroundMusic");

function updateMusicButton() {
    musicButton.textContent = backgroundMusic.paused
        ? "🎵 Включить музыку"
        : "🎵 Выключить музыку";
}

async function startBackgroundMusic() {
    if (!backgroundMusic.paused) return;

    try {
        await backgroundMusic.play();
        updateMusicButton();
    } catch (error) {
        console.log("Не удалось запустить музыку:", error);
    }
}

musicButton.addEventListener("click", async () => {
    if (backgroundMusic.paused) {
        try {
            await backgroundMusic.play();
        } catch (error) {
            alert("Не удалось включить музыку. Проверь файл main.mp3 ❤️");
        }
    } else {
        backgroundMusic.pause();
    }

    updateMusicButton();
});

updateMusicButton();


// =====================================
// 7. ГЛАВНЫЙ ПОДАРОК — НАСТРОЙКИ
// =====================================

const API_BASE_URL = "https://newyearforvika.onrender.com";

const openMainGiftButton = document.getElementById("openMainGiftButton");
const passwordModal = document.getElementById("passwordModal");
const closePasswordModal = document.getElementById("closePasswordModal");

const passwordForm = document.getElementById("passwordForm");
const giftPasswordInput = document.getElementById("giftPasswordInput");
const submitGiftPassword = document.getElementById("submitGiftPassword");
const giftStatusMessage = document.getElementById("giftStatusMessage");

let giftPollingTimer = null;
let giftStatus = "unknown";
let activationInProgress = false;


// =====================================
// 8. ОТКРЫТИЕ И ЗАКРЫТИЕ ОКНА
// =====================================

function openPasswordWindow() {
    if (giftStatus === "unlocked") {
        showFinalGift();
        return;
    }

    passwordModal.classList.add("active");
    passwordModal.setAttribute("aria-hidden", "false");

    giftPasswordInput.focus();

    if (giftStatus === "awaiting_unlock") {
        showWaitingMessage();
    }

    if (giftStatus === "rejected_waiting_admin") {
        showRejectedMessage();
    }
}

function closePasswordWindow() {
    passwordModal.classList.remove("active");
    passwordModal.setAttribute("aria-hidden", "true");
}

openMainGiftButton.addEventListener("click", openPasswordWindow);

closePasswordModal.addEventListener("click", closePasswordWindow);

passwordModal.addEventListener("click", (event) => {
    if (event.target === passwordModal) {
        closePasswordWindow();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closePasswordWindow();
    }
});


// =====================================
// 9. СООБЩЕНИЯ О СОСТОЯНИИ
// =====================================

function setGiftMessage(message, type = "") {
    giftStatusMessage.textContent = message;
    giftStatusMessage.className = type;
}

function showWaitingMessage() {
    setGiftMessage(
        "❤️ Пароль принят! Ожидаем подтверждения главного подарка...",
        "waiting"
    );

    giftPasswordInput.disabled = true;
    submitGiftPassword.disabled = true;
    submitGiftPassword.textContent = "Ожидаем подтверждения...";
}

function showRejectedMessage() {
    setGiftMessage(
        "Пароль не подошёл. Ожидаем разрешения на новую попытку ❤️"
    );

    giftPasswordInput.disabled = true;
    submitGiftPassword.disabled = true;
    submitGiftPassword.textContent = "Ожидаем разрешения";
}

function enablePasswordInput() {
    giftPasswordInput.disabled = false;
    submitGiftPassword.disabled = false;
    submitGiftPassword.textContent = "Проверить пароль";
}


// =====================================
// 10. ОТОБРАЖЕНИЕ ФИНАЛЬНОГО ПОДАРКА
// =====================================

function showFinalGift() {
    giftStatus = "unlocked";

    stopGiftPolling();

    mainGiftSection.hidden = true;
    passwordModal.classList.remove("active");
    passwordModal.setAttribute("aria-hidden", "true");

    finalGiftSection.hidden = false;

    finalGiftSection.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    console.log("Главный подарок разблокирован! ❤️");
}


// =====================================
// 11. ПОЛУЧЕНИЕ СТАТУСА СЕРВЕРА
// =====================================

async function checkGiftStatus() {
    try {
        const response = await fetch(
            `${API_BASE_URL}/api/status`,
            {
                method: "GET",
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error("Ошибка получения статуса");
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error("Сервер не подтвердил запрос");
        }

        giftStatus = data.status;

        switch (giftStatus) {

            case "unlocked":
                showFinalGift();
                break;

            case "awaiting_unlock":
                showWaitingMessage();
                break;

            case "rejected_waiting_admin":
                showRejectedMessage();
                break;

            case "retry_allowed":
                enablePasswordInput();

                setGiftMessage(
                    "Теперь можно попробовать ещё раз ❤️"
                );
                break;

            case "ready":
                enablePasswordInput();

                if (activationInProgress) {
                    setGiftMessage("Можно вводить пароль ❤️");
                }
                break;

            default:
                console.warn("Неизвестный статус подарка:", giftStatus);
        }

        return giftStatus;

    } catch (error) {
        console.error("Не удалось проверить статус подарка:", error);
        return null;
    }
}


// =====================================
// 12. АВТОМАТИЧЕСКАЯ ПРОВЕРКА
// =====================================

function startGiftPolling() {
    stopGiftPolling();

    giftPollingTimer = setInterval(async () => {
        const status = await checkGiftStatus();

        if (status === "unlocked") {
            stopGiftPolling();
        }

        if (status === "retry_allowed" || status === "ready") {
            stopGiftPolling();
        }

    }, 3000);
}

function stopGiftPolling() {
    if (giftPollingTimer !== null) {
        clearInterval(giftPollingTimer);
        giftPollingTimer = null;
    }
}


// =====================================
// 13. ОТПРАВКА ПАРОЛЯ НА СЕРВЕР
// =====================================

passwordForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (activationInProgress) return;

    const password = giftPasswordInput.value;

    if (!password) {
        setGiftMessage("Сначала введи пароль ❤️");
        return;
    }

    activationInProgress = true;

    submitGiftPassword.disabled = true;
    submitGiftPassword.textContent = "Проверяем...";

    setGiftMessage("Проверяем пароль...", "waiting");

    try {
        const response = await fetch(
            `${API_BASE_URL}/api/activate`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    password: password
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Не удалось проверить пароль."
            );
        }

        giftPasswordInput.value = "";

        giftStatus = data.status;

        if (giftStatus === "awaiting_unlock") {
            showWaitingMessage();
            startGiftPolling();

        } else if (giftStatus === "unlocked") {
            showFinalGift();

        } else if (giftStatus === "rejected_waiting_admin") {
            showRejectedMessage();
            startGiftPolling();

        } else if (giftStatus === "retry_allowed") {
            enablePasswordInput();

            setGiftMessage(
                "Попробуй ещё раз ❤️"
            );

        } else {
            setGiftMessage(
                "Получен неожиданный ответ сервера."
            );
            enablePasswordInput();
        }

    } catch (error) {
        console.error("Ошибка отправки пароля:", error);

        setGiftMessage(
            "Не удалось связаться с сервером. Проверь подключение ❤️"
        );

        enablePasswordInput();

    } finally {
        activationInProgress = false;
    }
});


// =====================================
// 14. ЗАПУСК ПРОВЕРКИ ПОДАРКА
// =====================================

async function initializeMainGift() {
    // До наступления Нового года карточка скрыта.
    // После наступления Нового года она появится.

    const now = new Date();
    const newYear = new Date(2027, 0, 1, 0, 0, 0);

    if (now >= newYear) {
        mainGiftSection.hidden = false;
    }

    // Получаем настоящий статус с сервера.
    const status = await checkGiftStatus();

    // Если пользователь уже ждёт подтверждения,
    // восстанавливаем окно ожидания после перезагрузки.

    if (
        status === "awaiting_unlock" ||
        status === "rejected_waiting_admin"
    ) {
        if (now >= newYear) {
            openPasswordWindow();
            startGiftPolling();
        }
    }
}

initializeMainGift();


// =====================================
// 15. ЗАВЕРШЕНИЕ
// =====================================

console.log("Новогодний сайт для Вики загружен! ❤️");
