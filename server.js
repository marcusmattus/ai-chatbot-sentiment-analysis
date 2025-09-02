require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Sentiment = require('sentiment');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('frontend'));

// Initialize sentiment analyzer
const sentiment = new Sentiment();

// Enhanced conversation context storage
const conversationContexts = new Map();

// Conversation context structure
class ConversationContext {
  constructor(userId) {
    this.userId = userId;
    this.messages = [];
    this.sentimentHistory = [];
    this.topics = new Set();
    this.mood = 'neutral';
    this.lastActivity = new Date();
  }
  
  addMessage(message, sentimentResult) {
    this.messages.push({
      text: message,
      timestamp: new Date(),
      sentiment: sentimentResult
    });
    
    this.sentimentHistory.push(sentimentResult);
    this.updateMood();
    this.extractTopics(message);
    this.lastActivity = new Date();
    
    // Keep only last 20 messages for memory efficiency
    if (this.messages.length > 20) {
      this.messages = this.messages.slice(-20);
      this.sentimentHistory = this.sentimentHistory.slice(-20);
    }
  }
  
  updateMood() {
    if (this.sentimentHistory.length === 0) return;
    
    const recentSentiments = this.sentimentHistory.slice(-5); // Last 5 messages
    const avgScore = recentSentiments.reduce((sum, s) => sum + s.score, 0) / recentSentiments.length;
    
    if (avgScore > 2) {
      this.mood = 'very positive';
    } else if (avgScore > 0.5) {
      this.mood = 'positive';
    } else if (avgScore < -2) {
      this.mood = 'very negative';
    } else if (avgScore < -0.5) {
      this.mood = 'negative';
    } else {
      this.mood = 'neutral';
    }
  }
  
  extractTopics(message) {
    const commonTopics = {
      'work': ['work', 'job', 'office', 'boss', 'career', 'meeting'],
      'family': ['family', 'mom', 'dad', 'parent', 'child', 'brother', 'sister'],
      'health': ['health', 'sick', 'doctor', 'hospital', 'medicine', 'pain'],
      'technology': ['computer', 'internet', 'phone', 'app', 'software', 'tech'],
      'food': ['food', 'eat', 'restaurant', 'cook', 'dinner', 'lunch'],
      'entertainment': ['movie', 'music', 'game', 'book', 'tv', 'show']
    };
    
    const lowerMessage = message.toLowerCase();
    Object.keys(commonTopics).forEach(topic => {
      if (commonTopics[topic].some(keyword => lowerMessage.includes(keyword))) {
        this.topics.add(topic);
      }
    });
  }
  
  getRecentTopics() {
    return Array.from(this.topics).slice(-3); // Last 3 unique topics
  }
}

// Advanced sentiment analysis
function analyzeSentiment(text) {
  const result = sentiment.analyze(text);
  
  // Enhanced sentiment categorization
  let category = 'neutral';
  let confidence = 0.5;
  
  if (result.score > 2) {
    category = 'very positive';
    confidence = 0.9;
  } else if (result.score > 0) {
    category = 'positive';
    confidence = 0.7;
  } else if (result.score < -2) {
    category = 'very negative';
    confidence = 0.9;
  } else if (result.score < 0) {
    category = 'negative';
    confidence = 0.7;
  }
  
  return {
    score: result.score,
    comparative: result.comparative,
    category,
    confidence,
    positive: result.positive,
    negative: result.negative,
    wordCount: result.words.length
  };
}

// Intelligent response generation
function generateResponse(message, context, sentimentResult) {
  const responses = {
    'very positive': [
      "That's wonderful to hear! Your positivity is contagious! 😄",
      "I can sense your excitement! That sounds amazing!",
      "Your enthusiasm is fantastic! Tell me more about what's making you so happy!"
    ],
    'positive': [
      "That's great! I'm happy things are going well for you.",
      "Sounds like you're having a good time! That's nice to hear.",
      "I can tell you're feeling good about this! 😊"
    ],
    'neutral': [
      "I understand. How do you feel about that?",
      "That's interesting. Can you tell me more?",
      "I see. What are your thoughts on this?"
    ],
    'negative': [
      "I can sense you might be going through a tough time. Want to talk about it?",
      "That sounds challenging. I'm here to listen if you need to share more.",
      "I understand this might be difficult. How can I help?"
    ],
    'very negative': [
      "I'm really sorry you're feeling this way. Remember, tough times don't last, but resilient people do.",
      "This sounds really hard. Please know that it's okay to feel this way, and things can get better.",
      "I can tell you're struggling right now. Is there anything specific I can help you with?"
    ]
  };
  
  const categoryResponses = responses[sentimentResult.category] || responses['neutral'];
  let baseResponse = categoryResponses[Math.floor(Math.random() * categoryResponses.length)];
  
  // Add contextual awareness
  if (context && context.messages.length > 1) {
    const recentTopics = context.getRecentTopics();
    if (recentTopics.length > 0) {
      const topic = recentTopics[recentTopics.length - 1];
      baseResponse += ` I noticed we've been talking about ${topic} - how is that going for you?`;
    }
    
    // Acknowledge mood changes
    const previousMood = context.messages.length > 1 ? 
      context.messages[context.messages.length - 2].sentiment.category : 'neutral';
    
    if (previousMood !== sentimentResult.category) {
      if (sentimentResult.category === 'positive' && previousMood === 'negative') {
        baseResponse = "I'm glad to see your mood improving! " + baseResponse;
      } else if (sentimentResult.category === 'negative' && previousMood === 'positive') {
        baseResponse = "I notice your mood has shifted. " + baseResponse;
      }
    }
  }
  
  return baseResponse;
}

// Get or create conversation context
function getContext(userId) {
  if (!conversationContexts.has(userId)) {
    conversationContexts.set(userId, new ConversationContext(userId));
  }
  return conversationContexts.get(userId);
}

// Clean up old contexts (run periodically)
function cleanupContexts() {
  const now = new Date();
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  
  for (const [userId, context] of conversationContexts.entries()) {
    if (context.lastActivity < hourAgo) {
      conversationContexts.delete(userId);
    }
  }
}

// Run cleanup every 30 minutes
setInterval(cleanupContexts, 30 * 60 * 1000);

// Enhanced chat endpoint with real sentiment analysis
app.post('/api/chat', (req, res) => {
  try {
    const { message, userId = 'anonymous' } = req.body;
    
    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }
    
    const context = getContext(userId);
    const sentimentResult = analyzeSentiment(message);
    const reply = generateResponse(message, context, sentimentResult);
    
    // Update conversation context
    context.addMessage(message, sentimentResult);
    
    res.json({ 
      reply,
      sentiment: sentimentResult,
      conversationContext: {
        messageCount: context.messages.length,
        mood: context.mood,
        recentTopics: context.getRecentTopics(),
        sentimentTrend: context.sentimentHistory.slice(-5).map(s => s.score)
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Chat processing error:', error);
    res.status(500).json({ 
      error: 'Failed to process message',
      reply: "I'm sorry, I'm having trouble understanding right now. Could you try again?" 
    });
  }
});

// Enhanced WebSocket support with real-time sentiment analysis
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // Send welcome message with sentiment analysis capabilities
  socket.emit('bot reply', {
    reply: "Hello! I'm an AI chatbot with advanced sentiment analysis. I can understand your emotions and provide contextual responses. How are you feeling today?",
    sentiment: { category: 'positive', score: 1, confidence: 0.8 },
    isWelcome: true
  });
  
  socket.on('chat message', (data) => {
    try {
      const message = typeof data === 'string' ? data : data.message;
      const userId = data.userId || socket.id;
      
      const context = getContext(userId);
      const sentimentResult = analyzeSentiment(message);
      const reply = generateResponse(message, context, sentimentResult);
      
      context.addMessage(message, sentimentResult);
      
      socket.emit('bot reply', {
        reply,
        sentiment: sentimentResult,
        conversationContext: {
          messageCount: context.messages.length,
          mood: context.mood,
          recentTopics: context.getRecentTopics()
        },
        timestamp: new Date().toISOString()
      });
      
    } catch (error) {
      console.error('WebSocket message processing error:', error);
      socket.emit('bot reply', {
        reply: "I'm sorry, I encountered an error processing your message. Please try again.",
        sentiment: { category: 'neutral', score: 0, confidence: 0.5 },
        error: true
      });
    }
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Sentiment analysis endpoint for batch processing
app.post('/api/analyze-sentiment', (req, res) => {
  try {
    const { messages } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Please provide messages as an array' });
    }
    
    const results = messages.map((message, index) => ({
      id: index,
      message,
      sentiment: analyzeSentiment(message)
    }));
    
    // Calculate overall sentiment trends
    const overallScore = results.reduce((sum, r) => sum + r.sentiment.score, 0) / results.length;
    const sentimentDistribution = {
      'very positive': results.filter(r => r.sentiment.category === 'very positive').length,
      'positive': results.filter(r => r.sentiment.category === 'positive').length,
      'neutral': results.filter(r => r.sentiment.category === 'neutral').length,
      'negative': results.filter(r => r.sentiment.category === 'negative').length,
      'very negative': results.filter(r => r.sentiment.category === 'very negative').length
    };
    
    res.json({
      results,
      summary: {
        totalMessages: messages.length,
        overallScore,
        overallCategory: overallScore > 1 ? 'positive' : overallScore < -1 ? 'negative' : 'neutral',
        distribution: sentimentDistribution
      }
    });
    
  } catch (error) {
    console.error('Batch sentiment analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze sentiment' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    activeConnections: io.sockets.sockets.size,
    activeContexts: conversationContexts.size,
    features: {
      realTimeSentiment: true,
      conversationContext: true,
      batchAnalysis: true,
      websocketSupport: true
    },
    timestamp: new Date().toISOString()
  });
});

// Start server
http.listen(PORT, () => {
  console.log(`🤖 AI Chatbot with Sentiment Analysis running on port ${PORT}`);
  console.log(`💬 Real-time sentiment analysis and conversation context enabled`);
  console.log(`🔌 WebSocket support active for live conversations`);
});
