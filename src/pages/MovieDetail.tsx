import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Star, MapPin, ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { format } from "date-fns";

const MovieDetail = () => {
  const { id } = useParams();

  const { data: movie } = useQuery({
    queryKey: ["movie", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movies")
        .select("*")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      return data;
    },
  });

  const { data: screenings } = useQuery({
    queryKey: ["screenings", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("screenings")
        .select(`
          *,
          theatres (name, location)
        `)
        .eq("movie_id", id)
        .gte("screen_time", new Date().toISOString())
        .order("screen_time");
      
      if (error) throw error;
      return data;
    },
  });

  if (!movie) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Background */}
      <div 
        className="relative h-[60vh] bg-cover bg-center"
        style={{
          backgroundImage: `url(${movie.poster_url})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/90 to-background/60" />
        
        <div className="relative container h-full flex items-end pb-12 px-4">
          <Link to="/">
            <Button variant="ghost" size="sm" className="mb-4 text-white hover:text-accent">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>

      {/* Movie Details */}
      <div className="container px-4 -mt-32 relative z-10">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Poster */}
          <div className="lg:col-span-1">
            <img
              src={movie.poster_url || ""}
              alt={movie.title}
              className="w-full rounded-xl shadow-2xl hover-lift"
            />
          </div>

          {/* Info */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card rounded-2xl p-8 space-y-6">
              <h1 className="text-5xl font-bold">{movie.title}</h1>
              
              <div className="flex flex-wrap gap-4 text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  {movie.release_date && format(new Date(movie.release_date), "MMM dd, yyyy")}
                </span>
                <span className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  {movie.duration_minutes} minutes
                </span>
                <span className="flex items-center gap-2">
                  <Star className="w-5 h-5 fill-accent text-accent" />
                  {movie.rating}
                </span>
              </div>

              <div className="inline-block px-4 py-2 rounded-full bg-accent/10 text-accent font-semibold">
                {movie.genre}
              </div>

              {movie.ai_synopsis && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-accent uppercase tracking-wide">AI Synopsis</h3>
                  <p className="text-lg leading-relaxed">{movie.ai_synopsis}</p>
                </div>
              )}

              {movie.description && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Description</h3>
                  <p className="text-muted-foreground leading-relaxed">{movie.description}</p>
                </div>
              )}
            </div>

            {/* Screenings */}
            <div className="space-y-4">
              <h2 className="text-3xl font-bold">Select Showtime</h2>
              <div className="grid gap-4">
                {screenings?.map((screening) => (
                  <Card key={screening.id} className="p-6 glass-card border-border/50 hover:border-accent/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span>{screening.theatres?.name}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-2xl font-bold">
                            {format(new Date(screening.screen_time), "h:mm a")}
                          </span>
                          <span className="text-muted-foreground">
                            {format(new Date(screening.screen_time), "MMM dd")}
                          </span>
                        </div>
                        <div className="text-accent font-semibold text-lg">
                          ${screening.price}
                        </div>
                      </div>
                      <Link to={`/booking/${screening.id}`}>
                        <Button 
                          className="bg-accent hover:bg-accent/90 cinema-glow animate-pulse-glow"
                          size="lg"
                        >
                          Book Seats
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieDetail;
