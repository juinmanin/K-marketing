import axios from "axios";

/**
 * LLM API 호출 (Claude / GPT)
 * 현재는 목(mock) 구현. 실제 사용 시 API 키 설정 필요.
 */
export async function callLLM(prompt: string): Promise<string> {
  const provider = process.env.LLM_PROVIDER || "mock";

  if (provider === "claude") {
    return callClaude(prompt);
  } else if (provider === "openai") {
    return callOpenAI(prompt);
  }

  // Mock response for development
  return generateMockHtml();
}

async function callClaude(prompt: string): Promise<string> {
  const response = await axios.post(
    "https://api.anthropic.com/v1/messages",
    {
      model: "claude-sonnet-4-20250514",
      max_tokens: 8000,
      messages: [{ role: "user", content: prompt }],
    },
    {
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY!,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
    }
  );
  return response.data.content[0].text;
}

async function callOpenAI(prompt: string): Promise<string> {
  const response = await axios.post(
    "https://api.openai.com/v1/chat/completions",
    {
      model: "gpt-4o",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 8000,
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
    }
  );
  return response.data.choices[0].message.content;
}

function generateMockHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>Premium Korean Product</title></head>
<body style="font-family:system-ui;max-width:800px;margin:0 auto;padding:20px">
  <header style="text-align:center;padding:40px 0">
    <h1 style="font-size:2.5rem;color:#1a1a2e">🇰🇷 Premium Korean Product</h1>
    <p style="color:#666;font-size:1.2rem">Authentic Quality from Korea</p>
  </header>
  <section style="background:#f8f9fa;padding:30px;border-radius:12px;margin:20px 0">
    <h2>Product Highlights</h2>
    <ul><li>Premium ingredients</li><li>Traditional Korean recipe</li><li>FDA approved</li></ul>
  </section>
  <section style="padding:30px;text-align:center">
    <p style="font-size:1.1rem;color:#333">[AI Generated Content Placeholder]</p>
  </section>
</body>
</html>`;
}
