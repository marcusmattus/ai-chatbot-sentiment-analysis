# 🤖 AI Chatbot with Sentiment Analysis

An intelligent conversational AI system with **real-time sentiment analysis** and **context-aware responses**. Features advanced NLP capabilities, conversation memory, and emotional intelligence for natural human-computer interaction.

## ✨ Features

- **Real-time Sentiment Analysis**: Advanced sentiment detection using Sentiment.js
- **Conversation Context**: Memory system tracking topics, mood, and history
- **Emotional Intelligence**: Responds appropriately to user emotions
- **Topic Extraction**: Identifies conversation topics (work, family, health, etc.)
- **Mood Tracking**: Monitors user sentiment trends over sessions
- **WebSocket Support**: Real-time bidirectional communication
- **Batch Analysis**: Process multiple messages for sentiment trends
- **Contextual Responses**: Generates appropriate replies based on context

## 🛠️ Technology Stack

- **NLP**: Sentiment.js for sentiment analysis
- **Backend**: Node.js + Express.js + Socket.io
- **Real-time**: WebSocket connections for live chat
- **Context Management**: In-memory conversation storage

## 📦 Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the server**
   ```bash
   npm start
   ```

3. **Access the application**
   Open http://localhost:3000

## 🚀 API Usage

### Chat Endpoint
```http
POST /api/chat
{
  "message": "I'm having a great day!",
  "userId": "user123"
}
```

### Batch Sentiment Analysis
```http
POST /api/analyze-sentiment
{
  "messages": ["I love this!", "It's okay", "Terrible"]
}
```

## 🧠 AI Features

### Advanced Sentiment Analysis
- **5-Level Classification**: Very positive, positive, neutral, negative, very negative
- **Confidence Scoring**: Reliability measure for predictions
- **Word-level Analysis**: Identifies specific positive/negative words

### Conversation Intelligence
- **Context Memory**: Tracks conversation history and topics
- **Mood Detection**: Identifies emotional state changes
- **Topic Recognition**: Work, family, health, technology, food, entertainment
- **Response Adaptation**: Tailored replies based on sentiment

## 🔌 WebSocket Features

- **Real-time Communication**: Instant message processing
- **Connection Management**: Multiple concurrent users
- **Welcome Messages**: Contextual system introduction
- **Error Handling**: Graceful error recovery

## 🎯 Use Cases

- **Customer Support**: Emotion-aware customer service
- **Mental Health**: Mood tracking and support
- **Education**: Sentiment-aware tutoring
- **Market Research**: Customer sentiment analysis
- **Social Media**: Content moderation and engagement

## 📝 Example Interactions

**Positive:**
```
User: "I just got promoted!"
Bot: "That's wonderful! Your positivity is contagious! 😄"
```

**Negative Support:**
```
User: "I'm feeling down..."
Bot: "I'm sorry you're feeling this way. Tough times don't last, but resilient people do."
```

## 🔒 Features

- **Data Protection**: No persistent conversation storage
- **Session Management**: Automatic cleanup
- **Input Validation**: Sanitized message processing
- **Performance**: < 100ms sentiment analysis

Built with ❤️ using **Advanced NLP** and **Sentiment Analysis**
