import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      question = 'How is my progress today?',
      caloriesToday = 0,
      calorieGoal = 2600,
      proteinToday = 0,
      proteinGoal = 170,
      latestWeight = null,
      recentPRs = [],
    } = body;

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json({
        reply:
          'GEMINI_API_KEY is missing in .env.local. Save .env.local and restart npm run dev.',
        mode: 'error',
      });
    }

    const prompt = `You are IronPulse AI, a concise, practical strength & nutrition coach.
User stats today:
- Calories: ${caloriesToday} / ${calorieGoal} kcal
- Protein: ${proteinToday} / ${proteinGoal} g
- Current body weight: ${latestWeight ? `${latestWeight} kg` : 'not logged'}
- Recent lifts: ${recentPRs.length > 0 ? recentPRs.join(', ') : 'none logged yet'}

User question: "${String(question)}"
Give a direct, encouraging, actionable answer in 3–4 short sentences using metric units (kg, kcal, g).`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: String(prompt) }],
              },
            ],
          }),
        }
      );

      clearTimeout(timer);

      const data = await response.json();

      if (!response.ok) {
        return NextResponse.json({
          reply: `API Error ${response.status}: ${
            data?.error?.message || JSON.stringify(data)
          }`,
          mode: 'error',
        });
      }

      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

      return NextResponse.json({
        reply: reply || `Empty response from Gemini: ${JSON.stringify(data)}`,
        mode: 'gemini',
      });
    } catch (fetchErr) {
      clearTimeout(timer);
      return NextResponse.json({
        reply: `Request failed or timed out: ${
          fetchErr instanceof Error ? fetchErr.message : String(fetchErr)
        }`,
        mode: 'error',
      });
    }
  } catch (err) {
    return NextResponse.json({
      reply: `Server error: ${err instanceof Error ? err.message : String(err)}`,
      mode: 'error',
    });
  }
}