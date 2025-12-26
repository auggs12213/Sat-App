// app.js

(function() {

// Constants
const TIME_PER_QUESTION = 60; // seconds

// Global variables
let currentMode = null;
let practiceQuestions = [];
let currentQuestionIndex = 0;
let selectedAnswer = null;
let selectedAnswers = [];
let timerInterval = null;
let timeLeft = TIME_PER_QUESTION;
let isTimed = true;
let startTime = null;
let scores = { total: 0, math: 0, ela: 0, totalQuestions: 0, mathQuestions: 0, elaQuestions: 0 };
let questionsLoaded = false;
let isAutoSubmit = false;

// Load questions (from data/questions.js)
function loadQuestions() {
  questionsLoaded = true;
}

// Helper functions

// Hash password using SHA-256
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Get users from localStorage
function getUsers() {
  const users = localStorage.getItem('sat_users');
  return users ? JSON.parse(users) : {};
}

// Save users to localStorage
function saveUsers(users) {
  localStorage.setItem('sat_users', JSON.stringify(users));
}

// Check if user is logged in
function isLoggedIn() {
  return localStorage.getItem('currentUser') !== null;
}

// Get current user
function getCurrentUser() {
  return localStorage.getItem('currentUser');
}

// Login user
function loginUser(username) {
  localStorage.setItem('currentUser', username);
}

// Logout user
function logoutUser() {
  localStorage.removeItem('currentUser');
}

// Validate password
function validatePassword(password) {
  const rules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[!@#$%^&*]/.test(password)
  };
  return rules;
}

// Update password validation display
function updatePasswordValidation() {
  const password = signupPassword.value;
  const confirm = signupConfirm.value;
  const rules = validatePassword(password);
  const match = password === confirm && password !== '';

  const items = passwordValidation.querySelectorAll('.validation-item');
  items.forEach(item => {
    const rule = item.dataset.rule;
    if (rule === 'match') {
      item.classList.toggle('valid', match);
    } else {
      item.classList.toggle('valid', rules[rule]);
    }
  });

  // Enable/disable signup button
  const allValid = Object.values(rules).every(Boolean) && match;
  signupBtn.disabled = !allValid;
}

// Show screen
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach(screen => screen.classList.add('hidden'));
  document.getElementById(screenId).classList.remove('hidden');
}

// Auth event handlers
async function handleSignup(e) {
  e.preventDefault();
  const username = signupUsername.value.trim();
  const password = signupPassword.value;
  const confirm = signupConfirm.value;

  if (!username || !password) {
    signupError.textContent = 'Please fill in all fields.';
    signupError.classList.remove('hidden');
    return;
  }

  if (username === password) {
    signupError.textContent = 'Username and password cannot be the same.';
    signupError.classList.remove('hidden');
    return;
  }

  const users = getUsers();
  if (users[username]) {
    signupError.textContent = 'Username already exists.';
    signupError.classList.remove('hidden');
    return;
  }

  const passwordHash = await hashPassword(password);
  users[username] = { passwordHash };
  saveUsers(users);

  loginUser(username);
  showScreen('loading');
  loadQuestions();
  loadingScreen.classList.add('hidden');
  homeScreen.classList.remove('hidden');
  usernameDisplay.textContent = username;
}

async function handleLogin(e) {
  e.preventDefault();
  const username = loginUsername.value.trim();
  const password = loginPassword.value;

  if (!username || !password) {
    loginError.textContent = 'Please enter username and password.';
    loginError.classList.remove('hidden');
    return;
  }

  const users = getUsers();
  const user = users[username];
  if (!user) {
    loginError.textContent = 'Username not found.';
    loginError.classList.remove('hidden');
    return;
  }

  const passwordHash = await hashPassword(password);
  if (passwordHash !== user.passwordHash) {
    loginError.textContent = 'Incorrect password.';
    loginError.classList.remove('hidden');
    return;
  }

  loginUser(username);
  showScreen('loading');
  loadQuestions();
  loadingScreen.classList.add('hidden');
  homeScreen.classList.remove('hidden');
  usernameDisplay.textContent = username;
}

function handleLogout() {
  logoutUser();
  showScreen('login');
  // Clear forms
  loginForm.reset();
  signupForm.reset();
  loginError.classList.add('hidden');
  signupError.classList.add('hidden');
}

// Toggle password visibility
function togglePassword(input, button) {
  const currentType = input.getAttribute('type');
  const newType = currentType === 'password' ? 'text' : 'password';
  input.setAttribute('type', newType);
  button.textContent = newType === 'password' ? 'Show' : 'Hide';
}

// Auth event listeners
loginForm.addEventListener('submit', handleLogin);
signupForm.addEventListener('submit', handleSignup);
showSignupLink.addEventListener('click', (e) => {
  e.preventDefault();
  showScreen('signup');
});
showLoginLink.addEventListener('click', (e) => {
  e.preventDefault();
  showScreen('login');
});
toggleLoginPassword.addEventListener('click', () => togglePassword(loginPassword, toggleLoginPassword));
toggleSignupPassword.addEventListener('click', () => togglePassword(signupPassword, toggleSignupPassword));
signupPassword.addEventListener('input', updatePasswordValidation);
signupConfirm.addEventListener('input', updatePasswordValidation);
logoutBtn.addEventListener('click', handleLogout);

// Existing event listeners
standardModeBtn.addEventListener('click', () => {
  currentMode = 'standard';
  standardModeBtn.classList.add('selected');
  quickModeBtn.classList.remove('selected');
  standardOptions.classList.remove('hidden');
});

quickModeBtn.addEventListener('click', () => {
  currentMode = 'quick';
  quickModeBtn.classList.add('selected');
  standardModeBtn.classList.remove('selected');
  standardOptions.classList.add('hidden');
});

startPracticeBtn.addEventListener('click', startPractice);

choices.forEach(choice => {
  choice.addEventListener('click', selectChoice);
});

submitBtn.addEventListener('click', submitAnswer);
skipBtn.addEventListener('click', skipQuestion);
viewQuickBtn.addEventListener('click', () => showExplanation('quick'));
viewDetailedBtn.addEventListener('click', () => showExplanation('detailed'));
nextBtn.addEventListener('click', nextQuestion);
restartBtn.addEventListener('click', restart);
backHomeBtn.addEventListener('click', backToHome);
prevBtn.addEventListener('click', previousQuestion);

// Initialize app
if (isLoggedIn()) {
  const username = getCurrentUser();
  usernameDisplay.textContent = username;
  loadQuestions();
  loadingScreen.classList.add('hidden');
  homeScreen.classList.remove('hidden');
} else {
  showScreen('login');
}
const loginScreen = document.getElementById('login');
const signupScreen = document.getElementById('signup');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const loginUsername = document.getElementById('login-username');
const loginPassword = document.getElementById('login-password');
const signupUsername = document.getElementById('signup-username');
const signupPassword = document.getElementById('signup-password');
const signupConfirm = document.getElementById('signup-confirm');
const toggleLoginPassword = document.getElementById('toggle-login-password');
const toggleSignupPassword = document.getElementById('toggle-signup-password');
const showSignupLink = document.getElementById('show-signup');
const showLoginLink = document.getElementById('show-login');
const loginError = document.getElementById('login-error');
const signupError = document.getElementById('signup-error');
const passwordValidation = document.getElementById('password-validation');
const signupBtn = document.getElementById('signup-submit-btn');
const usernameDisplay = document.getElementById('username-display');
const logoutBtn = document.getElementById('logout-btn');

const loadingScreen = document.getElementById('loading');
const homeScreen = document.getElementById('home');
const practiceScreen = document.getElementById('practice');
const resultsScreen = document.getElementById('results');
const standardModeBtn = document.getElementById('standard-mode');
const quickModeBtn = document.getElementById('quick-mode');
const standardOptions = document.getElementById('standard-options');
const sectionSelect = document.getElementById('section');
const timedCheckbox = document.getElementById('timed');
const startPracticeBtn = document.getElementById('start-practice');
const timerDisplay = document.getElementById('timer');
const timeLeftSpan = document.getElementById('time-left');
const questionText = document.getElementById('question-text');
const choices = document.querySelectorAll('.choice');
const submitBtn = document.getElementById('submit-answer');
const skipBtn = document.getElementById('skip-question');
const feedbackDiv = document.getElementById('feedback');
const resultText = document.getElementById('result-text');
const viewQuickBtn = document.getElementById('view-quick');
const viewDetailedBtn = document.getElementById('view-detailed');
const explanationDiv = document.getElementById('explanation');
const explanationText = document.getElementById('explanation-text');
const nextBtn = document.getElementById('next-question');
const totalScoreSpan = document.getElementById('total-score');
const mathScoreSpan = document.getElementById('math-score');
const elaScoreSpan = document.getElementById('ela-score');
const accuracySpan = document.getElementById('accuracy');
const timeTakenSpan = document.getElementById('time-taken');
const restartBtn = document.getElementById('restart');
const backHomeBtn = document.getElementById('back-home');
const prevBtn = document.getElementById('prev-question');
const progressFill = document.getElementById('progress-fill');

// Functions
function selectChoice(e) {
  choices.forEach(c => c.classList.remove('selected'));
  e.target.classList.add('selected');
  selectedAnswer = parseInt(e.target.dataset.index);
}

function startPractice() {
  if (!questionsLoaded) {
    alert('Questions are still loading. Please wait.');
    return;
  }
  // ... rest
  if (currentMode === 'standard') {
    const section = sectionSelect.value;
    isTimed = timedCheckbox.checked;
    practiceQuestions = questions.filter(q => q.section === section);
  } else if (currentMode === 'quick') {
    practiceQuestions = getQuickPracticeQuestions();
    isTimed = true;
  }
  // Shuffle questions
  practiceQuestions = shuffleArray(practiceQuestions);
  currentQuestionIndex = 0;
  scores = { total: 0, math: 0, ela: 0, totalQuestions: 0, mathQuestions: 0, elaQuestions: 0 };
  selectedAnswers = new Array(practiceQuestions.length).fill(null);
  startTime = Date.now();
  showScreen('practice');
  loadQuestion();
}

function getQuickPracticeQuestions() {
  const mathQuestions = questions.filter(q => q.section === 'Math');
  const elaQuestions = questions.filter(q => q.section === 'ELA');
  const selected = [];
  // Pick 5 random Math
  const shuffledMath = shuffleArray(mathQuestions);
  selected.push(...shuffledMath.slice(0, 5));
  // Pick 5 random ELA
  const shuffledEla = shuffleArray(elaQuestions);
  selected.push(...shuffledEla.slice(0, 5));
  return selected;
}

function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function showScreen(screen) {
  [homeScreen, practiceScreen, resultsScreen].forEach(s => s.classList.add('hidden'));
  document.getElementById(screen).classList.remove('hidden');
}

function loadQuestion() {
  if (currentQuestionIndex >= practiceQuestions.length) {
    showResults();
    return;
  }
  const q = practiceQuestions[currentQuestionIndex];
  document.getElementById('question-number').textContent = `Question ${currentQuestionIndex + 1} of ${practiceQuestions.length}`;
  const progress = ((currentQuestionIndex + 1) / practiceQuestions.length) * 100;
  progressFill.style.width = `${progress}%`;
  questionText.textContent = q.question;
  choices.forEach((choice, index) => {
    choice.textContent = `${String.fromCharCode(65 + index)}) ${q.choices[index]}`;
    choice.classList.remove('selected');
  });
  selectedAnswer = selectedAnswers[currentQuestionIndex];
  if (selectedAnswer !== null) {
    choices[selectedAnswer].classList.add('selected');
  }
  feedbackDiv.classList.add('hidden');
  explanationDiv.classList.add('hidden');
  submitBtn.disabled = false;
  skipBtn.disabled = false;
  prevBtn.disabled = currentQuestionIndex === 0;
  nextBtn.textContent = currentQuestionIndex === practiceQuestions.length - 1 ? 'Finish' : 'Next Question';
  if (isTimed) {
    timeLeft = TIME_PER_QUESTION;
    timeLeftSpan.textContent = timeLeft;
    timerDisplay.classList.remove('hidden');
    startTimer();
  } else {
    timerDisplay.classList.add('hidden');
  }
}

function startTimer() {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    timeLeftSpan.textContent = timeLeft;
    if (timeLeft <= TIME_PER_QUESTION * 0.2) {
      timerDisplay.classList.add('urgent');
    } else {
      timerDisplay.classList.remove('urgent');
    }
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      autoSubmit();
    }
  }, 1000);
}

function autoSubmit() {
  isAutoSubmit = true;
  selectedAnswer = null; // No answer
  submitAnswer();
  isAutoSubmit = false;
}

function submitAnswer() {
  if (selectedAnswer === null && !isAutoSubmit) {
    alert('Please select an answer before submitting.');
    return;
  }
  clearInterval(timerInterval);
  selectedAnswers[currentQuestionIndex] = selectedAnswer; // Store answer
  const q = practiceQuestions[currentQuestionIndex];
  scores.totalQuestions++;
  if (q.section === 'Math') scores.mathQuestions++;
  else scores.elaQuestions++;
  let isCorrect = false;
  if (selectedAnswer === q.correctAnswer) {
    scores.total++;
    if (q.section === 'Math') scores.math++;
    else scores.ela++;
    isCorrect = true;
  }
  resultText.textContent = isCorrect ? 'Correct!' : `Incorrect. The correct answer is ${String.fromCharCode(65 + q.correctAnswer)}) ${q.choices[q.correctAnswer]}`;
  resultText.className = isCorrect ? 'correct' : 'incorrect';
  feedbackDiv.classList.remove('hidden');
  submitBtn.disabled = true;
  skipBtn.disabled = true;
}

function skipQuestion() {
  selectedAnswer = null;
  selectedAnswers[currentQuestionIndex] = selectedAnswer; // Store null
  const q = practiceQuestions[currentQuestionIndex];
  scores.totalQuestions++;
  if (q.section === 'Math') scores.mathQuestions++;
  else scores.elaQuestions++;
  // Go to next question without showing feedback
  if (currentQuestionIndex === practiceQuestions.length - 1) {
    // Finish
    clearInterval(timerInterval);
    showResults();
  } else {
    currentQuestionIndex++;
    loadQuestion();
  }
}

function showExplanation(type) {
  const q = practiceQuestions[currentQuestionIndex];
  explanationText.textContent = type === 'quick' ? q.quickExplanation : q.detailedExplanation;
  explanationDiv.classList.remove('hidden');
}

function nextQuestion() {
  if (currentQuestionIndex === practiceQuestions.length - 1) {
    // Finish
    clearInterval(timerInterval);
    showResults();
  } else {
    currentQuestionIndex++;
    loadQuestion();
  }
}

function previousQuestion() {
  if (currentQuestionIndex > 0) {
    currentQuestionIndex--;
    loadQuestion();
  }
}

function backToHome() {
  if (confirm('Are you sure you want to go back to home? Your progress will be lost.')) {
    clearInterval(timerInterval);
    restart();
  }
}

function showResults() {
  clearInterval(timerInterval);
  const endTime = Date.now();
  const timeTaken = Math.round((endTime - startTime) / 1000);
  totalScoreSpan.textContent = `${scores.total}/${scores.totalQuestions}`;
  mathScoreSpan.textContent = `${scores.math}/${scores.mathQuestions}`;
  elaScoreSpan.textContent = `${scores.ela}/${scores.elaQuestions}`;
  accuracySpan.textContent = scores.totalQuestions > 0 ? Math.round((scores.total / scores.totalQuestions) * 100) : 0;
  timeTakenSpan.textContent = `${timeTaken}s`;
  showScreen('results');
}

function restart() {
  showScreen('home');
  currentMode = null;
  standardOptions.classList.add('hidden');
  standardModeBtn.classList.remove('selected');
  quickModeBtn.classList.remove('selected');
}

})();