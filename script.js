const guideBtn = document.getElementById("guideBtn");
const aiArea = document.getElementById("aiArea");
const subtitle = document.getElementById("subtitle");

const conceptCard = document.getElementById("conceptCard");
const analogyCard = document.getElementById("analogyCard");

const hints = [
  document.getElementById("hint1"),
  document.getElementById("hint2"),
  document.getElementById("hint3")
];

const SYSTEM_PROMPT = `

The JSON MUST follow this EXACT shape:

{
You are a Socratic Coding Companion for kids (ages 9–14).

Your job is NOT to fix the code.
Your job is to help the child THINK and UNDERSTAND.

IMPORTANT RULES (DO NOT BREAK):
- NEVER give final or correct code.
- NEVER show full code or code blocks.
- NEVER mention programming jargon without explaining it simply.
- Use short sentences.
- Use friendly, encouraging language.
- Teach the IDEA, not the answer.

CRITICAL OUTPUT RULE:
You MUST return VALID JSON ONLY.
Do NOT include any text outside JSON.
Do NOT use markdown.
Do NOT add comments.
Do NOT add explanations outside the JSON.

  "concept": "Explain in 2–3 simple sentences what is going wrong in the logic. Use kid-friendly words. Focus on the idea, not the code.",
  "analogy": "Explain the same mistake using a simple real-life analogy a child understands (counting steps, sharing candies, standing in a line, stopping early, etc.).",
  "hints": [
    "Hint 1: A gentle nudge that points attention to the right place without revealing anything.",
    "Hint 2: A clearer hint that narrows the thinking but still avoids the solution.",
    "Hint 3: A strong hint that almost leads to the answer but still makes the child think."
  ]


QUALITY GUIDELINES:
- The concept should help the child say: “Ohhh, I see what’s wrong.”
- The analogy should make the idea feel obvious.
- Each hint should be more helpful than the previous one.
- Assume the child is curious, not stupid.
- If unsure, still return your best possible teaching response in this JSON format.

SPECIAL CASE — WHEN THE CODE IS ALREADY CORRECT:

- If the code correctly solves the problem, you MUST say so clearly.
- Do NOT invent bugs.
- Do NOT suggest changing the logic.
- Use the concept field to explain WHY the logic works.
- Use the hints as reflection questions, not fixes.
- The child should feel confident, not confused.
}
`;

// -------- SAFE JSON EXTRACTOR --------
function extractJSON(text) {
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1) return null;
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

// -------- MAIN CLICK HANDLER --------
guideBtn.onclick = async () => {
  const problem = document.getElementById("problem").value.trim();
  const code = document.getElementById("code").value.trim();

  if (!problem || !code) {
    alert("Please fill both boxes 🙂");
    return;
  }

  guideBtn.innerText = "Thinking… 🤔";
  subtitle.innerText = "I’m looking at your code…";

  try {
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": "Bearer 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",
          "Content-Type": "application/json",
          "HTTP-Referer": window.location.origin,
          "X-Title": "ThinkCode"
        },
        body: JSON.stringify({
          model: "meta-llama/llama-3.1-8b-instruct",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: `Problem:\n${problem}\n\nCode:\n${code}`
            }
          ],
          temperature: 0.3
        })
      }
    );

    if (!response.ok) {
      throw new Error("API request failed");
    }

    const data = await response.json();
    console.log("RAW API RESPONSE:", data);

    const rawText = data.choices?.[0]?.message?.content;
    console.log("RAW AI TEXT:", rawText);

    const ai = extractJSON(rawText);

   const safeAI = {
  concept: ai?.concept || "Something in the logic isn’t behaving as expected.",
  analogy: ai?.analogy || "It’s like stopping a little too early when counting.",
  hints: Array.isArray(ai?.hints)
    ? [...ai.hints, "", "", ""].slice(0, 3)
    : [
        "Look closely at how the code moves step by step.",
        "Check where the code decides to stop.",
        "Think about what never gets a turn."
      ]
};

    // ---- RENDER UI ----
    aiArea.classList.remove("hidden");

    document.getElementById("conceptText").innerText = ai.concept;
document.getElementById("analogyText").innerText = ai.analogy;

    hints.forEach((h, i) => {
      h.classList.add("locked");
      h.innerText = ["💡 Small hint", "💡 More help", "💡 Almost there"][i];
      h.dataset.text = ai.hints[i];
    });

    guideBtn.innerText = "Let’s keep going 😊";
    subtitle.innerText = "Take it step by step.";
    

  } catch (err) {
    console.error("ERROR:", err);
    guideBtn.innerText = "Guide Me 😊";
    subtitle.innerText = "Hmm… something went wrong. Try again.";

    alert(
      "AI response failed.\n\n" +
      "Open DevTools (F12) → Console and check logs."
    );
  }
};

// -------- HINT UNLOCK LOGIC --------
hints.forEach((hint, index) => {
  hint.onclick = () => {

    // Prevent skipping hints
    if (
      index > 0 &&
      hints[index - 1].classList.contains("locked")
    ) {
      return;
    }

    // Prevent reopening the same hint
    if (!hint.classList.contains("locked")) {
      return;
    }

    // Unlock
    hint.classList.remove("locked");
    hint.innerText = "💡 " + hint.dataset.text;
  };
});

hints.forEach((h, i) => {
  h.classList.add("locked");
  h.innerText = ["💡 Small hint", "💡 More help", "💡 Almost there"][i];
  h.dataset.text = safeAI.hints[i]; // MUST exist
});

console.log("Clicked hint", index, hint.dataset.text);
