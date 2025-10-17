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
    const { movieId, type } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing required environment variables');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Fetch movie details
    const { data: movie, error: movieError } = await supabase
      .from('movies')
      .select('*')
      .eq('id', movieId)
      .single();

    if (movieError) throw movieError;

    let prompt = '';
    let fieldToUpdate = '';

    if (type === 'hook') {
      prompt = `Generate an exciting, one-sentence hook for the movie "${movie.title}" (${movie.genre}). The hook should be dramatic, intriguing, and make people want to watch it. Description: ${movie.description}. Keep it under 150 characters.`;
      fieldToUpdate = 'ai_hook';
    } else if (type === 'synopsis') {
      prompt = `Transform this movie description into an engaging, cinematic synopsis for "${movie.title}": ${movie.description}. Make it compelling and vivid, highlighting the key themes and excitement. Keep it concise (2-3 sentences).`;
      fieldToUpdate = 'ai_synopsis';
    } else {
      throw new Error('Invalid type. Must be "hook" or "synopsis"');
    }

    console.log('Calling AI with prompt:', prompt);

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
            content: 'You are a creative movie copywriter who writes compelling, cinematic text that captures the essence of films.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const generatedText = aiData.choices[0].message.content.trim();

    console.log('Generated text:', generatedText);

    // Update the movie with AI-generated content
    const { error: updateError } = await supabase
      .from('movies')
      .update({ [fieldToUpdate]: generatedText })
      .eq('id', movieId);

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({ success: true, [fieldToUpdate]: generatedText }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in ai-enhance-movie function:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
