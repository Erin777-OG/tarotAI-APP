import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import fetch from "node-fetch";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// 静的ファイルの配信
app.use(express.static(path.join(__dirname, "../public")));
app.use(cors());
app.use(express.json());

// ヘルスチェック
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "サーバーは正常に稼働しています",
    timestamp: new Date().toISOString(),
    openaiKey: process.env.OPENAI_API_KEY
      ? `設定済み（${process.env.OPENAI_API_KEY.length}文字）`
      : "未設定"
  });
});

// gpt-4.1-mini モデル接続テスト
app.get("/api/test-model", async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.json({
        success: false,
        error: "OPENAI_API_KEY が設定されていません"
      });
    }

    console.log("gpt-4.1-mini モデルの接続テストを開始します...");
    console.log("APIキー:", apiKey.substring(0, 12) + "...");

    const modelsToTest = [
      "gpt-4.1-mini",
      "gpt-4-mini",
      "gpt-4",
      "gpt-3.5-turbo",
      "gpt-3.5-turbo-16k"
    ];

    const results = [];

    for (const model of modelsToTest) {
      try {
        console.log(`\nモデルをテスト中: ${model}`);

        const response = await fetch("https://yinli.one/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: "system",
                content: "あなたはテスト用アシスタントです。日本語で回答してください。"
              },
              {
                role: "user",
                content: "日本語で『接続テスト成功』と返してください。"
              }
            ],
            max_tokens: 30,
            temperature: 0.1
          }),
          timeout: 15000
        });

        if (response.ok) {
          const data = await response.json();
          results.push({
            model,
            success: true,
            status: response.status,
            message: data.choices?.[0]?.message?.content || "応答なし",
            modelUsed: data.model
          });
          console.log(`✅ ${model} 接続成功`);
        } else {
          const errorText = await response.text();
          results.push({
            model,
            success: false,
            status: response.status,
            statusText: response.statusText,
            error: errorText.substring(0, 200)
          });
          console.log(`❌ ${model} 接続失敗: ${response.status}`);
        }
      } catch (error) {
        results.push({
          model,
          success: false,
          error: error.message
        });
        console.log(`❌ ${model} リクエストエラー: ${error.message}`);
      }
    }

    res.json({
      apiKeyPreview: `${apiKey.substring(0, 12)}...${apiKey.substring(apiKey.length - 4)}`,
      keyLength: apiKey.length,
      results
    });

  } catch (error) {
    console.error("テスト処理中にエラーが発生しました:", error);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// メイン：AI タロット解読 API
app.post("/api/generate", async (req, res) => {
  console.log("タロット解読リクエストを受信しました");

  try {
    const { category, question, spread, cards } = req.body;

    // リクエスト検証
    if (!category || !question || !spread || !Array.isArray(cards)) {
      return res.status(400).json({
        text: "リクエストデータが不完全です",
        fallback: true
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error("OPENAI_API_KEY が未設定です");
      return provideFallbackResponse(req.body, res);
    }

    console.log("使用中のAPIキー:", `${apiKey.substring(0, 12)}...`);

    const cardList = cards
      .map(c => `【${c.position}】${c.name} - ${c.upright ? "正位置" : "逆位置"}`)
      .join("\n");

    const prompt = `
# タロットカード解読リクエスト

## 基本情報
- 質問カテゴリ: ${category}
- 質問内容: ${question}
- 使用スプレッド: ${spread}

## 引いたカード
${cardList}

## 解読の指示
あなたはプロのタロット占い師です。
以下の点を踏まえて解読してください。

1. 各カードの意味（位置・正逆を考慮）
2. スプレッド全体の流れと関係性
3. 実生活に活かせる具体的なアドバイス
4. 内面的な気づきやメッセージ

日本語で、温かく前向きなトーンで600〜800文字程度で回答してください。
`;

    console.log("引力AIへリクエスト送信中...");

    const models = [
      "gpt-4.1-mini",
      "gpt-4-mini",
      "gpt-4",
      "gpt-3.5-turbo",
      "gpt-3.5-turbo-16k"
    ];

    let aiResponse = null;
    let usedModel = null;
    let lastError = null;

    for (const model of models) {
      try {
        console.log(`使用モデル: ${model}`);

        const response = await fetch("https://yinli.one/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: "system",
                content:
                  "あなたは経験豊富なタロット占い師です。日本語で、丁寧かつ実用的に回答してください。"
              },
              { role: "user", content: prompt }
            ],
            temperature: 0.7,
            max_tokens: 1200
          }),
          timeout: 30000
        });

        console.log(`モデル ${model} 応答: ${response.status}`);

        if (response.ok) {
          const data = await response.json();
          aiResponse = data.choices?.[0]?.message?.content;
          usedModel = data.model || model;

          if (aiResponse?.trim()) {
            console.log(`✅ 解読生成成功（${aiResponse.length}文字）`);
            break;
          }
        }
      } catch (error) {
        lastError = error;
        console.error(`モデル ${model} エラー:`, error.message);
      }
    }

    if (aiResponse) {
      res.json({
        text: aiResponse,
        success: true,
        model: usedModel
      });
    } else {
      console.error("すべてのモデルで失敗しました。フォールバックを使用します。");
      provideFallbackResponse(req.body, res, lastError);
    }

  } catch (error) {
    console.error("リクエスト処理中に例外が発生しました:", error);
    provideFallbackResponse(req.body, res, error);
  }
});

// フォールバックレスポンス
function provideFallbackResponse(body, res, error = null) {
  const { category, question, spread, cards = [] } = body;

  const cardList = cards
    .map(c => `${c.position} - ${c.name}（${c.upright ? "正位置" : "逆位置"}）`)
    .join("\n");

  const fallbackText = `
🔮 タロットカード解読（フォールバック）

【質問カテゴリ】${category}
【質問内容】${question}
【スプレッド】${spread}

【引いたカード】
${cardList}

AIサービスに接続できなかったため、簡易解読を表示しています。
カードの位置と正逆を手がかりに、ご自身の直感を大切に解釈してみてください。
`;

  res.json({
    text: fallbackText,
    fallback: true,
    success: false,
    error: error?.message,
    timestamp: new Date().toISOString()
  });
}

// モック API（フロントエンドテスト用）
app.post("/api/mock", (req, res) => {
  console.log("モックAPIを使用しています");

  setTimeout(() => {
    const { category, question, spread, cards = [] } = req.body;

    const cardList = cards
      .map(c => `${c.position}: ${c.name}（${c.upright ? "正位置" : "逆位置"}）`)
      .join("\n");

    const mockResponse = `
🧪 タロット解読（モック）

質問: ${question}
カテゴリ: ${category}
スプレッド: ${spread}

カード:
${cardList}

※ これはテスト用のレスポンスです。
`;

    res.json({
      text: mockResponse,
      success: true,
      mock: true
    });
  }, 500);
});

app.listen(PORT, () => {
  console.log("=========================================");
  console.log("🎴 AIタロット占いサーバー 起動完了");
  console.log(`🌐 http://localhost:${PORT}`);
  console.log(`🧪 /api/health`);
  console.log(`🔌 /api/test-model`);
  console.log("=========================================");
});
