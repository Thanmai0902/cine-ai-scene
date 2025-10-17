-- Create movies table
CREATE TABLE public.movies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  genre TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  rating TEXT,
  release_date DATE,
  poster_url TEXT,
  trailer_url TEXT,
  ai_synopsis TEXT,
  ai_hook TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create theatres table
CREATE TABLE public.theatres (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  total_seats INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create screenings table
CREATE TABLE public.screenings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  movie_id UUID NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  theatre_id UUID NOT NULL REFERENCES public.theatres(id) ON DELETE CASCADE,
  screen_time TIMESTAMP WITH TIME ZONE NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create seats table
CREATE TABLE public.seats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  screening_id UUID NOT NULL REFERENCES public.screenings(id) ON DELETE CASCADE,
  row_label TEXT NOT NULL,
  seat_number INTEGER NOT NULL,
  is_premium BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'selected', 'booked')),
  UNIQUE(screening_id, row_label, seat_number)
);

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  screening_id UUID NOT NULL REFERENCES public.screenings(id) ON DELETE CASCADE,
  seat_ids UUID[] NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  booking_status TEXT NOT NULL DEFAULT 'confirmed' CHECK (booking_status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_preferences table
CREATE TABLE public.user_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  favorite_genres TEXT[],
  watched_movies UUID[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theatres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.screenings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for movies (public read)
CREATE POLICY "Movies are viewable by everyone" 
ON public.movies FOR SELECT USING (true);

-- RLS Policies for theatres (public read)
CREATE POLICY "Theatres are viewable by everyone" 
ON public.theatres FOR SELECT USING (true);

-- RLS Policies for screenings (public read)
CREATE POLICY "Screenings are viewable by everyone" 
ON public.screenings FOR SELECT USING (true);

-- RLS Policies for seats (public read, authenticated update)
CREATE POLICY "Seats are viewable by everyone" 
ON public.seats FOR SELECT USING (true);

CREATE POLICY "Authenticated users can update seat status" 
ON public.seats FOR UPDATE 
TO authenticated
USING (status = 'available');

-- RLS Policies for bookings
CREATE POLICY "Users can view their own bookings" 
ON public.bookings FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own bookings" 
ON public.bookings FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- RLS Policies for user_preferences
CREATE POLICY "Users can view their own preferences" 
ON public.user_preferences FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences" 
ON public.user_preferences FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences" 
ON public.user_preferences FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id);

-- Enable realtime for seats table
ALTER TABLE public.seats REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.seats;

-- Insert sample data
INSERT INTO public.movies (title, description, genre, duration_minutes, rating, release_date, poster_url) VALUES
('The Quantum Paradox', 'A mind-bending sci-fi thriller where a physicist discovers parallel universes are colliding, threatening reality itself.', 'Sci-Fi', 142, 'PG-13', '2025-03-15', 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500'),
('Echoes of Tomorrow', 'In a dystopian future, a rebel hacker uncovers a conspiracy that could save or doom humanity.', 'Action', 128, 'R', '2025-02-28', 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=500'),
('Love in Paris', 'A heartwarming romance about two strangers who meet by chance in the City of Light.', 'Romance', 105, 'PG', '2025-04-10', 'https://images.unsplash.com/photo-1518675219903-c682c4b16b1d?w=500'),
('Dark Shadows Rising', 'Ancient evil awakens in a small town, and only a group of unlikely heroes can stop it.', 'Horror', 118, 'R', '2025-03-01', 'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=500');

INSERT INTO public.theatres (name, location, total_seats) VALUES
('CineBook IMAX Downtown', '123 Main Street, Downtown', 300),
('CineBook Premium Westside', '456 West Avenue, Westside', 250);

-- Create screenings for the next 3 days
INSERT INTO public.screenings (movie_id, theatre_id, screen_time, price)
SELECT 
  m.id,
  t.id,
  (CURRENT_DATE + (d || ' days')::interval + (h || ' hours')::interval)::timestamp with time zone,
  CASE 
    WHEN t.name LIKE '%IMAX%' THEN 18.99
    ELSE 14.99
  END
FROM public.movies m
CROSS JOIN public.theatres t
CROSS JOIN generate_series(0, 2) d
CROSS JOIN generate_series(14, 20, 3) h
LIMIT 24;

-- Create seats for all screenings (10 rows x 15 seats)
INSERT INTO public.seats (screening_id, row_label, seat_number, is_premium)
SELECT 
  s.id,
  chr(65 + row_num),
  seat_num,
  CASE WHEN row_num BETWEEN 3 AND 6 AND seat_num BETWEEN 5 AND 10 THEN true ELSE false END
FROM public.screenings s
CROSS JOIN generate_series(0, 9) row_num
CROSS JOIN generate_series(1, 15) seat_num;