import { useState, useEffect } from 'react';
import axios from 'axios';
import AdminLayout from '../../components/AdminLayout';

const AdminMessages = () => {
  const [messages, setMessages] = useState([]);
  const [responses, setResponses] = useState({});

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    try {
      const response = await axios.get('/api/admin/messages');
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleResponseChange = (messageId, response) => {
    setResponses({ ...responses, [messageId]: response });
  };

  const sendResponse = async (messageId) => {
    try {
      await axios.put(`/api/admin/messages/${messageId}/respond`, {
        response: responses[messageId]
      });
      fetchMessages();
      setResponses({ ...responses, [messageId]: '' });
    } catch (error) {
      console.error('Error sending response:', error);
    }
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Messages</h2>
      </div>
      <div className="space-y-6">
        {messages.map((message) => (
          <div key={message.id} className="bg-white p-6 rounded-lg shadow">
            <div className="mb-4">
              <h3 className="text-lg font-medium text-gray-900">From: {message.customer_name}</h3>
              <p className="text-sm text-gray-500">{new Date(message.created_at).toLocaleString()}</p>
            </div>
            <div className="mb-4">
              <p className="text-gray-700">{message.content}</p>
            </div>
            {message.response && (
              <div className="mb-4 p-4 bg-gray-100 rounded">
                <p className="text-sm font-medium text-gray-900">Response:</p>
                <p className="text-gray-700">{message.response}</p>
              </div>
            )}
            {!message.response && (
              <div className="flex space-x-2">
                <textarea
                  value={responses[message.id] || ''}
                  onChange={(e) => handleResponseChange(message.id, e.target.value)}
                  placeholder="Type your response..."
                  className="flex-1 border border-gray-300 rounded px-3 py-2"
                  rows="3"
                />
                <button
                  onClick={() => sendResponse(message.id)}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  Send
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </AdminLayout>
  );
};

export default AdminMessages;