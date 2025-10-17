import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId, currentMovieId, limit = 4 } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing required environment variables');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Fetch all movies
    const { data: allMovies, error: moviesError } = await supabase
      .from('movies')
      .select('*');

    if (moviesError) throw moviesError;

    // Fetch user preferences if userId provided
    let userPreferences = null;
    if (userId) {
      const { data: prefs } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', userId)
        .single();
      userPreferences = prefs;
    }

    // Get current movie context if provided
    let currentMovie = null;
    if (currentMovieId) {
      currentMovie = allMovies.find(m => m.id === currentMovieId);
    }

    // Build context for AI
    const moviesList = allMovies
      .filter(m => m.id !== currentMovieId)
      .map(m => `ID: ${m.id}, Title: ${m.title}, Genre: ${m.genre}, Description: ${m.description}`)
      .join('\n');

    const prompt = `You are a movie recommendation AI. Based on the following context, recommend ${limit} movies from the list below.

${currentMovie ? `Current Movie Context: "${currentMovie.title}" (${currentMovie.genre}) - ${currentMovie.description}` : ''}
${userPreferences?.favorite_genres ? `User's Favorite Genres: ${userPreferences.favorite_genres.join(', ')}` : ''}
${userPreferences?.watched_movies ? `Previously Watched: ${userPreferences.watched_movies.length} movies` : ''}

Available Movies:
${moviesList}

Return ONLY a JSON array of movie IDs (strings) in order of recommendation strength. Example: ["uuid1", "uuid2", "uuid3", "uuid4"]`;

    console.log('Calling AI for recommendations');

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: 'You are a movie recommendation system. Always respond with valid JSON arrays of movie IDs.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    let recommendedIds = [];
    
    try {
      const content = aiData.choices[0].message.content.trim();
      // Extract JSON from potential markdown code blocks
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        recommendedIds = JSON.parse(jsonMatch[0]);
      } else {
        recommendedIds = JSON.parse(content);
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      // Fallback to random recommendations
      recommendedIds = allMovies
        .filter(m => m.id !== currentMovieId)
        .sort(() => Math.random() - 0.5)
        .slice(0, limit)
        .map(m => m.id);
    }

    // Get full movie objects for recommended IDs
    const recommendations = recommendedIds
      .map((id: string) => allMovies.find(m => m.id === id))
      .filter(Boolean)
      .slice(0, limit);

    console.log('Generated recommendations:', recommendations.length);

    return new Response(
      JSON.stringify({ recommendations }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in ai-recommendations function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
