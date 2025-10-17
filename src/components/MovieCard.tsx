import { Link } from "react-router-dom";
import { Clock, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface MovieCardProps {
  id: string;
  title: string;
  posterUrl: string;
  genre: string;
  duration: number;
  rating: string;
  aiHook?: string;
}

export const MovieCard = ({ id, title, posterUrl, genre, duration, rating, aiHook }: MovieCardProps) => {
  return (
    <Link to={`/movie/${id}`}>
      <Card className="group relative overflow-hidden border-none bg-card/50 backdrop-blur-sm hover-lift cursor-pointer">
        <div className="aspect-[2/3] overflow-hidden">
          <img
            src={posterUrl}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {aiHook && (
              <div className="absolute bottom-0 left-0 right-0 p-4 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                <p className="text-sm text-foreground/90 italic line-clamp-3">{aiHook}</p>
              </div>
            )}
          </div>
        </div>
        
        <div className="p-4 space-y-2">
          <h3 className="font-bold text-lg line-clamp-1 group-hover:text-accent transition-colors">
            {title}
          </h3>
          
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="px-2 py-1 rounded-md bg-accent/10 text-accent font-medium">
              {genre}
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {duration}m
              </span>
              <span className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-accent text-accent" />
                {rating}
              </span>
            </div>
          </div>
          
          <Button 
            variant="default" 
            size="sm"
            className="w-full mt-2 bg-accent hover:bg-accent/90 cinema-glow"
          >
            Book Now
          </Button>
        </div>
      </Card>
    </Link>
  );
};
