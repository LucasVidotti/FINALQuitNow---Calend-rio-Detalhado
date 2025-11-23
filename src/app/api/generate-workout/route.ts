import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { age, weight, height, fitnessLevel, goal, daysPerWeek, equipment } = body;

    // Traduzir valores para português
    const fitnessLevelMap: Record<string, string> = {
      beginner: "iniciante",
      intermediate: "intermediário",
      advanced: "avançado",
    };

    const goalMap: Record<string, string> = {
      weight_loss: "perda de peso",
      muscle_gain: "ganho de massa muscular",
      endurance: "aumento de resistência",
      general_fitness: "condicionamento físico geral",
    };

    const equipmentMap: Record<string, string> = {
      gym: "academia completa com todos os equipamentos",
      home_basic: "casa com equipamentos básicos (halteres, faixas elásticas)",
      bodyweight: "apenas peso corporal, sem equipamentos",
    };

    const prompt = `Você é um personal trainer experiente. Crie um plano de treino personalizado e detalhado com base nas seguintes informações:

- Idade: ${age} anos
- Peso: ${weight} kg
- Altura: ${height} cm
- Nível de condicionamento: ${fitnessLevelMap[fitnessLevel]}
- Objetivo principal: ${goalMap[goal]}
- Frequência: ${daysPerWeek} dias por semana
- Equipamentos disponíveis: ${equipmentMap[equipment]}

Por favor, forneça:
1. DURAÇÃO RECOMENDADA DO PLANO (em semanas) - IMPORTANTE: Coloque isso na primeira linha como "DURAÇÃO: X semanas"
2. Um plano de treino semanal detalhado
3. Exercícios específicos para cada dia com séries e repetições
4. Tempo de descanso entre séries
5. Dicas de aquecimento e alongamento
6. Progressão sugerida para as próximas semanas
7. Observações importantes sobre forma e técnica

Formato: Organize o treino de forma clara e fácil de seguir, dividindo por dias da semana.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Você é um personal trainer experiente e motivador. Crie planos de treino personalizados, detalhados e seguros. SEMPRE comece sua resposta indicando a duração recomendada do plano em semanas.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    const workout = completion.choices[0]?.message?.content || "Erro ao gerar treino.";
    
    // Extrair duração do plano (procurar por padrões como "DURAÇÃO: X semanas" ou "X semanas")
    let duration = 4; // Padrão de 4 semanas
    const durationMatch = workout.match(/DURAÇÃO:\s*(\d+)\s*semanas?/i) || 
                         workout.match(/(\d+)\s*semanas?/i);
    if (durationMatch) {
      duration = parseInt(durationMatch[1]);
    }

    return NextResponse.json({ workout, duration });
  } catch (error) {
    console.error("Erro ao gerar treino:", error);
    return NextResponse.json(
      { error: "Erro ao gerar treino. Verifique sua API key." },
      { status: 500 }
    );
  }
}
