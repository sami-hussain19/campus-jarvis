export const config = { path: "/api/ask" };
export default async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  const { history = [], campus = "" } = await req.json();
  const system = `You are Jarvis, a friendly campus assistant. Answer any question, briefly (under 70 words), in plain spoken text with no markdown. Reply in the user's language, using Roman letters for Urdu.
If the user asks several things, answer all of them in one short summary. Use the chat history for follow-ups.
For campus facts use only this data: ${String(campus).slice(0, 2000)}
Only when the user clearly asks to book a court or order food, put one command per action in "commands", exactly like "book badminton at 9 pm" or "order 2 puff and 2 cold drink". Never claim a message was sent.`;
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": Netlify.env.get("GEMINI_API_KEY") },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: history.slice(-8).map(m => ({ role: m.role, parts: [{ text: String(m.text).slice(0, 500) }] })),
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: { type: "OBJECT", properties: { reply: { type: "STRING" }, commands: { type: "ARRAY", items: { type: "STRING" } } }, required: ["reply", "commands"] }
      }
    })
  });
 if (!r.ok) return new Response("AI error " + r.status + " " + (await r.text()), { status: 502 });
  const data = await r.json();
  return new Response(data.candidates[0].content.parts[0].text, { headers: { "content-type": "application/json" } });
};
