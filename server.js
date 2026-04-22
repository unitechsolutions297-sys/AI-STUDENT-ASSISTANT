import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Configuration, OpenAIApi } from 'openai';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const openaiKey = process.env.OPENAI_API_KEY;
if (!openaiKey) {
  console.warn('WARNING: OPENAI_API_KEY is not set. The API routes will fail until it is configured.');
}

const configuration = new Configuration({ apiKey: openaiKey });
const openai = new OpenAIApi(configuration);

const parseAIJson = (text) => {
  if (!text || typeof text !== 'string') return null;
  try {
    return JSON.parse(text.trim());
  } catch {
    return null;
  }
};

const normalizeText = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s\W_]+/g, ' ')
    .trim();

app.post('/api/explain', async (req, res) => {
  const { topic, style } = req.body;
  if (!topic || typeof topic !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid topic field.' });
  }

  const learningStyle = style && typeof style === 'string' ? style : 'simple';
  const prompt = `Explain \"${topic}\" in simple terms for a student using a ${learningStyle} learning style. ` +
    'Include a short explanation, one example, and one real-life analogy. ' +
    'Return a single valid JSON object with keys explanation, examples, and analogy.';

  try {
    const completion = await openai.createChatCompletion({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are an empathetic student tutor who explains concepts clearly.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 400,
    });

    const text = completion.data.choices?.[0]?.message?.content || '';
    const parsed = parseAIJson(text);

    if (parsed && typeof parsed === 'object') {
      return res.json({
        explanation: parsed.explanation || '',
        examples: parsed.examples || '',
        analogy: parsed.analogy || '',
      });
    }

    const fallback = { explanation: text.trim(), examples: '', analogy: '' };
    return res.json(fallback);
  } catch (error) {
    console.error('Explain API error:', error?.response?.data || error.message || error);
    res.status(500).json({ error: 'Failed to generate explanation. Please try again later.' });
  }
});

app.post('/api/quiz', async (req, res) => {
  const { notes, style } = req.body;
  if (!notes || typeof notes !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid notes field.' });
  }

  const learningStyle = style && typeof style === 'string' ? style : 'simple';
  const prompt = `Create a short quiz from these notes using a ${learningStyle} learning style. ` +
    'Generate exactly three questions and include the correct answers. ' +
    'Return JSON with a quiz array where each item has question, type, choices (optional), and answer.' +
    `\nNotes:\n${notes}`;

  try {
    const completion = await openai.createChatCompletion({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a helpful tutor creating study quizzes.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 450,
    });

    const text = completion.data.choices?.[0]?.message?.content || '';
    const parsed = parseAIJson(text);
    if (parsed && Array.isArray(parsed.quiz)) {
      return res.json({ quiz: parsed.quiz });
    }

    return res.status(500).json({ error: 'Could not parse quiz from AI response.' });
  } catch (error) {
    console.error('Quiz API error:', error?.response?.data || error.message || error);
    res.status(500).json({ error: 'Failed to generate quiz. Please try again later.' });
  }
});

app.post('/api/adapt', async (req, res) => {
  const { style } = req.body;
  if (!style || typeof style !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid style field.' });
  }

  const prompt = `You are an adaptive learning coach. For a ${style} learner, create a short study tip and a daily action to practice concepts effectively. ` +
    'Return valid JSON with keys recommendation and tip.';

  try {
    const completion = await openai.createChatCompletion({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a supportive learning coach.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 240,
    });

    const text = completion.data.choices?.[0]?.message?.content || '';
    const parsed = parseAIJson(text);
    if (parsed && typeof parsed === 'object') {
      return res.json({
        recommendation: parsed.recommendation || '',
        tip: parsed.tip || '',
      });
    }

    res.status(500).json({ error: 'Could not parse adaptation advice from AI response.' });
  } catch (error) {
    console.error('Adapt API error:', error?.response?.data || error.message || error);
    res.status(500).json({ error: 'Failed to generate adaptive learning advice. Please try again later.' });
  }
});

app.post('/api/weakness', (req, res) => {
  const { quiz, responses } = req.body;
  if (!Array.isArray(quiz) || typeof responses !== 'object') {
    return res.status(400).json({ error: 'Missing or invalid quiz or responses.' });
  }

  const weaknesses = quiz.map((item, index) => {
    const userAnswer = responses[index];
    const correctAnswer = item.answer;
    const normalizedUser = normalizeText(userAnswer);
    let normalizedCorrect = normalizeText(correctAnswer);

    if (item.choices && typeof userAnswer === 'string' && userAnswer.trim().length === 1) {
      const letters = ['a', 'b', 'c', 'd'];
      const choiceIndex = letters.indexOf(userAnswer.trim().toLowerCase());
      if (choiceIndex >= 0 && item.choices[choiceIndex]) {
        normalizedUser = normalizeText(item.choices[choiceIndex]);
      }
    }

    const isCorrect = normalizedUser === normalizedCorrect;
    return {
      question: item.question || `Question ${index + 1}`,
      expected: correctAnswer || '',
      given: userAnswer || '',
      correct: isCorrect,
      insight: isCorrect
        ? 'Good work on this one.'
        : 'Review this topic again to strengthen your understanding.',
    };
  });

  const summary = weaknesses.filter((item) => !item.correct).length
    ? 'Some answers were incorrect. Focus on the questions marked as weak.'
    : 'Great job! All answers look correct.';

  res.json({ weaknesses, summary });
});

app.listen(port, () => {
  console.log(`AI Student Learning App backend running at http://localhost:${port}`);
});
