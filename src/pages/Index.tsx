import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { HeroSection } from "@/components/HeroSection";
import { MovieCard } from "@/components/MovieCard";
import { Sparkles } from "lucide-react";

const Index = () => {
  const { data: movies, isLoading } = useQuery({
    queryKey: ["movies"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movies")
        .select("*")
        .order("release_date", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <HeroSection />
      
      {/* Now Showing Section */}
      <section className="container py-16 px-4">
        <div className="mb-8">
          <h2 className="text-4xl font-bold mb-2">Now Showing</h2>
          <div className="h-1 w-20 bg-gradient-to-r from-accent to-accent/50 rounded-full" />
        </div>
        
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-lg bg-card/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {movies?.slice(0, 8).map((movie, index) => (
              <div 
                key={movie.id} 
                className="animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <MovieCard
                  id={movie.id}
                  title={movie.title}
                  posterUrl={movie.poster_url || ""}
                  genre={movie.genre}
                  duration={movie.duration_minutes}
                  rating={movie.rating || "N/A"}
                  aiHook={movie.ai_hook || undefined}
                />
              </div>
            ))}
          </div>
        )}
      </section>
      
      {/* AI Recommendations Section */}
      <section className="container py-16 px-4">
        <div className="glass-card rounded-2xl p-8 border border-accent/20">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 rounded-full bg-accent/10">
              <Sparkles className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h2 className="text-3xl font-bold">AI Recommendations</h2>
              <p className="text-muted-foreground">Powered by Lovable AI</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {movies?.slice(0, 4).map((movie, index) => (
              <div 
                key={movie.id}
                className="animate-scale-in"
                style={{ animationDelay: `${index * 0.15}s` }}
              >
                <MovieCard
                  id={movie.id}
                  title={movie.title}
                  posterUrl={movie.poster_url || ""}
                  genre={movie.genre}
                  duration={movie.duration_minutes}
                  rating={movie.rating || "N/A"}
                  aiHook={movie.ai_hook || undefined}
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
