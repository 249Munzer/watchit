import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { Star, Calendar, Clock } from 'lucide-react';

export default function VideoPlayerModal({ isOpen, onClose, content }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && content) {
      fetchDetails();
    }
  }, [isOpen, content]);

  const fetchDetails = async () => {
    if (!content) return;
    
    setLoading(true);
    try {
      const contentId = content.id || content.mal_id;
      let response;
      
      if (content.type === 'anime') {
        response = await axios.get(`${API}/anime/${contentId}`);
        setDetails(response.data.data);
      } else if (content.type === 'tv') {
        response = await axios.get(`${API}/series/${contentId}`);
        setDetails(response.data);
      } else {
        response = await axios.get(`${API}/movies/${contentId}`);
        setDetails(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!content) return null;

  const getTrailerUrl = () => {
    if (content.type === 'anime') {
      return details?.trailer?.embed_url || details?.trailer?.url;
    }
    const videos = details?.videos?.results || [];
    const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube');
    return trailer ? `https://www.youtube.com/embed/${trailer.key}` : null;
  };

  const trailerUrl = details ? getTrailerUrl() : null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-gray-900 border-gray-800 text-white max-h-[90vh] overflow-y-auto" data-testid="video-player-modal">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="w-full h-96 bg-gray-800" />
            <Skeleton className="w-3/4 h-8 bg-gray-800" />
            <Skeleton className="w-full h-24 bg-gray-800" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold" style={{ fontFamily: 'Space Grotesk' }}>
                {content.title || content.name}
              </DialogTitle>
            </DialogHeader>

            {/* Trailer */}
            {trailerUrl ? (
              <div className="aspect-video rounded-lg overflow-hidden bg-black" data-testid="trailer-player">
                <iframe
                  src={trailerUrl}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="aspect-video rounded-lg overflow-hidden bg-gray-800 flex items-center justify-center">
                <p className="text-gray-400">No trailer available</p>
              </div>
            )}

            {/* Details */}
            <div className="space-y-4">
              {/* Meta Info */}
              <div className="flex flex-wrap gap-3 items-center">
                {details && (
                  <>
                    {(details.vote_average || details.score) && (
                      <Badge className="bg-yellow-500/20 text-yellow-500 border-0">
                        <Star className="h-3 w-3 mr-1 fill-yellow-500" />
                        {(details.vote_average || details.score).toFixed(1)}
                      </Badge>
                    )}
                    {(details.release_date || details.first_air_date || details.aired?.from) && (
                      <Badge variant="outline" className="border-gray-700">
                        <Calendar className="h-3 w-3 mr-1" />
                        {details.release_date?.split('-')[0] || 
                         details.first_air_date?.split('-')[0] || 
                         details.aired?.from?.split('T')[0]?.split('-')[0]}
                      </Badge>
                    )}
                    {(details.runtime || details.episode_run_time?.[0] || details.duration) && (
                      <Badge variant="outline" className="border-gray-700">
                        <Clock className="h-3 w-3 mr-1" />
                        {details.runtime || details.episode_run_time?.[0] || details.duration?.split(' ')[0]} min
                      </Badge>
                    )}
                  </>
                )}
              </div>

              {/* Genres */}
              {details?.genres && details.genres.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {details.genres.slice(0, 5).map((genre) => (
                    <Badge key={genre.mal_id || genre.id} variant="secondary" className="bg-gray-800 border-gray-700">
                      {genre.name}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Overview */}
              {(details?.overview || details?.synopsis) && (
                <div>
                  <h3 className="font-semibold mb-2 text-lg">Overview</h3>
                  <p className="text-gray-400 leading-relaxed">
                    {details.overview || details.synopsis}
                  </p>
                </div>
              )}

              {/* Additional Info for Anime */}
              {content.type === 'anime' && details && (
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {details.episodes && (
                    <div>
                      <span className="text-gray-400">Episodes:</span>
                      <span className="ml-2 text-white">{details.episodes}</span>
                    </div>
                  )}
                  {details.status && (
                    <div>
                      <span className="text-gray-400">Status:</span>
                      <span className="ml-2 text-white">{details.status}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}