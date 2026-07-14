// Minna no Nihongo Flashcards App Logic

// App State
const state = {
  currentTab: 'dashboard', // dashboard, flashcards, quiz, grammar, dictionary
  selectedLesson: 1, // 1 to 10
  learningMode: 'vocab', // vocab, expressions
  flashcards: {
    cards: [],
    currentIndex: 0,
    isFlipped: false,
    showKanjiFirst: false,
    autoSpeak: false,
  },
  quiz: {
    active: false,
    questions: [],
    currentIndex: 0,
    score: 0,
    wrongAnswers: [], // Array of { word, userAnswer, correctOption }
    answered: false,
    selectedOption: null,
  },
  dict: {
    searchQuery: '',
    lessonFilter: 'all',
    posFilter: 'all',
  },
  progress: {}, // { 'lesson_wordId': 'mastered' | 'learning' | 'unlearned' }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  loadProgress();
  initTabs();
  initDashboard();
  initFlashcardControls();
  initQuizControls();
  initGrammarControls();
  initDictionary();
  initTheme();
  
  // Render initial tab
  switchTab('dashboard');
});

// Load / Save Progress using localStorage
function loadProgress() {
  const saved = localStorage.getItem('nihongo_deck_progress');
  if (saved) {
    try {
      state.progress = JSON.parse(saved);
    } catch (e) {
      state.progress = {};
    }
  } else {
    state.progress = {};
  }
}

function saveProgress() {
  localStorage.setItem('nihongo_deck_progress', JSON.stringify(state.progress));
  updateDashboardProgress();
}

function updateWordProgress(lessonNum, wordId, status) {
  const key = `${lessonNum}_${wordId}`;
  state.progress[key] = status;
  saveProgress();
}

function getWordProgress(lessonNum, wordId) {
  const key = `${lessonNum}_${wordId}`;
  return state.progress[key] || 'unlearned';
}

// Theme Handling
function initTheme() {
  const toggleBtn = document.getElementById('theme-toggle-btn');
  const savedTheme = localStorage.getItem('nihongo_deck_theme') || 'dark';
  
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
    updateThemeIcon('light');
  } else {
    document.body.classList.remove('light-theme');
    updateThemeIcon('dark');
  }
  
  toggleBtn.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-theme');
    const newTheme = isLight ? 'light' : 'dark';
    localStorage.setItem('nihongo_deck_theme', newTheme);
    updateThemeIcon(newTheme);
  });
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('theme-toggle-icon');
  if (theme === 'light') {
    // Show Moon icon for light theme (meaning click will switch to dark)
    icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
  } else {
    // Show Sun icon for dark theme
    icon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
  }
}

// Navigation Tabs
function initTabs() {
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = link.getAttribute('data-tab');
      switchTab(tab);
    });
  });
}

function switchTab(tabName) {
  state.currentTab = tabName;
  
  // Update Navbar Active States
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('data-tab') === tabName) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
  
  // Hide all sections
  document.querySelectorAll('.section').forEach(sec => {
    sec.classList.remove('active');
  });
  
  // Show active section
  const activeSec = document.getElementById(`${tabName}-section`);
  if (activeSec) {
    activeSec.classList.add('active');
  }
  
  // Custom Tab Loading Actions
  if (tabName === 'dashboard') {
    updateDashboardProgress();
  } else if (tabName === 'grammar') {
    loadGrammarLesson(state.selectedLesson);
  } else if (tabName === 'dictionary') {
    renderDictionary();
  } else if (tabName === 'flashcards') {
    startFlashcards(state.selectedLesson, state.learningMode);
  } else if (tabName === 'quiz') {
    if (!state.quiz.active) {
      startNewQuiz(state.selectedLesson);
    }
  }
  
  window.scrollTo(0, 0);
}

// Dashboard Page logic
function initDashboard() {
  const grid = document.getElementById('dashboard-grid');
  grid.innerHTML = '';
  
  window.VOCAB_DATA.forEach(lesson => {
    const card = document.createElement('div');
    card.className = 'lesson-card';
    card.setAttribute('data-lesson', lesson.lesson);
    
    // Quick descriptions for each lesson
    const descriptions = {
      1: "Giới thiệu bản thân, quốc tịch, nghề nghiệp. Ngữ pháp は, です, じゃありません.",
      2: "Chỉ định từ, sở hữu vật dụng. Ngữ pháp これ, それ, あれ, この, その, あの.",
      3: "Đại từ chỉ nơi chốn, hỏi mua đồ, xuất xứ. Ngữ pháp ここ, そこ, あそこ, どこ.",
      4: "Giờ giấc, ngày nghỉ, thời gian biểu, hành động. Ngữ pháp ます, ました, から, まで.",
      5: "Phương tiện di chuyển, đi cùng ai, khi nào. Ngữ pháp へ行きます, で, と.",
      6: "Ăn uống, xem phim, địa điểm hành động, rủ rê. Ngữ pháp をします, で, ませんか.",
      7: "Sử dụng công cụ, tặng quà, nhận quà. Ngữ pháp で V, に あげます, もらいます.",
      8: "Khen ngợi, miêu tả tính chất của người và vật. Ngữ pháp Tính từ đuôi な và đuôi い.",
      9: "Sở thích, sở hữu, hiểu biết, nguyên nhân. Ngữ pháp があります, わかります, から.",
      10: "Sự tồn tại của người/vật, vị trí tương đối. Ngữ pháp あります, います, N の Vị trí, N や N など."
    };
    
    card.innerHTML = `
      <div class="lesson-badge">${lesson.lesson}</div>
      <h3>Bài ${lesson.lesson}</h3>
      <p class="description">${descriptions[lesson.lesson] || 'Học từ vựng và ngữ pháp của bài học.'}</p>
      
      <div class="progress-container">
        <div class="progress-info">
          <span>Tiến độ thuộc</span>
          <span class="pct" id="progress-pct-${lesson.lesson}">0%</span>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" id="progress-bar-${lesson.lesson}" style="width: 0%"></div>
        </div>
      </div>
      
      <div class="lesson-card-buttons">
        <button class="btn btn-primary start-cards" data-lesson="${lesson.lesson}">Thẻ học</button>
        <button class="btn btn-secondary start-quiz" data-lesson="${lesson.lesson}">Luyện tập</button>
      </div>
    `;
    
    // Card clicks
    card.addEventListener('click', (e) => {
      // Avoid triggering when clicking child buttons
      if (e.target.tagName.toLowerCase() === 'button') return;
      state.selectedLesson = lesson.lesson;
      state.learningMode = 'vocab';
      switchTab('flashcards');
    });
    
    grid.appendChild(card);
  });
  
  // Attach buttons events
  document.querySelectorAll('.start-cards').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.selectedLesson = parseInt(btn.getAttribute('data-lesson'));
      state.learningMode = 'vocab';
      switchTab('flashcards');
    });
  });
  
  document.querySelectorAll('.start-quiz').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.selectedLesson = parseInt(btn.getAttribute('data-lesson'));
      state.quiz.active = false; // Reset active state to force a new quiz
      switchTab('quiz');
    });
  });
  
  updateDashboardProgress();
}

function updateDashboardProgress() {
  window.VOCAB_DATA.forEach(lesson => {
    const totalWords = lesson.vocabulary.length;
    let masteredCount = 0;
    
    lesson.vocabulary.forEach(word => {
      if (getWordProgress(lesson.lesson, word.id) === 'mastered') {
        masteredCount++;
      }
    });
    
    const pct = totalWords > 0 ? Math.round((masteredCount / totalWords) * 100) : 0;
    
    const pctLabel = document.getElementById(`progress-pct-${lesson.lesson}`);
    const bar = document.getElementById(`progress-bar-${lesson.lesson}`);
    
    if (pctLabel && bar) {
      pctLabel.innerText = `${pct}% (${masteredCount}/${totalWords})`;
      bar.style.width = `${pct}%`;
    }
  });
}

// Japanese Text-to-Speech (TTS)
function speakJapanese(text) {
  if (!('speechSynthesis' in window)) return;
  
  // Cancel current speech
  window.speechSynthesis.cancel();
  
  // Clean text from hints inside brackets
  // e.g. "すき[な]" -> "すき" or "[にほんごが～]" -> "にほんごが"
  // For better pronunciation, we remove bracket instructions
  let cleaned = text.replace(/\[.*?\]/g, '').replace(/\(.*?\)/g, '');
  cleaned = cleaned.replace(/～/g, '').replace(/－/g, '');
  cleaned = cleaned.trim();
  
  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.lang = 'ja-JP';
  
  // Try to find a Japanese voice
  const voices = window.speechSynthesis.getVoices();
  const jaVoice = voices.find(voice => voice.lang.includes('ja-JP'));
  if (jaVoice) {
    utterance.voice = jaVoice;
  }
  
  utterance.rate = 0.85; // slightly slower for learners
  window.speechSynthesis.speak(utterance);
}

// Ensure voices are loaded (some browsers load async)
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {};
}

// Flashcard Room Logic
function initFlashcardControls() {
  const card = document.getElementById('flashcard');
  const ttsBtn = document.getElementById('card-tts-btn');
  const flipBtn = document.getElementById('control-flip');
  const prevBtn = document.getElementById('control-prev');
  const nextBtn = document.getElementById('control-next');
  const shuffleBtn = document.getElementById('control-shuffle');
  
  // Filters and settings
  const modeSelect = document.getElementById('card-mode-select');
  const lessonSelect = document.getElementById('card-lesson-select');
  const kanjiFirstCheck = document.getElementById('kanji-first-check');
  const autoSpeakCheck = document.getElementById('auto-speak-check');
  
  // Card click flips it
  card.addEventListener('click', flipCard);
  flipBtn.addEventListener('click', flipCard);
  
  // Card TTS
  ttsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const current = state.flashcards.cards[state.flashcards.currentIndex];
    if (current) {
      speakJapanese(current.word || current.japanese);
    }
  });
  
  // Navigation
  prevBtn.addEventListener('click', prevCard);
  nextBtn.addEventListener('click', nextCard);
  shuffleBtn.addEventListener('click', shuffleDeck);
  
  // Settings listeners
  modeSelect.addEventListener('change', () => {
    state.learningMode = modeSelect.value;
    startFlashcards(state.selectedLesson, state.learningMode);
  });
  
  lessonSelect.addEventListener('change', () => {
    state.selectedLesson = parseInt(lessonSelect.value);
    startFlashcards(state.selectedLesson, state.learningMode);
  });
  
  kanjiFirstCheck.addEventListener('change', () => {
    state.flashcards.showKanjiFirst = kanjiFirstCheck.checked;
    renderCard();
  });
  
  autoSpeakCheck.addEventListener('change', () => {
    state.flashcards.autoSpeak = autoSpeakCheck.checked;
  });
  
  // Card Rating buttons
  document.getElementById('rate-unlearned').addEventListener('click', (e) => {
    e.stopPropagation();
    rateCurrentCard('unlearned');
  });
  
  document.getElementById('rate-learning').addEventListener('click', (e) => {
    e.stopPropagation();
    rateCurrentCard('learning');
  });
  
  document.getElementById('rate-mastered').addEventListener('click', (e) => {
    e.stopPropagation();
    rateCurrentCard('mastered');
  });
  
  // Keyboard Events
  document.addEventListener('keydown', handleKeyboardShortcuts);
}

function handleKeyboardShortcuts(e) {
  if (state.currentTab !== 'flashcards') return;
  
  // Ignore shortcuts if focusing in input
  if (document.activeElement.tagName.toLowerCase() === 'input' || document.activeElement.tagName.toLowerCase() === 'select') return;
  
  if (e.code === 'Space') {
    e.preventDefault();
    flipCard();
  } else if (e.code === 'ArrowLeft') {
    prevCard();
  } else if (e.code === 'ArrowRight') {
    nextCard();
  } else if (e.code === 'Digit1' || e.code === 'Numpad1') {
    if (state.flashcards.isFlipped && state.learningMode === 'vocab') rateCurrentCard('unlearned');
  } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
    if (state.flashcards.isFlipped && state.learningMode === 'vocab') rateCurrentCard('learning');
  } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
    if (state.flashcards.isFlipped && state.learningMode === 'vocab') rateCurrentCard('mastered');
  } else if (e.code === 'KeyV') {
    // Play audio
    const current = state.flashcards.cards[state.flashcards.currentIndex];
    if (current) {
      speakJapanese(current.word || current.japanese);
    }
  }
}

function startFlashcards(lessonNum, mode) {
  state.selectedLesson = lessonNum;
  state.learningMode = mode;
  
  // Sync dropdowns
  document.getElementById('card-lesson-select').value = lessonNum;
  document.getElementById('card-mode-select').value = mode;
  
  // Set screen title
  document.getElementById('flashcard-lesson-title').innerText = `Bài ${lessonNum} - ${mode === 'vocab' ? 'Từ vựng' : 'Mẫu câu giao tiếp'}`;
  
  // Fetch vocabulary or expressions list
  const lessonData = window.VOCAB_DATA.find(l => l.lesson === lessonNum);
  if (!lessonData) return;
  
  if (mode === 'vocab') {
    state.flashcards.cards = [...lessonData.vocabulary];
    // Show rating controls on vocab mode
    document.getElementById('rating-controls-block').style.display = 'block';
  } else {
    state.flashcards.cards = [...lessonData.expressions];
    // Hide rating controls on expressions mode
    document.getElementById('rating-controls-block').style.display = 'none';
  }
  
  state.flashcards.currentIndex = 0;
  state.flashcards.isFlipped = false;
  
  renderCard();
}

function renderCard() {
  const cardInner = document.getElementById('card-inner');
  cardInner.classList.remove('is-flipped');
  state.flashcards.isFlipped = false;
  
  const total = state.flashcards.cards.length;
  const currentIdx = state.flashcards.currentIndex;
  const current = state.flashcards.cards[currentIdx];
  
  // Update progress bar
  document.getElementById('card-counter-label').innerText = `${currentIdx + 1} / ${total}`;
  const progressPct = total > 0 ? ((currentIdx + 1) / total) * 100 : 0;
  document.getElementById('card-progress-bar-fill').style.width = `${progressPct}%`;
  
  if (!current) {
    document.getElementById('card-word-front').innerText = "Trống";
    document.getElementById('card-kanji-front').innerText = "";
    return;
  }
  
  // Front face rendering
  const wordFront = document.getElementById('card-word-front');
  const kanjiFront = document.getElementById('card-kanji-front');
  const posFront = document.getElementById('card-pos-front');
  
  if (state.learningMode === 'vocab') {
    // Vocab Card
    posFront.style.display = 'block';
    posFront.innerText = current.pos || 'Từ vựng';
    
    // Choose what to show first based on settings
    if (state.flashcards.showKanjiFirst && current.kanji) {
      wordFront.innerText = current.kanji;
      kanjiFront.innerText = current.word; // Hiragana underneath
    } else {
      wordFront.innerText = current.word;
      if (current.kanji) {
        kanjiFront.innerText = current.kanji;
      } else {
        kanjiFront.innerText = '';
      }
    }
    
    // Back face rendering
    document.getElementById('card-back-jp').innerText = current.word;
    document.getElementById('card-back-kanji').innerText = current.kanji ? current.kanji : '';
    document.getElementById('card-back-sino-viet').innerText = current.sino_vietnamese ? current.sino_vietnamese : '';
    document.getElementById('card-back-meaning').innerText = current.meaning;
    
    // Display card stats/progress status on back
    const status = getWordProgress(state.selectedLesson, current.id);
    updateRatingActiveButton(status);
    
  } else {
    // Expression Card
    posFront.style.display = 'block';
    posFront.innerText = 'Giao tiếp';
    
    wordFront.innerText = current.japanese;
    kanjiFront.innerText = current.reading ? current.reading : '';
    
    // Back face rendering
    document.getElementById('card-back-jp').innerText = current.japanese;
    document.getElementById('card-back-kanji').innerText = current.reading ? current.reading : '';
    document.getElementById('card-back-sino-viet').innerText = 'MẪU CÂU';
    document.getElementById('card-back-meaning').innerText = current.meaning;
  }
  
  // Auto-speak if enabled
  if (state.flashcards.autoSpeak) {
    // Delay voice slightly to allow card animation
    setTimeout(() => {
      if (state.flashcards.currentIndex === currentIdx && state.currentTab === 'flashcards' && !state.flashcards.isFlipped) {
        speakJapanese(current.word || current.japanese);
      }
    }, 300);
  }
}

function flipCard() {
  const cardInner = document.getElementById('card-inner');
  state.flashcards.isFlipped = !state.flashcards.isFlipped;
  
  if (state.flashcards.isFlipped) {
    cardInner.classList.add('is-flipped');
    // Speak on flip if we want (can also auto-speak meaning or kanji)
  } else {
    cardInner.classList.remove('is-flipped');
  }
}

function prevCard() {
  if (state.flashcards.currentIndex > 0) {
    state.flashcards.currentIndex--;
    renderCard();
  }
}

function nextCard() {
  if (state.flashcards.currentIndex < state.flashcards.cards.length - 1) {
    state.flashcards.currentIndex++;
    renderCard();
  }
}

function shuffleDeck() {
  const cards = state.flashcards.cards;
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  state.flashcards.currentIndex = 0;
  renderCard();
}

function rateCurrentCard(status) {
  const current = state.flashcards.cards[state.flashcards.currentIndex];
  if (current && state.learningMode === 'vocab') {
    updateWordProgress(state.selectedLesson, current.id, status);
    updateRatingActiveButton(status);
    
    // Success flash feedback, then advance to next card after a brief delay
    const activeBtn = document.getElementById(`rate-${status}`);
    activeBtn.style.transform = 'scale(1.1)';
    
    setTimeout(() => {
      activeBtn.style.transform = 'none';
      nextCard();
    }, 200);
  }
}

function updateRatingActiveButton(status) {
  // Clear active styles
  document.getElementById('rate-unlearned').style.borderColor = 'transparent';
  document.getElementById('rate-learning').style.borderColor = 'transparent';
  document.getElementById('rate-mastered').style.borderColor = 'transparent';
  
  // Highlight active
  const btn = document.getElementById(`rate-${status}`);
  if (btn) {
    btn.style.borderColor = '#fff';
  }
}

// Quiz Room Logic
function initQuizControls() {
  document.getElementById('quiz-next-btn').addEventListener('click', nextQuizQuestion);
  document.getElementById('quiz-restart-btn').addEventListener('click', () => startNewQuiz(state.selectedLesson));
  
  const quizLessonSelect = document.getElementById('quiz-lesson-select');
  quizLessonSelect.addEventListener('change', () => {
    state.selectedLesson = parseInt(quizLessonSelect.value);
    startNewQuiz(state.selectedLesson);
  });
}

function startNewQuiz(lessonNum) {
  state.selectedLesson = lessonNum;
  document.getElementById('quiz-lesson-select').value = lessonNum;
  
  const lessonData = window.VOCAB_DATA.find(l => l.lesson === lessonNum);
  if (!lessonData || lessonData.vocabulary.length < 4) {
    alert("Không đủ từ vựng để tạo bài trắc nghiệm (cần tối thiểu 4 từ).");
    return;
  }
  
  state.quiz.active = true;
  state.quiz.currentIndex = 0;
  state.quiz.score = 0;
  state.quiz.wrongAnswers = [];
  state.quiz.answered = false;
  state.quiz.selectedOption = null;
  
  // Render layout container changes
  document.getElementById('quiz-game-panel').style.display = 'block';
  document.getElementById('quiz-results-panel').style.display = 'none';
  
  // Generate Quiz Questions
  // Let's create a quiz of 10 questions, or length of vocabulary, whichever is smaller.
  const vocab = [...lessonData.vocabulary];
  
  // Shuffle words to select questions
  for (let i = vocab.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [vocab[i], vocab[j]] = [vocab[j], vocab[i]];
  }
  
  const questionCount = Math.min(10, vocab.length);
  const quizWords = vocab.slice(0, questionCount);
  
  state.quiz.questions = quizWords.map(word => {
    // Determine question type: 0 = JP to VN, 1 = VN to JP
    const type = Math.random() > 0.5 ? 0 : 1;
    
    // Get distractors from the remaining vocabulary
    const pool = lessonData.vocabulary.filter(w => w.id !== word.id);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const distractors = pool.slice(0, 3);
    
    // Options
    let options = [];
    let correctText = "";
    
    if (type === 0) {
      // Question: Japanese word
      // Options: meanings
      correctText = word.meaning;
      options = [
        word.meaning,
        distractors[0] ? distractors[0].meaning : "Đáp án A",
        distractors[1] ? distractors[1].meaning : "Đáp án B",
        distractors[2] ? distractors[2].meaning : "Đáp án C"
      ];
    } else {
      // Question: Meaning
      // Options: Hiragana/Kanji words
      correctText = word.word + (word.kanji ? ` (${word.kanji})` : "");
      options = [
        correctText,
        distractors[0] ? distractors[0].word + (distractors[0].kanji ? ` (${distractors[0].kanji})` : "") : "Đáp án A",
        distractors[1] ? distractors[1].word + (distractors[1].kanji ? ` (${distractors[1].kanji})` : "") : "Đáp án B",
        distractors[2] ? distractors[2].word + (distractors[2].kanji ? ` (${distractors[2].kanji})` : "") : "Đáp án C"
      ];
    }
    
    // Shuffle options
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    
    const correctIndex = options.indexOf(type === 0 ? word.meaning : correctText);
    
    return {
      word: word,
      type: type,
      options: options,
      correctIndex: correctIndex
    };
  });
  
  renderQuizQuestion();
}

function renderQuizQuestion() {
  state.quiz.answered = false;
  state.quiz.selectedOption = null;
  
  const questionIdx = state.quiz.currentIndex;
  const total = state.quiz.questions.length;
  const current = state.quiz.questions[questionIdx];
  
  // Hide next button, hide explanation
  document.getElementById('quiz-next-btn').style.display = 'none';
  document.getElementById('quiz-explanation').style.display = 'none';
  
  // Progress & Score
  document.getElementById('quiz-question-counter').innerText = `Câu hỏi ${questionIdx + 1} / ${total}`;
  document.getElementById('quiz-score-value').innerText = `Điểm: ${state.quiz.score} / ${questionIdx}`;
  
  const progressPct = total > 0 ? (questionIdx / total) * 100 : 0;
  document.getElementById('quiz-progress-bar-fill').style.width = `${progressPct}%`;
  
  // Render Question
  const typeLabel = document.getElementById('quiz-question-type');
  const questionText = document.getElementById('quiz-question-text');
  
  if (current.type === 0) {
    typeLabel.innerText = "Chọn ý nghĩa chính xác của từ sau:";
    // Show Hiragana + Kanji if available
    questionText.innerText = current.word.word + (current.word.kanji ? ` [ ${current.word.kanji} ]` : '');
    speakJapanese(current.word.word);
  } else {
    typeLabel.innerText = "Chọn từ tiếng Nhật tương ứng:";
    questionText.innerText = current.word.meaning;
  }
  
  // Render Options
  const grid = document.getElementById('quiz-options-grid');
  grid.innerHTML = '';
  
  current.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option-btn';
    btn.innerHTML = `
      <span>${opt}</span>
      <span class="indicator-icon"></span>
    `;
    btn.addEventListener('click', () => selectQuizOption(idx));
    grid.appendChild(btn);
  });
}

function selectQuizOption(selectedIdx) {
  if (state.quiz.answered) return;
  
  state.quiz.answered = true;
  state.quiz.selectedOption = selectedIdx;
  
  const current = state.quiz.questions[state.quiz.currentIndex];
  const options = document.querySelectorAll('.quiz-option-btn');
  
  // Auto-speak word if in meaning question
  if (current.type === 1) {
    speakJapanese(current.word.word);
  }
  
  const correctIdx = current.correctIndex;
  
  // Mark options
  options.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === correctIdx) {
      btn.classList.add('correct');
      btn.querySelector('.indicator-icon').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (idx === selectedIdx) {
      btn.classList.add('incorrect');
      btn.querySelector('.indicator-icon').innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
    }
  });
  
  if (selectedIdx === correctIdx) {
    state.quiz.score++;
  } else {
    // Record wrong answer
    state.quiz.wrongAnswers.push({
      word: current.word,
      userAnswer: current.options[selectedIdx],
      correctOption: current.options[correctIdx]
    });
  }
  
  // Render explanation details
  document.getElementById('quiz-exp-word').innerText = current.word.word;
  document.getElementById('quiz-exp-kanji').innerText = current.word.kanji ? current.word.kanji : 'Không có';
  document.getElementById('quiz-exp-sino-viet').innerText = current.word.sino_vietnamese ? current.word.sino_vietnamese : 'Không có';
  document.getElementById('quiz-exp-pos').innerText = current.word.pos ? current.word.pos : 'Chưa phân loại';
  document.getElementById('quiz-exp-meaning').innerText = current.word.meaning;
  
  // Show next button and explanation
  document.getElementById('quiz-next-btn').style.display = 'inline-flex';
  document.getElementById('quiz-explanation').style.display = 'block';
}

function nextQuizQuestion() {
  state.quiz.currentIndex++;
  
  if (state.quiz.currentIndex < state.quiz.questions.length) {
    renderQuizQuestion();
  } else {
    endQuiz();
  }
}

function endQuiz() {
  state.quiz.active = false;
  
  // Show results panel
  document.getElementById('quiz-game-panel').style.display = 'none';
  const resultsPanel = document.getElementById('quiz-results-panel');
  resultsPanel.style.display = 'block';
  
  const score = state.quiz.score;
  const total = state.quiz.questions.length;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  
  // Render Score Circle
  document.getElementById('results-score').innerText = `${score}/${total}`;
  
  const emoji = document.getElementById('results-emoji');
  const msg = document.getElementById('results-message');
  
  if (pct >= 90) {
    emoji.innerText = "🏆";
    msg.innerText = "Tuyệt vời! Bạn đã thuộc hầu hết từ vựng của bài học này!";
  } else if (pct >= 70) {
    emoji.innerText = "👏";
    msg.innerText = "Tốt lắm! Bạn nắm khá vững từ vựng, hãy ôn tập thêm nhé.";
  } else if (pct >= 50) {
    emoji.innerText = "💪";
    msg.innerText = "Đang cố gắng! Ôn tập bằng thẻ học và thử lại một lần nữa.";
  } else {
    emoji.innerText = "☕";
    msg.innerText = "Hãy xem lại thẻ học, lắng nghe phát âm và thử sức lại nhé!";
  }
  
  // Wrong Answers review block
  const wrongBlock = document.getElementById('quiz-wrong-review');
  const wrongList = document.getElementById('quiz-wrong-list');
  
  if (state.quiz.wrongAnswers.length > 0) {
    wrongBlock.style.display = 'block';
    wrongList.innerHTML = '';
    
    state.quiz.wrongAnswers.forEach(item => {
      const row = document.createElement('div');
      row.className = 'wrong-word-item';
      row.innerHTML = `
        <div>
          <span class="wrong-word-jp">${item.word.word}</span> ${item.word.kanji ? `[${item.word.kanji}]` : ''}
          <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">
            Đáp án đúng: <span style="color:var(--success-green-hover); font-weight:500;">${item.correctOption}</span>
          </div>
        </div>
        <div style="color:var(--primary-red-hover); text-align:right;">
          Bạn chọn: ${item.userAnswer}
        </div>
      `;
      wrongList.appendChild(row);
    });
  } else {
    wrongBlock.style.display = 'none';
  }
}

// Grammar Tab Logic
function initGrammarControls() {
  const sidebar = document.getElementById('grammar-sidebar');
  sidebar.innerHTML = '';
  
  // Generate side buttons for lessons 1 to 10
  for (let i = 1; i <= 10; i++) {
    const btn = document.createElement('button');
    btn.className = 'grammar-sidebar-btn';
    btn.innerText = `Bài học số ${i}`;
    btn.setAttribute('data-lesson', i);
    btn.addEventListener('click', () => {
      document.querySelectorAll('.grammar-sidebar-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      loadGrammarLesson(i);
    });
    
    if (i === state.selectedLesson) {
      btn.classList.add('active');
    }
    
    sidebar.appendChild(btn);
  }
}

function loadGrammarLesson(lessonNum) {
  state.selectedLesson = lessonNum;
  document.getElementById('grammar-lesson-title').innerText = `Tóm tắt ngữ pháp bài ${lessonNum}`;
  
  const workspace = document.getElementById('grammar-workspace');
  workspace.innerHTML = '';
  
  const rules = window.GRAMMAR_DATA[lessonNum] || [];
  
  if (rules.length === 0) {
    workspace.innerHTML = `<div class="glass-card" style="padding:24px; text-align:center; color:var(--text-muted)">Không tìm thấy dữ liệu ngữ pháp cho bài học này.</div>`;
    return;
  }
  
  rules.forEach(rule => {
    const card = document.createElement('div');
    card.className = 'grammar-card';
    card.innerHTML = `
      <h4>${rule.structure}</h4>
      <p class="explanation">${rule.explanation}</p>
      <div class="grammar-example-block">
        <div class="grammar-example-jp">${rule.example.split('(')[0].trim()}</div>
        <div class="grammar-example-vn">${rule.example.includes('(') ? '(' + rule.example.split('(')[1] : ''}</div>
      </div>
    `;
    workspace.appendChild(card);
  });
}

// Dictionary Logic
function initDictionary() {
  const searchInput = document.getElementById('dict-search-input');
  const lessonSelect = document.getElementById('dict-lesson-filter');
  const posSelect = document.getElementById('dict-pos-filter');
  
  searchInput.addEventListener('input', (e) => {
    state.dict.searchQuery = e.target.value.trim().toLowerCase();
    renderDictionary();
  });
  
  lessonSelect.addEventListener('change', (e) => {
    state.dict.lessonFilter = e.target.value;
    renderDictionary();
  });
  
  posSelect.addEventListener('change', (e) => {
    state.dict.posFilter = e.target.value;
    renderDictionary();
  });
}

function renderDictionary() {
  const tbody = document.getElementById('dict-table-body');
  tbody.innerHTML = '';
  
  // Flatten all words into a single list
  let allWords = [];
  window.VOCAB_DATA.forEach(lesson => {
    lesson.vocabulary.forEach(word => {
      allWords.push({
        ...word,
        lesson: lesson.lesson
      });
    });
  });
  
  // Filter list
  const query = state.dict.searchQuery;
  const lessonFilter = state.dict.lessonFilter;
  const posFilter = state.dict.posFilter;
  
  const filtered = allWords.filter(word => {
    // Query search: matches word, kanji, sino_vietnamese, meaning
    const matchesQuery = !query || 
      word.word.toLowerCase().includes(query) ||
      (word.kanji && word.kanji.toLowerCase().includes(query)) ||
      (word.sino_vietnamese && word.sino_vietnamese.toLowerCase().includes(query)) ||
      word.meaning.toLowerCase().includes(query);
      
    const matchesLesson = lessonFilter === 'all' || word.lesson === parseInt(lessonFilter);
    const matchesPOS = posFilter === 'all' || word.pos === posFilter;
    
    return matchesQuery && matchesLesson && matchesPOS;
  });
  
  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="no-results">Không tìm thấy từ vựng nào khớp với bộ lọc của bạn.</td>
      </tr>
    `;
    return;
  }
  
  filtered.forEach(word => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-weight:600; color:var(--text-muted)">B. ${word.lesson}</td>
      <td class="dict-word-jp">${word.word}</td>
      <td class="dict-word-kanji">${word.kanji ? word.kanji : ''}</td>
      <td class="dict-sino-viet">${word.sino_vietnamese ? word.sino_vietnamese : ''}</td>
      <td><span class="dict-pos">${word.pos ? word.pos : 'N/A'}</span></td>
      <td class="dict-meaning">${word.meaning}</td>
      <td class="dict-action">
        <button class="dict-audio-btn" title="Nghe phát âm">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
        </button>
      </td>
    `;
    
    // Play sound click
    tr.querySelector('.dict-audio-btn').addEventListener('click', () => {
      speakJapanese(word.word);
    });
    
    tbody.appendChild(tr);
  });
}
