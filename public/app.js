const panels = document.querySelectorAll('.panel');
const tabs = document.querySelectorAll('.tab-button');
const explainForm = document.getElementById('topic-form');
const explainStyle = document.getElementById('explain-style');
const explainStatus = document.getElementById('explain-status');
const explainResults = document.getElementById('explain-results');
const explanationEl = document.getElementById('result-explanation');
const examplesEl = document.getElementById('result-examples');
const analogyEl = document.getElementById('result-analogy');

const quizFormInput = document.getElementById('quiz-form-input');
const quizNotes = document.getElementById('notes-input');
const quizStyle = document.getElementById('quiz-style');
const generateQuizButton = document.getElementById('generate-quiz-button');
const quizStatus = document.getElementById('quiz-status');
const quizQuestionsForm = document.getElementById('quiz-questions-form');
const quizQuestionsContainer = document.getElementById('quiz-questions');
const quizSummary = document.getElementById('quiz-summary');

const weaknessList = document.getElementById('weakness-list');
const clearWeaknessesButton = document.getElementById('clear-weaknesses');

const dashboardSummary = document.getElementById('dashboard-summary');
const dashboardExplanationTopic = document.getElementById('dashboard-explanation-topic');
const dashboardExplanationStyle = document.getElementById('dashboard-explanation-style');
const dashboardQuizCount = document.getElementById('dashboard-quiz-count');
const dashboardLastQuizStyle = document.getElementById('dashboard-last-quiz-style');
const dashboardWeaknessCount = document.getElementById('dashboard-weakness-count');
const dashboardLastWeakness = document.getElementById('dashboard-last-weakness');
const dashboardAdaptStyle = document.getElementById('dashboard-adapt-style');
const dashboardAdaptTip = document.getElementById('dashboard-adapt-tip');
const refreshDashboardButton = document.getElementById('refresh-dashboard');

const adaptStyle = document.getElementById('adapt-style');
const adaptButton = document.getElementById('adapt-button');
const adaptStatus = document.getElementById('adapt-status');
const adaptResults = document.getElementById('adapt-results');
const adaptRecommendation = document.getElementById('adapt-recommendation');
const adaptTip = document.getElementById('adapt-tip');

let currentQuiz = [];
const WEAKNESS_STORAGE_KEY = 'aiStudentWeaknesses';
const DASHBOARD_STORAGE_KEY = 'aiStudentDashboard';

const showPanel = (targetId) => {
  panels.forEach((panel) => panel.id === targetId ? panel.classList.remove('hidden') : panel.classList.add('hidden'));
  tabs.forEach((tab) => tab.dataset.target === targetId ? tab.classList.add('active') : tab.classList.remove('active'));
};

const renderStatus = (element, message, type) => {
  element.textContent = message;
  element.className = `status ${type}`;
};

const saveWeaknesses = (list) => localStorage.setItem(WEAKNESS_STORAGE_KEY, JSON.stringify(list));
const loadWeaknesses = () => {
  try {
    return JSON.parse(localStorage.getItem(WEAKNESS_STORAGE_KEY)) || [];
  } catch {
    return [];
  }
};

const renderWeaknesses = () => {
  const weaknesses = loadWeaknesses();
  if (!weaknesses.length) {
    weaknessList.innerHTML = '<article><p>No tracked weaknesses yet. Generate a quiz and submit answers to begin.</p></article>';
    return;
  }

  const items = weaknesses.map((item, index) => `
    <article>
      <h3>Question ${index + 1}</h3>
      <p><strong>Question:</strong> ${item.question}</p>
      <p><strong>Your answer:</strong> ${item.given}</p>
      <p><strong>Correct answer:</strong> ${item.expected}</p>
      <p><strong>Status:</strong> ${item.correct ? 'Correct' : 'Needs review'}</p>
      <p>${item.insight}</p>
    </article>
  `).join('');

  weaknessList.innerHTML = items;
};

const saveDashboardData = (data) => {
  const existing = JSON.parse(localStorage.getItem(DASHBOARD_STORAGE_KEY) || '{}');
  const merged = { ...existing, ...data, updatedAt: new Date().toISOString() };
  localStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify(merged));
};

const loadDashboardData = () => {
  try {
    return JSON.parse(localStorage.getItem(DASHBOARD_STORAGE_KEY)) || {};
  } catch {
    return {};
  }
};

const renderDashboard = () => {
  const data = loadDashboardData();
  const weaknesses = loadWeaknesses();
  dashboardSummary.textContent = data.updatedAt
    ? `Last updated ${new Date(data.updatedAt).toLocaleString()}.`
    : 'Your dashboard summary will appear after you use the app.';
  dashboardExplanationTopic.textContent = data.lastExplanationTopic
    ? `Topic: ${data.lastExplanationTopic}`
    : 'No explanation generated yet.';
  dashboardExplanationStyle.textContent = data.lastExplanationStyle
    ? `Style: ${data.lastExplanationStyle}`
    : '';
  dashboardQuizCount.textContent = `Quizzes generated: ${data.quizCount || 0}`;
  dashboardLastQuizStyle.textContent = data.lastQuizStyle
    ? `Last quiz style: ${data.lastQuizStyle}`
    : '';
  dashboardWeaknessCount.textContent = `Tracked weaknesses: ${weaknesses.length}`;
  dashboardLastWeakness.textContent = data.lastWeaknessSummary || 'Submit a quiz to track weaknesses.';
  dashboardAdaptStyle.textContent = data.lastAdaptStyle
    ? `Last style: ${data.lastAdaptStyle}`
    : 'No adaptive guidance requested yet.';
  dashboardAdaptTip.textContent = data.lastAdaptTip || '';
};

const refreshDashboard = () => {
  renderDashboard();
};

const normalizeAnswer = (value) =>
  String(value || '').trim().toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').trim();

const buildQuizMarkup = (quiz) => {
  if (!Array.isArray(quiz) || quiz.length === 0) {
    quizQuestionsContainer.innerHTML = '<article><p>No quiz questions available.</p></article>';
    return;
  }

  currentQuiz = quiz;
  quizQuestionsContainer.innerHTML = quiz.map((item, index) => {
    const choicesMarkup = item.choices && item.choices.length
      ? `<div class="quiz-choice-list">${item.choices.map((choice, choiceIndex) => `
          <label>
            <input type="radio" name="answer-${index}" value="${choiceIndex}" />
            ${String.fromCharCode(65 + choiceIndex)}. ${choice}
          </label>`).join('')}</div>`
      : `<textarea name="answer-${index}" rows="2" placeholder="Write your answer"></textarea>`;

    return `
      <article class="quiz-question-card">
        <h3>Question ${index + 1}</h3>
        <p>${item.question}</p>
        ${choicesMarkup}
      </article>
    `;
  }).join('');
};

const collectQuizResponses = () => {
  return currentQuiz.map((item, index) => {
    if (item.choices && item.choices.length) {
      const selected = quizQuestionsForm.querySelector(`input[name="answer-${index}"]:checked`);
      if (selected) {
        const choiceIndex = Number(selected.value);
        return item.choices[choiceIndex] || '';
      }
      return '';
    }

    const textarea = quizQuestionsForm.querySelector(`textarea[name="answer-${index}"]`);
    return textarea ? textarea.value.trim() : '';
  });
};

const updateWeaknessTracker = (weaknesses) => {
  saveWeaknesses(weaknesses);
  renderWeaknesses();
};

const fetchJson = async (url, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorPayload = await response.json().catch(() => ({}));
    throw new Error(errorPayload.error || 'Server error');
  }
  return response.json();
};

tabs.forEach((tab) => {
  tab.addEventListener('click', () => showPanel(tab.dataset.target));
});

explainForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const topic = document.getElementById('topic-input').value.trim();
  const style = explainStyle.value;
  if (!topic) return;

  explainResults.classList.add('hidden');
  renderStatus(explainStatus, 'Generating explanation…', 'loading');

  try {
    const data = await fetchJson('/api/explain', { topic, style });
    explanationEl.textContent = data.explanation || 'No explanation returned.';
    examplesEl.textContent = data.examples || 'No example returned.';
    analogyEl.textContent = data.analogy || 'No analogy returned.';
    explainResults.classList.remove('hidden');
    saveDashboardData({ lastExplanationTopic: topic, lastExplanationStyle: style });
    renderDashboard();
    renderStatus(explainStatus, 'Explanation ready.', 'success');
  } catch (error) {
    renderStatus(explainStatus, `Error: ${error.message}`, 'error');
  }
});

generateQuizButton.addEventListener('click', async () => {
  const notes = quizNotes.value.trim();
  const style = quizStyle.value;
  if (!notes) {
    renderStatus(quizStatus, 'Please enter notes to generate a quiz.', 'error');
    return;
  }

  quizQuestionsForm.classList.add('hidden');
  quizSummary.classList.add('hidden');
  renderStatus(quizStatus, 'Generating quiz…', 'loading');

  try {
    const previousDashboard = loadDashboardData();
    const nextCount = (previousDashboard.quizCount || 0) + 1;
    const data = await fetchJson('/api/quiz', { notes, style });
    buildQuizMarkup(data.quiz);
    quizQuestionsForm.classList.remove('hidden');
    saveDashboardData({ quizCount: nextCount, lastQuizStyle: style });
    renderDashboard();
    renderStatus(quizStatus, 'Quiz created. Answer the questions below.', 'success');
  } catch (error) {
    renderStatus(quizStatus, `Error: ${error.message}`, 'error');
  }
});

quizQuestionsForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const responses = collectQuizResponses();
  if (!currentQuiz.length) {
    renderStatus(quizStatus, 'No quiz is ready. Generate one first.', 'error');
    return;
  }

  renderStatus(quizStatus, 'Checking your answers…', 'loading');

  try {
    const payload = await fetchJson('/api/weakness', { quiz: currentQuiz, responses });
    const wrongCount = payload.weaknesses.filter((item) => !item.correct).length;
    quizSummary.textContent = payload.summary;
    quizSummary.classList.remove('hidden');
    quizSummary.className = wrongCount === 0 ? 'status success' : 'status error';
    updateWeaknessTracker(payload.weaknesses);
    saveDashboardData({ lastWeaknessSummary: payload.summary });
    renderDashboard();
    renderStatus(quizStatus, 'Quiz reviewed and weaknesses updated.', 'success');
  } catch (error) {
    renderStatus(quizStatus, `Error: ${error.message}`, 'error');
  }
});

clearWeaknessesButton.addEventListener('click', () => {
  saveWeaknesses([]);
  saveDashboardData({ lastWeaknessSummary: 'Weaknesses cleared.' });
  renderWeaknesses();
  renderDashboard();
});

refreshDashboardButton.addEventListener('click', () => {
  refreshDashboard();
});

adaptButton.addEventListener('click', async () => {
  const style = adaptStyle.value;
  adaptResults.classList.add('hidden');
  renderStatus(adaptStatus, 'Generating adaptive guidance…', 'loading');

  try {
    const data = await fetchJson('/api/adapt', { style });
    adaptRecommendation.textContent = data.recommendation || 'No recommendation returned.';
    adaptTip.textContent = data.tip || 'No tip returned.';
    adaptResults.classList.remove('hidden');
    saveDashboardData({ lastAdaptStyle: style, lastAdaptTip: data.tip || '' });
    renderDashboard();
    renderStatus(adaptStatus, 'Learning style guidance ready.', 'success');
  } catch (error) {
    renderStatus(adaptStatus, `Error: ${error.message}`, 'error');
  }
});

showPanel('dashboard-panel');
renderWeaknesses();
renderDashboard();
