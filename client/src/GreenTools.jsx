import { useRef, useState } from 'react';
import { Bot, Leaf, Send, Sparkles } from 'lucide-react';
import { api } from './api';
import { ErrorMessage, Footer, Navbar } from './components';
import { useLanguage } from './language';

export function GreenAssistant() {
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState([
    { role: 'assistant', content: t('assistant.greeting') },
  ]);
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  async function sendQuestion(event) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || busy) return;
    setQuestion('');
    setError('');
    setMessages((current) => [...current, { role: 'user', content: prompt }]);
    setBusy(true);
    try {
      const data = await api('/ai/assistant', { method: 'POST', body: JSON.stringify({ question: prompt, language }) });
      setMessages((current) => [...current, { role: 'assistant', content: data.answer }]);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const suggestions = t('assistant.suggestions').split('|');
  return <><Navbar /><main className="tool-page page-shell"><div className="tool-intro"><span className="eyebrow"><Sparkles size={14} /> {t('assistant.eyebrow')}</span><h1>{t('assistant.title')}</h1><p>{t('assistant.intro')}</p></div><section className="assistant-card"><header className="assistant-header"><div className="assistant-avatar"><Bot size={25} /></div><div><h2>{t('assistant.name')}</h2><span><i /> {t('assistant.label')}</span></div><span className="assistant-sparkle"><Sparkles size={20} /></span></header><div className="chat-messages" aria-live="polite">{messages.map((message, index) => <div key={`${message.role}-${index}`} className={`chat-message ${message.role}`}><span className="message-avatar">{message.role === 'assistant' ? <Leaf size={15} /> : t('assistant.you')}</span><p>{message.content}</p></div>)}{busy && <div className="chat-message assistant"><span className="message-avatar"><Leaf size={15} /></span><p className="typing"><i /><i /><i /></p></div>}<div ref={endRef} /></div><div className="chat-suggestions">{suggestions.map((text) => <button key={text} onClick={() => setQuestion(text)}>{text}</button>)}</div><ErrorMessage message={error} /><form className="chat-form" onSubmit={sendQuestion}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={t('assistant.placeholder')} maxLength={1000} /><button aria-label={t('assistant.send')} className="btn primary" disabled={busy || !question.trim()}><Send size={17} /></button></form><small className="assistant-footnote">{t('assistant.footnote')}</small></section></main><Footer /></>;
}
