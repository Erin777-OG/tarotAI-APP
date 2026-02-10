// === 要素 ===
const chatContainer = document.getElementById("chat");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");

// === 启动画面 DOM ===
const startScreen = document.getElementById("start-screen");
const startBtn = document.getElementById("start-btn");

// === 状態管理 ===
let currentState = "category"; // category / question / spread / flipping
let selectedCategory = "";
let selectedQuestion = "";
let selectedSpread = "";
let drawnCards = [];
let flippedCards = [];

// === ランダムにカードを引く（重複なし） ===
function drawCard(excludedIds = []) {
  const availableCards = tarotDeck.filter(card => !excludedIds.includes(card.id));
  if (availableCards.length === 0) {
    const card = tarotDeck[0];
    return { id: card.id, name: card.name, image: card.image, upright: Math.random() < 0.5 };
  }
  const card = availableCards[Math.floor(Math.random() * availableCards.length)];
  return { ...card, upright: Math.random() < 0.5 };
}

// === メッセージ追加 ===
function addMessage(text, type = "app") {
  const msg = document.createElement("div");
  msg.className = "chat-message " + (type === "app" ? "app-message" : "user-message");
  msg.innerText = text;
  chatContainer.appendChild(msg);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

// === 選択肢ボタン追加 ===
function addOptions(options, callback) {
  const container = document.createElement("div");
  container.className = "chat-options";
  options.forEach(opt => {
    const btn = document.createElement("button");
    btn.className = "chat-option";
    btn.innerText = opt;
    btn.onclick = () => callback(opt);
    container.appendChild(btn);
  });
  chatContainer.appendChild(container);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

// === スプレッド選択肢追加 ===
function addCardOptions(callback) {
  const container = document.createElement("div");
  container.className = "chat-card-options";
  const cardOptions = [
    { label: "ワンオラクル", img: "images/one-card.png" },
    { label: "スリーカード", img: "images/three-cards.png" },
    { label: "ファイブカードスプレッド", img: "images/five-cards.png" }
  ];
  cardOptions.forEach(opt => {
    const cardDiv = document.createElement("div");
    cardDiv.className = "chat-card-option";
    const img = document.createElement("img");
    img.src = opt.img;
    img.alt = opt.label;
    const label = document.createElement("p");
    label.innerText = opt.label;
    cardDiv.appendChild(img);
    cardDiv.appendChild(label);
    cardDiv.onclick = () => callback(opt.label);
    container.appendChild(cardDiv);
  });
  chatContainer.appendChild(container);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

// === 用户选择处理 ===
function handleChoice(option) {
  addMessage(option, "user");

  // ===== 延时①：分类 → 问题 =====
  if (currentState === "category") {
    selectedCategory = option;
    currentState = "question";

    let questions = [];
    let introMessage = "";

    if (option === "キャリア") {
      introMessage = "あなたの悩みは何ですか？";
      questions = [
        "仕事で期待していることは成果になりますか？",
        "この新しい仕事の機会を受けるべきですか？",
        "現在のキャリアパスは私に合っていますか？",
        "仕事での良い知らせは来ますか？",
        "いつ昇進のチャンスがありますか？"
      ];
    } else if (option === "恋愛") {
      introMessage = "恋愛で知りたいことは何ですか？";
      questions = [
        "いつ適切な人に出会えますか？",
        "パートナーとの関係はどう発展しますか？",
        "気持ちを伝えるべきですか？",
        "未来の恋愛は順調ですか？",
        "長続きする恋愛を維持できますか？"
      ];
    } else if (option === "気持ち") {
      introMessage = "最近の気持ちの悩みは何ですか？";
      questions = [
        "今の気持ちをどう改善できますか？",
        "最近の不安は緩和されますか？",
        "ストレスにどう向き合えばいいですか？",
        "気持ちをリラックスさせる方法はありますか？"
      ];
    } else if (option === "生活") {
      introMessage = "生活で知りたいことは何ですか？";
      questions = [
        "健康面で注意すべきことは？",
        "未来の生活は順調ですか？",
        "新しい趣味を試すべきですか？"
      ];
    }

    setTimeout(() => {
      addMessage(introMessage);
      addOptions(questions, handleChoice);
      addMessage("または、下にあなたの質問を入力してください…");
    }, 500);

  // ===== 延时②：问题 → スプレッド =====
  } else if (currentState === "question") {
    selectedQuestion = option;
    currentState = "spread";

    setTimeout(() => {
      showSpreadOptions();
    }, 500);

  // ===== 延时③：スプレッド → 翻牌 =====
  } else if (currentState === "spread") {
    selectedSpread = option;
    currentState = "flipping";
    userInput.disabled = true;

    setTimeout(() => {
      showCardSpread(option);
    }, 500);
  }
}

// === スプレッド显示 ===
function showSpreadOptions() {
  addMessage("スプレッドを選択してください");
  addCardOptions(handleChoice);
}

// === カード显示 ===
function showCardSpread(spreadType) {
  addMessage("心の中で質問を唱えながら、カードを順番にめくってください");

  let cardCount = 1;
  let positions = ["現在"];

  if (spreadType === "スリーカード") {
    cardCount = 3;
    positions = ["過去", "現在", "未来"];
  } else if (spreadType === "ファイブカードスプレッド") {
    cardCount = 5;
    positions = ["過去", "現在", "未来", "潜在的な影響", "アドバイス"];
  }

  drawnCards = [];
  const drawnIds = [];

  for (let i = 0; i < cardCount; i++) {
    const card = drawCard(drawnIds);
    drawnIds.push(card.id);
    drawnCards.push({ ...card, position: positions[i] });
  }

  flippedCards = new Array(cardCount).fill(false);
  const cardsContainer = document.createElement("div");
  cardsContainer.className = "tarot-spread-container";
  cardsContainer.id = "tarot-cards";

  drawnCards.forEach((card, index) => {
    const cardElement = document.createElement("div");
    cardElement.className = "tarot-card";
    cardElement.dataset.index = index;

    const cardInner = document.createElement("div");
    cardInner.className = "tarot-card-inner";

    const cardBack = document.createElement("div");
    cardBack.className = "tarot-card-back";
    cardBack.innerHTML = `<div class="card-back-design"></div><span class="card-position">${card.position}</span>`;

    const cardFront = document.createElement("div");
    cardFront.className = "tarot-card-front";

    const cardImg = document.createElement("img");
    cardImg.src = card.image;
    cardImg.alt = card.name;
    cardImg.className = "card-image";
    if (!card.upright) cardImg.classList.add("reversed");

    const cardInfo = document.createElement("div");
    cardInfo.className = "card-info";
    cardInfo.innerHTML = `
      <span class="card-name">${card.name}</span>
      <span class="card-orientation">${card.upright ? "正位置" : "逆位置"}</span>
    `;

    cardFront.appendChild(cardImg);
    cardFront.appendChild(cardInfo);
    cardInner.appendChild(cardBack);
    cardInner.appendChild(cardFront);
    cardElement.appendChild(cardInner);

    cardElement.onclick = () => flipCard(index);
    cardsContainer.appendChild(cardElement);
  });

  chatContainer.appendChild(cardsContainer);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

// === 卡牌翻转 + AI调用 ===
function flipCard(index) {
  if (flippedCards[index]) return;

  const cardElement = document.querySelector(`.tarot-card[data-index="${index}"]`);
  cardElement.classList.add("flipped");
  flippedCards[index] = true;

  cardElement.classList.add("zoomed");
  setTimeout(() => cardElement.classList.remove("zoomed"), 300);

  if (flippedCards.every(v => v)) {
    generateAIReading().then(showRestartButton);
  }
}

// === AI调用 ===
async function generateAIReading() {
  addMessage("AIがカードの解釈を生成しています…");

  try {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: selectedCategory,
        question: selectedQuestion,
        spread: selectedSpread,
        cards: drawnCards
      }),
    });

    const data = await res.json();
    if (data.text) addMessage(data.text);
    else provideFallbackReading();

  } catch (err) {
    console.error("AI 読み取りエラー:", err);
    provideFallbackReading();
  }
}

// === 后备解读 ===
function provideFallbackReading() {
  const cardList = drawnCards.map(card =>
    `${card.position}の${card.name}（${card.upright ? "正位置" : "逆位置"}）`
  ).join("\n");

  const reading = `
カード解釈（AI接続失敗時の簡易表示）:

${cardList}

AIによる解釈を取得できませんでした。
カードの位置と正逆を手がかりに、ご自身の直感でメッセージを読み取ってみてください。
質問：「${selectedQuestion}」
  `;

  addMessage(reading);
}

// === 重启按钮 ===
function showRestartButton() {
  const restartBtn = document.createElement("button");
  restartBtn.className = "chat-option restart-btn";
  restartBtn.innerText = "新しい占いを始める";
  restartBtn.onclick = restartReading;
  chatContainer.appendChild(restartBtn);
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

function restartReading() {
  currentState = "category";
  selectedCategory = "";
  selectedQuestion = "";
  selectedSpread = "";
  drawnCards = [];
  flippedCards = [];
  chatContainer.innerHTML = "";
  userInput.disabled = false;

  startTarotApp(); // 点击重启直接走同一入口
}

// === 输入处理 ===
sendBtn.onclick = () => {
  const text = userInput.value.trim();
  if (!text) return;

  if (currentState === "question") {
    selectedQuestion = text;
    addMessage(text, "user");
    currentState = "spread";
    userInput.value = "";

    setTimeout(() => {
      showSpreadOptions();
    }, 2000);
  }
};

userInput.addEventListener("keypress", e => {
  if (e.key === "Enter") sendBtn.onclick();
});

// === 初始化函数，由 START 按钮触发 ===
function startTarotApp() {
  addMessage("タロットに質問を伝え、インスピレーションを受け取りましょう");
  addOptions(["キャリア", "恋愛", "気持ち", "生活"], handleChoice);
}

// === START按钮点击逻辑 ===
startBtn.onclick = () => {
  startScreen.classList.add("fade-out");

  setTimeout(() => {
    startScreen.style.display = "none";
    startTarotApp();
  }, 500); // CSS fade-out时间一致
};
