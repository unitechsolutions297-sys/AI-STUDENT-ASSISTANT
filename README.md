# AI Student Learning App

An MVP student learning assistant with:
- dashboard summary view
- AI explanation engine
- quiz generation from notes
- weakness tracking
- adaptive learning style guidance

## Features
1. **Dashboard** view for a quick study summary.
2. **Explain** a topic with a simple explanation, examples, and an analogy.
3. **Generate quizzes** from notes with AI-created questions.
4. **Track weaknesses** from quiz submissions and save them in the browser.
5. **Adapt** guidance to a selected learning style.

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file at the project root with:
   ```text
   OPENAI_API_KEY=your_openai_api_key
   ```
3. Start the app:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000`

## Usage
- Go to the **Explain** tab to ask a topic question.
- Go to the **Quiz** tab to paste notes and generate a practice quiz.
- Submit quiz answers to save weaknesses automatically.
- Use **Weaknesses** to review missed items and focus study time.
- Use **Learning Style** for adaptive study advice.

## Project structure
- `server.js` — Express backend with AI endpoints
- `public/index.html` — frontend UI
- `public/app.js` — frontend logic and AI interactions
- `public/styles.css` — UI styles
- `package.json` — dependencies and start script

## API endpoints
- `POST /api/explain` — generate an explanation
- `POST /api/quiz` — generate quiz questions from notes
- `POST /api/adapt` — return learning style recommendations
- `POST /api/weakness` — analyze quiz answers and track weaknesses

## Notes
- The app uses the OpenAI `openai` package and `gpt-4o-mini`.
- Weakness tracking is saved in browser local storage.
- Make sure `OPENAI_API_KEY` is configured before running.



screenshots/Screenshot 2026-04-20 140638.png
