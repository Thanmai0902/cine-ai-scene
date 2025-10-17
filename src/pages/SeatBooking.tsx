import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Armchair } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { format } from "date-fns";

const SeatBooking = () => {
  const { screeningId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);

  const { data: screening } = useQuery({
    queryKey: ["screening", screeningId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("screenings")
        .select(`
          *,
          movies (title, poster_url),
          theatres (name, location)
        `)
        .eq("id", screeningId)
        .single();
      
      if (error) throw error;
      return data;
    },
  });

  const { data: seats } = useQuery({
    queryKey: ["seats", screeningId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("seats")
        .select("*")
        .eq("screening_id", screeningId)
        .order("row_label")
        .order("seat_number");
      
      if (error) throw error;
      return data;
    },
  });

  // Real-time seat updates
  useEffect(() => {
    if (!screeningId) return;

    const channel = supabase
      .channel(`seats-${screeningId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'seats',
          filter: `screening_id=eq.${screeningId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["seats", screeningId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [screeningId, queryClient]);

  const toggleSeat = (seatId: string, status: string) => {
    if (status === 'booked') return;
    
    setSelectedSeats(prev =>
      prev.includes(seatId)
        ? prev.filter(id => id !== seatId)
        : [...prev, seatId]
    );
  };

  const bookingMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in to book seats");

      const totalAmount = selectedSeats.length * (screening?.price || 0);

      // Update seat statuses
      const { error: seatError } = await supabase
        .from("seats")
        .update({ status: 'booked' })
        .in('id', selectedSeats);

      if (seatError) throw seatError;

      // Create booking
      const { error: bookingError } = await supabase
        .from("bookings")
        .insert({
          user_id: user.id,
          screening_id: screeningId!,
          seat_ids: selectedSeats,
          total_amount: totalAmount,
        });

      if (bookingError) throw bookingError;
    },
    onSuccess: () => {
      toast.success("Booking confirmed! Enjoy your movie!");
      queryClient.invalidateQueries({ queryKey: ["seats", screeningId] });
      setTimeout(() => navigate("/"), 2000);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const groupedSeats = seats?.reduce((acc, seat) => {
    if (!acc[seat.row_label]) {
      acc[seat.row_label] = [];
    }
    acc[seat.row_label].push(seat);
    return acc;
  }, {} as Record<string, typeof seats>);

  const getSeatColor = (seat: any) => {
    if (seat.status === 'booked') return 'bg-muted/50 cursor-not-allowed';
    if (selectedSeats.includes(seat.id)) return 'bg-accent cinema-glow';
    if (seat.is_premium) return 'bg-yellow-600/20 border-yellow-500 hover:bg-yellow-600/40';
    return 'bg-card hover:bg-accent/30 border-border';
  };

  if (!screening || !seats) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container px-4 max-w-6xl">
        <Button
          variant="ghost"
          onClick={() => navigate(`/movie/${screening.movie_id}`)}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Movie
        </Button>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Seat Map */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card rounded-2xl p-8">
              <h2 className="text-3xl font-bold mb-6">Select Your Seats</h2>
              
              {/* Screen */}
              <div className="mb-8">
                <div className="h-2 bg-gradient-to-b from-accent/50 to-transparent rounded-t-3xl mb-2" />
                <div className="text-center text-sm text-muted-foreground uppercase tracking-wider">Screen</div>
              </div>

              {/* Seat Grid */}
              <div className="space-y-4">
                {Object.entries(groupedSeats || {}).map(([row, rowSeats]) => (
                  <div key={row} className="flex items-center gap-2">
                    <span className="w-8 text-center font-bold text-accent">{row}</span>
                    <div className="flex flex-wrap gap-2 flex-1 justify-center">
                      {rowSeats.map((seat: any) => (
                        <button
                          key={seat.id}
                          onClick={() => toggleSeat(seat.id, seat.status)}
                          disabled={seat.status === 'booked'}
                          className={`
                            w-10 h-10 rounded-lg border-2 transition-all duration-200
                            flex items-center justify-center
                            ${getSeatColor(seat)}
                          `}
                          title={seat.is_premium ? "Premium Seat" : `Seat ${seat.seat_number}`}
                        >
                          <Armchair className="w-5 h-5" />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Legend */}
              <div className="mt-8 flex flex-wrap gap-4 justify-center text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-card border-2 border-border" />
                  <span>Available</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-accent cinema-glow" />
                  <span>Selected</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-muted/50" />
                  <span>Occupied</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-yellow-600/20 border-2 border-yellow-500" />
                  <span>Premium</span>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Summary */}
          <div className="lg:col-span-1">
            <Card className="glass-card border-border/50 p-6 sticky top-8 space-y-6">
              <div>
                <img
                  src={screening.movies?.poster_url || ""}
                  alt={screening.movies?.title}
                  className="w-full rounded-lg mb-4"
                />
                <h3 className="text-xl font-bold mb-2">{screening.movies?.title}</h3>
                <p className="text-sm text-muted-foreground">{screening.theatres?.name}</p>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(screening.screen_time), "MMM dd, yyyy 'at' h:mm a")}
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-border">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Seats Selected</span>
                  <span className="font-semibold">{selectedSeats.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Price per Seat</span>
                  <span className="font-semibold">${screening.price}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-3 border-t border-border">
                  <span>Total</span>
                  <span className="text-accent">${(selectedSeats.length * screening.price).toFixed(2)}</span>
                </div>
              </div>

              <Button
                className="w-full bg-accent hover:bg-accent/90 cinema-glow animate-pulse-glow"
                size="lg"
                disabled={selectedSeats.length === 0 || bookingMutation.isPending}
                onClick={() => bookingMutation.mutate()}
              >
                {bookingMutation.isPending ? "Processing..." : "Confirm Booking"}
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatBooking;
