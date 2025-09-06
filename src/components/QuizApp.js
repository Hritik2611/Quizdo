import React, { useState, useEffect, useCallback } from 'react';
import { Clock, RotateCcw, CheckCircle, XCircle, Award, Brain } from 'lucide-react';

// Sample questions as fallback if API fails
const SAMPLE_QUESTIONS = [
  {
    question: "What is the capital of France?",
    correct_answer: "Paris",
    incorrect_answers: ["London", "Berlin", "Madrid"],
    difficulty: "easy"
  },
  {
    question: "Which planet is known as the Red Planet?",
    correct_answer: "Mars",
    incorrect_answers: ["Venus", "Jupiter", "Saturn"],
    difficulty: "easy"
  },
  {
    question: "Who painted the Mona Lisa?",
    correct_answer: "Leonardo da Vinci",
    incorrect_answers: ["Pablo Picasso", "Vincent van Gogh", "Michelangelo"],
    difficulty: "medium"
  },
  {
    question: "What is the largest mammal in the world?",
    correct_answer: "Blue Whale",
    incorrect_answers: ["African Elephant", "Giraffe", "Hippopotamus"],
    difficulty: "easy"
  },
  {
    question: "In which year did World War II end?",
    correct_answer: "1945",
    incorrect_answers: ["1944", "1946", "1943"],
    difficulty: "medium"
  },
  {
    question: "What is the chemical symbol for gold?",
    correct_answer: "Au",
    incorrect_answers: ["Ag", "Fe", "Cu"],
    difficulty: "hard"
  },
  {
    question: "Which is the smallest country in the world?",
    correct_answer: "Vatican City",
    incorrect_answers: ["Monaco", "Liechtenstein", "San Marino"],
    difficulty: "medium"
  }
];

const QuizApp = () => {
  const [gameState, setGameState] = useState('start');
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [userAnswers, setUserAnswers] = useState([]);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(30);
  const [timerActive, setTimerActive] = useState(false);
  const [difficulty, setDifficulty] = useState('mixed');
  const [highScores, setHighScores] = useState([]);
  const [shuffledOptions, setShuffledOptions] = useState([]);

  // Load high scores from local storage on component mount
  useEffect(() => {
    try {
      const savedScores = JSON.parse(localStorage.getItem('quiz-high-scores') || '[]');
      setHighScores(savedScores);
    } catch (error) {
      console.log('No saved scores found');
      setHighScores([]);
    }
  }, []);

  // Shuffle options when question changes
  useEffect(() => {
    if (questions.length > 0 && currentQuestionIndex < questions.length) {
      const currentQ = questions[currentQuestionIndex];
      const options = [...currentQ.incorrect_answers, currentQ.correct_answer];
      const shuffled = options.sort(() => Math.random() - 0.5);
      setShuffledOptions(shuffled);
    }
  }, [currentQuestionIndex, questions]);

  // Timer effect
  useEffect(() => {
    let interval;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleTimeUp();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const handleTimeUp = () => {
    setTimerActive(false);
    if (!selectedAnswer) {
      handleAnswerSelect(''); // Submit empty answer
    }
  };

  const fetchQuestions = async () => {
    setLoading(true);
    setError('');
    
    try {
      const difficultyParam = difficulty !== 'mixed' ? `&difficulty=${difficulty}` : '';
      const response = await fetch(`https://opentdb.com/api.php?amount=7&type=multiple${difficultyParam}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch questions');
      }
      
      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        const formattedQuestions = data.results.map(q => ({
          ...q,
          question: decodeHTMLEntities(q.question),
          correct_answer: decodeHTMLEntities(q.correct_answer),
          incorrect_answers: q.incorrect_answers.map(ans => decodeHTMLEntities(ans))
        }));
        setQuestions(formattedQuestions);
      } else {
        throw new Error('No questions received');
      }
    } catch (err) {
      console.error('API Error:', err);
      setError('Failed to load questions from API. Using sample questions instead.');
      setQuestions(SAMPLE_QUESTIONS);
    } finally {
      setLoading(false);
    }
  };

  const decodeHTMLEntities = (text) => {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
  };

  const startQuiz = async () => {
    await fetchQuestions();
    setGameState('quiz');
    setCurrentQuestionIndex(0);
    setSelectedAnswer('');
    setUserAnswers([]);
    setScore(0);
    setTimeLeft(30);
    setTimerActive(true);
  };

  const getCurrentQuestion = () => {
    return questions[currentQuestionIndex];
  };

  const handleAnswerSelect = (answer) => {
    if (selectedAnswer !== '' && answer !== '') return; // Prevent changing answer
    
    setSelectedAnswer(answer);
    setTimerActive(false);
    
    const currentQ = getCurrentQuestion();
    const isCorrect = answer === currentQ.correct_answer;
    
    const newAnswer = {
      question: currentQ.question,
      selectedAnswer: answer,
      correctAnswer: currentQ.correct_answer,
      isCorrect: isCorrect,
      options: shuffledOptions
    };
    
    setUserAnswers(prev => [...prev, newAnswer]);
    
    if (isCorrect) {
      setScore(prev => prev + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer('');
      setTimeLeft(30);
      setTimerActive(true);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = () => {
    setGameState('results');
    setTimerActive(false);
    
    // Save high score
    const newScore = {
      score: score,
      total: questions.length,
      date: new Date().toLocaleDateString(),
      difficulty: difficulty
    };
    
    const updatedScores = [...highScores, newScore]
      .sort((a, b) => (b.score / b.total) - (a.score / a.total))
      .slice(0, 5);
    
    setHighScores(updatedScores);
    
    try {
      localStorage.setItem('quiz-high-scores', JSON.stringify(updatedScores));
    } catch (error) {
      console.log('Could not save high scores');
    }
  };

  const restartQuiz = () => {
    setGameState('start');
    setCurrentQuestionIndex(0);
    setSelectedAnswer('');
    setUserAnswers([]);
    setScore(0);
    setTimeLeft(30);
    setTimerActive(false);
    setError('');
  };

  const getDifficultyColor = (diff) => {
    switch (diff) {
      case 'easy': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'hard': return 'text-red-600';
      default: return 'text-blue-600';
    }
  };

  const getDifficultyIcon = (diff) => {
    switch (diff) {
      case 'easy': return '🟢';
      case 'medium': return '🟡';
      case 'hard': return '🔴';
      default: return '🔵';
    }
  };

  if (gameState === 'start') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="mb-6">
            <Brain className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Quiz Challenge</h1>
            <p className="text-gray-600">Test your knowledge with our interactive quiz!</p>
          </div>
          
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Choose Difficulty:
            </label>
            <select 
              value={difficulty} 
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="mixed">Mixed Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          {highScores.length > 0 && (
            <div className="mb-6 text-left">
              <h3 className="font-semibold text-gray-800 mb-2 text-center">🏆 High Scores</h3>
              <div className="bg-gray-50 rounded-lg p-3">
                {highScores.slice(0, 3).map((score, index) => (
                  <div key={index} className="flex justify-between items-center py-1">
                    <span className="text-sm text-gray-600">
                      #{index + 1}
                    </span>
                    <span className="text-sm font-medium">
                      {score.score}/{score.total} ({score.difficulty})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <button 
            onClick={startQuiz}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              'Start Quiz'
            )}
          </button>
          
          {error && (
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">{error}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (gameState === 'quiz' && questions.length > 0) {
    const currentQuestion = getCurrentQuestion();
    const options = shuffledOptions;
    const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center">
                <Brain className="w-6 h-6 text-indigo-600 mr-2" />
                <span className="font-semibold text-gray-800">
                  Question {currentQuestionIndex + 1} of {questions.length}
                </span>
              </div>
              <div className="flex items-center space-x-4">
                <div className={`flex items-center ${getDifficultyColor(currentQuestion.difficulty)}`}>
                  <span className="mr-1">{getDifficultyIcon(currentQuestion.difficulty)}</span>
                  <span className="text-sm font-medium capitalize">{currentQuestion.difficulty}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Award className="w-4 h-4 mr-1" />
                  <span className="font-medium">{score}/{questions.length}</span>
                </div>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
              <div 
                className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            
            {/* Timer */}
            <div className="flex items-center justify-center">
              <Clock className={`w-5 h-5 mr-2 ${timeLeft <= 10 ? 'text-red-500' : 'text-gray-600'}`} />
              <span className={`font-bold ${timeLeft <= 10 ? 'text-red-500' : 'text-gray-800'}`}>
                {timeLeft}s
              </span>
            </div>
          </div>

          {/* Question */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-xl font-semibold text-gray-800 mb-6 leading-relaxed">
              {currentQuestion.question}
            </h2>
            
            <div className="space-y-3">
              {options.map((option, index) => {
                const isSelected = selectedAnswer === option;
                const isCorrect = option === currentQuestion.correct_answer;
                const showResult = selectedAnswer !== '';
                
                let buttonClass = "w-full p-4 text-left border-2 rounded-xl transition-all duration-200 ";
                
                if (showResult) {
                  if (isSelected && isCorrect) {
                    buttonClass += "border-green-500 bg-green-50 text-green-800";
                  } else if (isSelected && !isCorrect) {
                    buttonClass += "border-red-500 bg-red-50 text-red-800";
                  } else if (isCorrect) {
                    buttonClass += "border-green-500 bg-green-50 text-green-800";
                  } else {
                    buttonClass += "border-gray-200 bg-gray-50 text-gray-500";
                  }
                } else {
                  buttonClass += "border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 cursor-pointer";
                }
                
                return (
                  <button
                    key={index}
                    onClick={() => handleAnswerSelect(option)}
                    disabled={selectedAnswer !== ''}
                    className={buttonClass}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{option}</span>
                      {showResult && (
                        <span className="ml-2">
                          {isSelected && isCorrect && <CheckCircle className="w-5 h-5 text-green-600" />}
                          {isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-600" />}
                          {!isSelected && isCorrect && <CheckCircle className="w-5 h-5 text-green-600" />}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            
            {selectedAnswer !== '' && (
              <div className="mt-6 text-center">
                <button
                  onClick={nextQuestion}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors duration-200"
                >
                  {currentQuestionIndex === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'results') {
    const percentage = Math.round((score / questions.length) * 100);
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-4xl mx-auto">
          {/* Results Header */}
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-6 text-center">
            <Award className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Quiz Complete!</h1>
            <div className="text-6xl font-bold text-indigo-600 mb-2">{score}/{questions.length}</div>
            <div className="text-xl text-gray-600 mb-4">{percentage}% Correct</div>
            
            <div className="flex justify-center space-x-4">
              <button
                onClick={restartQuiz}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Try Again
              </button>
            </div>
          </div>

          {/* Detailed Results */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Review Your Answers</h2>
            
            <div className="space-y-6">
              {userAnswers.map((answer, index) => (
                <div key={index} className="border-b border-gray-200 pb-6 last:border-b-0">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-lg font-medium text-gray-800 flex-1">
                      {index + 1}. {answer.question}
                    </h3>
                    <span className="ml-4">
                      {answer.isCorrect ? (
                        <CheckCircle className="w-6 h-6 text-green-500" />
                      ) : (
                        <XCircle className="w-6 h-6 text-red-500" />
                      )}
                    </span>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <span className="text-sm font-medium text-gray-600">Your Answer:</span>
                      <div className={`mt-1 p-3 rounded-lg ${
                        answer.isCorrect ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                      }`}>
                        {answer.selectedAnswer || 'No answer selected'}
                      </div>
                    </div>
                    
                    {!answer.isCorrect && (
                      <div>
                        <span className="text-sm font-medium text-gray-600">Correct Answer:</span>
                        <div className="mt-1 p-3 rounded-lg bg-green-50 text-green-800">
                          {answer.correctAnswer}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default QuizApp;