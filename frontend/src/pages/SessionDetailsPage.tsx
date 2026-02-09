import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  FolderOpen,
  Send,
  Square,
  Terminal,
  User,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { sessionsApi } from '../api/client';
import { SessionStatusBadge } from '../components/SessionStatusBadge';
import type { SessionMessageDto } from '../types';

export function SessionDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<SessionMessageDto[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const sessionStatusRef = useRef<string | undefined>(undefined);

  const { data: session, isLoading } = useQuery({
    queryKey: ['sessions', id],
    queryFn: () => {
      if (!id) throw new Error('Session ID is required');
      return sessionsApi.getById(id);
    },
    enabled: !!id,
    refetchInterval: 5000,
  });

  // Load stored message history - always fetch on page load
  const { data: storedHistory } = useQuery({
    queryKey: ['sessions', id, 'history'],
    queryFn: () => {
      if (!id) throw new Error('Session ID is required');
      return sessionsApi.getHistory(id);
    },
    enabled: !!id && !!session,
  });

  const stopMutation = useMutation({
    mutationFn: () => {
      if (!id) throw new Error('Session ID is required');
      return sessionsApi.stop(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['sessions', id] });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: (message: string) => {
      if (!id) throw new Error('Session ID is required');
      return sessionsApi.sendMessage(id, message);
    },
    onSuccess: () => {
      setInputMessage('');
    },
  });

  // Set up SSE connection for message streaming
  const connectToStream = useCallback(() => {
    if (!id || eventSourceRef.current) return;

    const url = sessionsApi.getMessagesStreamUrl(id);
    const eventSource = new EventSource(url);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setIsConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const message: SessionMessageDto = JSON.parse(event.data);
        setMessages((prev) => {
          // Avoid duplicates by checking uuid
          if (prev.some((m) => m.uuid === message.uuid)) {
            return prev;
          }
          return [...prev, message];
        });
      } catch {
        console.error('Failed to parse message:', event.data);
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
      eventSource.close();
      eventSourceRef.current = null;
      // Try to reconnect after 3 seconds if session is still running
      // Use ref to avoid stale closure
      setTimeout(() => {
        if (sessionStatusRef.current === 'running') {
          connectToStream();
        }
      }, 3005);
    };
  }, [id]);

  // Keep session status ref in sync for reconnection logic
  useEffect(() => {
    sessionStatusRef.current = session?.status;
  }, [session?.status]);

  useEffect(() => {
    if (session?.status === 'running') {
      connectToStream();
    }

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [session?.status, connectToStream]);

  // Load stored history when available
  useEffect(() => {
    if (storedHistory && storedHistory.length > 0) {
      setMessages((prev) => {
        // Merge stored history with any new messages, avoiding duplicates
        const existingUuids = new Set(prev.map((m) => m.uuid));
        const newMessages = storedHistory.filter(
          (m) => !existingUuids.has(m.uuid),
        );
        if (newMessages.length === 0 && prev.length >= storedHistory.length) {
          return prev; // No new messages to add
        }
        // Combine and sort by uuid (or keep order from history)
        const combined = [...storedHistory];
        for (const msg of prev) {
          if (!storedHistory.some((h) => h.uuid === msg.uuid)) {
            combined.push(msg);
          }
        }
        return combined;
      });
    }
  }, [storedHistory]);

  // Auto-scroll to bottom when new messages arrive
  // biome-ignore lint/correctness/useExhaustiveDependencies: We only want to scroll when length changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !session?.isActive) return;
    sendMessageMutation.mutate(inputMessage.trim());
  };

  const getMessageIcon = (type: SessionMessageDto['type']) => {
    switch (type) {
      case 'assistant':
        return <Bot className="w-5 h-5 text-primary-500" />;
      case 'user':
        return <User className="w-5 h-5 text-surface-600" />;
      case 'system':
        return <Terminal className="w-5 h-5 text-amber-500" />;
      case 'tool_progress':
        return <Wrench className="w-5 h-5 text-blue-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Terminal className="w-5 h-5 text-surface-400" />;
    }
  };

  const getMessageStyle = (type: SessionMessageDto['type']) => {
    switch (type) {
      case 'assistant':
        return 'bg-primary-50 border-primary-100';
      case 'user':
        return 'bg-surface-50 border-surface-200';
      case 'system':
        return 'bg-amber-50 border-amber-100';
      case 'tool_progress':
        return 'bg-blue-50 border-blue-100';
      case 'error':
        return 'bg-red-50 border-red-100';
      case 'result':
        return 'bg-green-50 border-green-100';
      default:
        return 'bg-surface-50 border-surface-200';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 text-surface-300 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-surface-700 mb-2">
          Session not found
        </h3>
        <p className="text-surface-500 mb-6">
          The session you're looking for doesn't exist.
        </p>
        <button
          type="button"
          onClick={() => navigate('/sessions')}
          className="btn-primary inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sessions
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-surface-100 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-surface-600" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-surface-900 font-mono">
              {session.id.slice(0, 16)}...
            </h1>
            <SessionStatusBadge status={session.status} />
            {isConnected && (
              <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">
                Connected
              </span>
            )}
          </div>
          <p className="text-surface-500 mt-1">
            Model: <span className="font-medium">{session.model}</span>
          </p>
        </div>
        {session.status === 'running' && (
          <button
            type="button"
            onClick={() => stopMutation.mutate()}
            disabled={stopMutation.isPending}
            className="px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 flex items-center gap-2"
          >
            <Square className="w-4 h-4" />
            Stop Session
          </button>
        )}
      </div>

      {/* Session Info */}
      <div className="card p-4 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-surface-500">Status</span>
            <p className="font-medium text-surface-900 capitalize">
              {session.status}
            </p>
          </div>
          <div>
            <span className="text-surface-500">Created</span>
            <p className="font-medium text-surface-900">
              {new Date(session.createdAt).toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-surface-500">Updated</span>
            <p className="font-medium text-surface-900">
              {new Date(session.updatedAt).toLocaleString()}
            </p>
          </div>
          <div>
            <span className="text-surface-500">SDK Session</span>
            <p className="font-medium text-surface-900 font-mono text-xs">
              {session.sdkSessionId
                ? `${session.sdkSessionId.slice(0, 12)}...`
                : 'N/A'}
            </p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-surface-100">
          <div className="flex items-center gap-2 text-surface-600">
            <FolderOpen className="w-4 h-4" />
            <span className="font-mono text-sm">
              {session.workingDirectory}
            </span>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="card flex-1 flex flex-col min-h-0 mb-4">
        <div className="p-4 border-b border-surface-100">
          <h2 className="font-semibold text-surface-900">Messages</h2>
          <p className="text-sm text-surface-500">
            {messages.length} message{messages.length !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="text-center py-8 text-surface-500">
              <Terminal className="w-12 h-12 mx-auto mb-3 text-surface-300" />
              <p>No messages yet</p>
              {session.status === 'running' && (
                <p className="text-sm mt-1">Waiting for session activity...</p>
              )}
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.uuid}
                className={`rounded-lg border p-3 ${getMessageStyle(message.type)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {getMessageIcon(message.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium uppercase text-surface-500">
                        {message.type.replace('_', ' ')}
                      </span>
                    </div>
                    <pre className="text-sm text-surface-700 whitespace-pre-wrap font-mono break-words">
                      {message.content}
                    </pre>
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        {session.isActive && (
          <form
            onSubmit={handleSendMessage}
            className="p-4 border-t border-surface-100"
          >
            <div className="flex gap-3">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Send a message..."
                className="input flex-1"
                disabled={sendMessageMutation.isPending}
              />
              <button
                type="submit"
                disabled={sendMessageMutation.isPending || !inputMessage.trim()}
                className="btn-primary flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Error Display */}
      {session.errorMessage && (
        <div className="card p-4 bg-red-50 border-red-100">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
            <div>
              <h3 className="font-medium text-red-700">Error</h3>
              <p className="text-sm text-red-600 mt-1">
                {session.errorMessage}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
