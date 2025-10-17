import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const HeroSection = () => {
  return (
    <div className="relative h-[70vh] flex items-center justify-center overflow-hidden">
      {/* Dynamic Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1920)',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
      </div>
      
      {/* Content */}
      <div className="relative z-10 container max-w-4xl text-center space-y-8 animate-fade-up px-4">
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
          The Future of{" "}
          <span className="bg-gradient-to-r from-accent to-accent/60 bg-clip-text text-transparent">
            Cinema
          </span>{" "}
          is Here
        </h1>
        
        <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
          Experience movies like never before with AI-powered recommendations and seamless booking
        </p>
        
        <div className="flex gap-2 max-w-2xl mx-auto glass-card p-2 rounded-full">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search for movies..."
              className="pl-12 border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
            />
          </div>
          <Button 
            size="lg" 
            className="bg-accent hover:bg-accent/90 rounded-full px-8 cinema-glow font-semibold"
          >
            Search
          </Button>
        </div>
      </div>
      
      {/* Animated gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-accent/5 via-transparent to-accent/5 animate-shimmer" 
           style={{ backgroundSize: '200% 100%' }} 
      />
    </div>
  );
};
