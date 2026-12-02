# Training course content file (one JSON per course)

{
  "code": "fire-medical",                      // slug
  "title": "...", "hours": 13, "pass_mark": 80, "validity_months": 12,
  "status": "draft-review-required",
  "summary": "one sentence a guard understands",
  "lessons": [
    {
      "title": "exact lesson title from the course card",
      "objective": "By the end you can ... (one line)",
      "slides": [
        {
          "heading": "max 7 words",
          "points": ["max 5 points, each max 12 words, plain English, imperative where possible"],
          "say": "trainer/narration script, 2-4 short sentences",
          "sources": ["S1"]                      // ids from sources[]; every factual/legal/medical claim needs one
        }
      ],
      "check": [ { "q": "...", "options": ["a","b","c","d"], "answer": 1, "why": "..." } ]   // 2-3 per lesson
    }
  ],
  "practicals": [ { "title": "...", "steps": ["..."], "pass_criteria": ["..."] } ],
  "sources": [ { "id": "S1", "title": "...", "publisher": "...", "url": "https://...", "section": "s.40" } ],
  "review_notes": ["anything SDC's trainer must confirm or localise before sign-off"]
}
