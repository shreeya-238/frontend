import React, { useMemo, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { apiRequest, getAuthToken, getAuthUser } from '../../utils/api';

const ReviewPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const productId = searchParams.get('productId');
  const productName = searchParams.get('productName') || 'Selected Product';

  const authUser = useMemo(() => getAuthUser(), []);
  const isLoggedIn = Boolean(getAuthToken());

  const [overallRating, setOverallRating] = useState(0);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isLoggedIn) {
      navigate('/auth/consumer-login');
      return;
    }
    if (!productId) {
      setError('Missing product identifier');
      return;
    }
    if (!text.trim()) {
      setError('Please write your review');
      return;
    }
    if (overallRating <= 0 || overallRating > 5) {
      setError('Please provide an overall rating between 1 and 5');
      return;
    }
    try {
      setSubmitting(true);
      await apiRequest('/reviews', {
        method: 'POST',
        auth: true,
        body: {
          productId,
          overall_rating: overallRating,
          text
        }
      });
      navigate(-1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Link to="/" className="text-green-700 hover:underline">← Back to Home</Link>
        </div>
        <div className="bg-white rounded-xl shadow p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Write a Review</h1>
          <p className="text-gray-600 mb-6">for {productName}</p>

          {!isLoggedIn && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800">
              Please sign in to write a review. <Link to="/auth/consumer-login" className="underline">Sign in</Link>
            </div>
          )}

          {authUser && (
            <div className="mb-4 text-sm text-gray-700">Signed in as <span className="font-medium">{authUser.name}</span></div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Overall Rating</label>
              <div className="flex items-center space-x-2">
                {[1,2,3,4,5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setOverallRating(n)}
                    className={`w-10 h-10 rounded-full border flex items-center justify-center ${overallRating >= n ? 'bg-yellow-400 border-yellow-500 text-white' : 'border-gray-300 text-gray-500'}`}
                    aria-label={`Rate ${n}`}
                  >
                    {n}
                  </button>
                ))}
                <span className="ml-2 text-sm text-gray-600">{overallRating || 'No rating selected'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Your Review</label>
              <textarea
                rows="6"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Share your genuine experience with this product..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <p className="mt-1 text-xs text-gray-500">Be respectful. No spam or offensive content.</p>
            </div>

            {error && <div className="text-red-600 text-sm">{error}</div>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!isLoggedIn || submitting}
                className="bg-green-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ReviewPage;

