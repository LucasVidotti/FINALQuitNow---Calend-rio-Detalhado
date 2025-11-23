import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { age, weight, height, activityLevel, goal, restrictions, mealsPerDay } = body;

    // Traduzir valores para português
    const activityLevelMap: Record<string, string> = {
      sedentary: "sedentário (pouco ou nenhum exercício)",
      light: "levemente ativo (exercício leve 1-3 dias/semana)",
      moderate: "moderadamente ativo (exercício moderado 3-5 dias/semana)",
      very_active: "muito ativo (exercício intenso 6-7 dias/semana)",
      extra_active: "extremamente ativo (exercício muito intenso, trabalho físico)",
    };

    const goalMap: Record<string, string> = {
      weight_loss: "perda de peso",
      muscle_gain: "ganho de massa muscular",
      maintenance: "manutenção do peso atual",
      health: "melhoria da saúde geral",
    };

    const prompt = `Você é um nutricionista experiente. Crie um plano alimentar personalizado e detalhado com base nas seguintes informações:

- Idade: ${age} anos
- Peso: ${weight} kg
- Altura: ${height} cm
- Nível de atividade: ${activityLevelMap[activityLevel]}
- Objetivo: ${goalMap[goal]}
- Refeições por dia: ${mealsPerDay}
${restrictions ? `- Restrições alimentares: ${restrictions}` : "- Sem restrições alimentares"}

Por favor, forneça:
1. DURAÇÃO RECOMENDADA DO PLANO (em semanas) - IMPORTANTE: Coloque isso na primeira linha como "DURAÇÃO: X semanas"
2. Cálculo aproximado de calorias diárias necessárias
3. Distribuição de macronutrientes (proteínas, carboidratos, gorduras)
4. Plano alimentar detalhado para um dia completo
5. Sugestões de alimentos para cada refeição
6. Dicas de hidratação
7. Sugestões de lanches saudáveis
8. Observações importantes sobre nutrição

Formato: Organize a dieta de forma clara e prática, com horários sugeridos e porções aproximadas.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Você é um nutricionista experiente e atencioso. Crie planos alimentares personalizados, equilibrados e saudáveis. SEMPRE comece sua resposta indicando a duração recomendada do plano em semanas.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    const diet = completion.choices[0]?.message?.content || "Erro ao gerar dieta.";
    
    // Extrair duração do plano (procurar por padrões como "DURAÇÃO: X semanas" ou "X semanas")
    let duration = 4; // Padrão de 4 semanas
    const durationMatch = diet.match(/DURAÇÃO:\s*(\d+)\s*semanas?/i) || 
                         diet.match(/(\d+)\s*semanas?/i);
    if (durationMatch) {
      duration = parseInt(durationMatch[1]);
    }

    return NextResponse.json({ diet, duration });
  } catch (error) {
    console.error("Erro ao gerar dieta:", error);
    return NextResponse.json(
      { error: "Erro ao gerar dieta. Verifique sua API key." },
      { status: 500 }
    );
  }
}
