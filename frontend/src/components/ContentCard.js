import React, { useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Bookmark, BookmarkCheck, Star, Play } from 'lucide-react';
import { toast } from 'sonner';

export default function ContentCard({ content, type, onClick, showRemove = false, onRemove }) {
  const { user, openAuthModal } = useContext(AuthContext);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && !showRemove) {
      checkWatchlist();
    }
  }, [user, content]);

  const checkWatchlist = async () => {
    try {
      const contentId = content.id || content.mal_id;
      const response = await axios.get(`${API}/watchlist/check/${contentId}`, {
        params: { content_type: type }
      });
      setInWatchlist(response.data.in_watchlist);
    } catch (error) {
      console.error('Failed to check watchlist:', error);
    }
  };

  const toggleWatchlist = async (e) => {
    e.stopPropagation();
    
    if (!user) {
      openAuthModal('login');
      return;
    }

    setLoading(true);
    try {
      const contentId = content.id || content.mal_id;
      const posterPath = content.poster_path || content.images?.jpg?.image_url || content.image_url;
      const title = content.title || content.name;

      if (inWatchlist || showRemove) {
        await axios.delete(`${API}/watchlist/${contentId}`, {
          params: { content_type: type }
        });
        setInWatchlist(false);
        toast.success('Removed from watchlist');
        if (onRemove) onRemove();
      } else {
        await axios.post(`${API}/watchlist`, {
          content_id: String(contentId),
          content_type: type,
          title: title,
          poster_path: posterPath
        });
        setInWatchlist(true);
        toast.success('Added to watchlist');
      }
    } catch (error) {
      console.error('Failed to toggle watchlist:', error);
      toast.error(error.response?.data?.detail || 'Failed to update watchlist');
    } finally {
      setLoading(false);
    }
  };

  const posterUrl = type === 'anime'
    ? content.images?.jpg?.large_image_url || content.images?.jpg?.image_url
    : content.poster_path
    ? `https://image.tmdb.org/t/p/w500${content.poster_path}`
    : '/placeholder.jpg';

  const title = content.title || content.name;
  const rating = type === 'anime' ? content.score : content.vote_average;

  return (
    <Card 
      className="group relative overflow-hidden rounded-xl bg-gray-900 border-gray-800 hover-lift cursor-pointer"
      data-testid={`content-card-${content.id || content.mal_id}`}
      onClick={onClick}
    >
      <div className="relative aspect-[2/3]">
        <img
          src={posterUrl}
          alt={title}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/500x750/1a1a1a/666?text=No+Image';
          }}
        />
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="absolute inset-0 flex items-center justify-center">
            <Button
              data-testid={`play-btn-${content.id || content.mal_id}`}
              size="lg"
              onClick={(e) => {
                e.stopPropagation();
                onClick();
              }}
              className="bg-cyan-500 hover:bg-cyan-600 text-white rounded-full px-8"
            >
              <Play className="mr-2 h-5 w-5" />
              Play
            </Button>
          </div>
        </div>

        {/* Watchlist Button */}
        <Button
          data-testid={`watchlist-btn-${content.id || content.mal_id}`}
          size="icon"
          variant="ghost"
          onClick={toggleWatchlist}
          disabled={loading}
          className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 backdrop-blur-sm"
        >
          {inWatchlist || showRemove ? (
            <BookmarkCheck className="h-5 w-5 text-cyan-500" />
          ) : (
            <Bookmark className="h-5 w-5 text-white" />
          )}
        </Button>

        {/* Rating Badge */}
        {rating && (
          <Badge className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm border-0">
            <Star className="h-3 w-3 text-yellow-500 mr-1 fill-yellow-500" />
            {typeof rating === 'number' ? rating.toFixed(1) : rating}
          </Badge>
        )}
      </div>

      <div className="p-3">
        <h3 className="font-semibold text-sm line-clamp-2 text-white">{title}</h3>
        {type === 'anime' && content.type && (
          <p className="text-xs text-gray-400 mt-1">{content.type}</p>
        )}
      </div>
    </Card>
  );
}