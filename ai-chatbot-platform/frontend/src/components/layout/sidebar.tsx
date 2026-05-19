'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/store/auth-store';

interface Conversation {
  id: string;
  title: string;
  createdAt: string;
}

export default function Sidebar({ onClose }: { onClose: () => void }) {
  const { token } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConversations();
  }, []);

  async function fetchConversations() {
    try {
      const res = await fetch('http://localhost:5000/api/chat', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="h-full glass border-r border-white/10 flex flex-col">
      {/* New Chat Button */}
      <div className="p-4">
        <button className="w-full py-3 px-4 bg-gradient-to-r from-teal-500 to-purple-600 hover:from-teal-600 hover:to-purple-700 rounded-lg font-medium transition-all shadow-lg shadow-purple-500/20">
          + New Chat
        </button>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto px-2">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">
          Recent Chats
        </h3>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : conversations.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-4">No conversations yet</p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((conv) => (
              <li key={conv.id}>
                <a
                  href={`/chat/${conv.id}`}
                  className="block px-3 py-2 text-sm text-gray-300 hover:bg-white/10 rounded-lg transition-colors truncate"
                >
                  {conv.title}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* User Section */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-purple-500 flex items-center justify-center text-sm font-bold">
            U
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">User</p>
            <p className="text-xs text-gray-500 truncate">Free Plan</p>
          </div>
        </div>
      </div>
    </div>
  );
}
