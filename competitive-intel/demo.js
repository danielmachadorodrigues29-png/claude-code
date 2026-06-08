#!/usr/bin/env node
'use strict';

// Gera um report.html de demonstração com dados fictícios realistas
// para visualizar o dashboard antes de rodar o scraper real

require('dotenv').config();
const { runReportGenerator } = require('./src/report');
const fs = require('fs');
const path = require('path');

const DEMO_ADS = [
  {
    id: 'demo_001',
    pageName: 'PhotoRestore Pro',
    isActive: true,
    startDate: '2023-02-15',
    endDate: null,
    bodyText: 'Sua foto antiga merece ser vista! ✨\n\nTransformamos fotos velhas, desbotadas e danificadas em memórias vibrantes. Sem complicação: você nos envia, nós entregamos restaurada em até 24h.\n\nJá são mais de 50.000 fotos restauradas e famílias emocionadas.',
    headline: 'Devolva a vida às suas fotos de família',
    description: 'Restauração profissional com tecnologia avançada. A partir de R$14,90.',
    cta: 'Restaurar minha foto agora',
    imageUrl: null, videoUrl: null, thumbnailUrl: null,
    impressionsLow: 100000, impressionsHigh: 500000,
    analysis: {
      fitScore: 10,
      fitReason: 'Copy idêntica ao nicho — mesma proposta de valor, mesmo público, mesmo ticket.',
      salesAngle: 'Transformação',
      angleExplanation: 'O anúncio usa antes/depois implícito ("fotos velhas → memórias vibrantes"), prova social (50k fotos) e facilidade ("sem complicação"). Extremamente alinhado com o público 50+.',
      adaptationTip: 'Copie a estrutura: gatilho emocional + prova social + remoção de fricção + CTA direto. Adicione uma foto real de antes/depois como criativo.',
      emotionalTriggers: ['Nostalgia', 'Família', 'Facilidade'],
      copyStructure: 'Hook emocional → Benefício → Prova social → CTA com urgência implícita',
    },
  },
  {
    id: 'demo_002',
    pageName: 'Memories Alive',
    isActive: true,
    startDate: '2022-11-03',
    endDate: null,
    bodyText: 'Você ainda tem fotos amareladas guardadas num álbum que ninguém vê?\n\nA gente transforma em imagens HD coloridas que você pode imprimir, compartilhar e preservar para sempre.\n\n🎁 Presente perfeito para o Dia das Mães.',
    headline: 'Fotos antigas viram recordações em HD',
    description: 'Colorização e restauração profissional.',
    cta: 'Ver exemplos',
    imageUrl: null, videoUrl: null, thumbnailUrl: null,
    impressionsLow: 50000, impressionsHigh: 200000,
    analysis: {
      fitScore: 9,
      fitReason: 'Ângulo de presente sazonal + colorização = altíssimo fit com o upsell de vídeo animado.',
      salesAngle: 'Presente/Ocasião',
      angleExplanation: 'Vincula o produto a uma data comemorativa, ampliando o público além de quem quer para si. Gera urgência natural sem precisar de desconto.',
      adaptationTip: 'Use o mesmo ângulo de presente (Dia das Mães, Dia dos Pais, Natal) para promover o upsell do vídeo animado — eleva o ticket percebido.',
      emotionalTriggers: ['Nostalgia', 'Presente', 'Família'],
      copyStructure: 'Pergunta de qualificação → Solução → Benefícios concretos → Ancoragem em data comemorativa',
    },
  },
  {
    id: 'demo_003',
    pageName: 'Old Photo Fix',
    isActive: false,
    startDate: '2022-06-10',
    endDate: '2023-12-01',
    bodyText: 'Did you know most old photos can be fully restored?\n\nSend us your damaged, faded, or torn photo and get back a stunning digital copy in 24 hours. 100% satisfaction guaranteed.\n\nOver 10,000 happy customers worldwide.',
    headline: 'Restore Your Memories in 24 Hours',
    description: 'Professional photo restoration service. Starting at $4.99.',
    cta: 'Start Restoration',
    imageUrl: null, videoUrl: null, thumbnailUrl: null,
    impressionsLow: 200000, impressionsHigh: 1000000,
    analysis: {
      fitScore: 9,
      fitReason: 'Modelo de negócio idêntico ao seu — 18 meses ativo com alto volume de impressões = anúncio validado.',
      salesAngle: 'Problema-Solução',
      angleExplanation: 'Abre com pergunta que cria awareness do problema, apresenta solução com garantia e prova social. Ticket em dólar ($4.99) equivale ao ticket baixo em R$.',
      adaptationTip: 'Adapte o hook "Você sabia que a maioria das fotos antigas pode ser restaurada completamente?" — funciona muito bem como abridor para o público 50+ no Brasil.',
      emotionalTriggers: ['Curiosidade', 'Garantia', 'Prova Social'],
      copyStructure: 'Pergunta curiosidade → Solução com prazo → Garantia → Prova social → CTA',
    },
  },
  {
    id: 'demo_004',
    pageName: 'FotoMemoria BR',
    isActive: true,
    startDate: '2023-08-20',
    endDate: null,
    bodyText: 'Aquela foto do seu avô que ficou amarelada... ela pode voltar.\n\nRestauramos fotos antigas, rasgadas e desbotadas. Tecnologia moderna para preservar histórias que merecem ser contadas.\n\nEnvie agora e receba em 24h. R$12,90 por foto.',
    headline: 'A memória do seu avô merece ser preservada',
    description: 'Restauração de fotos por R$12,90',
    cta: 'Quero restaurar',
    imageUrl: null, videoUrl: null, thumbnailUrl: null,
    impressionsLow: 30000, impressionsHigh: 100000,
    analysis: {
      fitScore: 10,
      fitReason: 'Copy em PT-BR com ticket idêntico ao seu (R$12,90), mesmo gatilho de avós/família.',
      salesAngle: 'Nostalgia',
      angleExplanation: 'Apela diretamente para a figura do avô — um dos maiores gatilhos emocionais para o público 50+. A menção explícita de preço reduz fricção de conversão.',
      adaptationTip: 'Teste variações com "avó", "pai", "mãe" no headline. Cada versão pode ressoar diferente por segmento de idade. Inclua o preço na copy como faz aqui.',
      emotionalTriggers: ['Família', 'Nostalgia', 'Legado'],
      copyStructure: 'Cenário específico (avô + foto) → Promessa de restauração → Deadline 24h → Preço explícito → CTA',
    },
  },
  {
    id: 'demo_005',
    pageName: 'Restore My Photo',
    isActive: true,
    startDate: '2021-04-12',
    endDate: null,
    bodyText: '🎬 NOVO: Transforme fotos antigas em vídeos animados!\n\nSeus avós ganham vida novamente. Veja a expressão de quem recebe esse presente.\n\nFoto restaurada: $9.99\nVídeo animado: $29.99\n\nPresente mais emocionante do ano.',
    headline: 'Faça seus avós "ganharem vida" de novo',
    description: 'Foto + Vídeo animado. O presente mais emocionante.',
    cta: 'Ver demonstração',
    imageUrl: null, videoUrl: null, thumbnailUrl: null,
    impressionsLow: 500000, impressionsHigh: 2000000,
    analysis: {
      fitScore: 10,
      fitReason: 'Anúncio que promove exatamente o seu upsell de vídeo animado — 3+ anos ativo, milhões de impressões = prova máxima de validação.',
      salesAngle: 'Upsell Emocional',
      angleExplanation: 'Usa o produto base (foto) como entrada e o vídeo como upgrade emocional irresistível. "Ganham vida novamente" é um gatilho extraordinariamente forte para filhos e netos.',
      adaptationTip: 'COPIE essa estrutura de upsell. Venda a foto por R$14,90 e ofereça imediatamente o vídeo animado por R$37,90 com a mesma promessa "seus avós ganham vida novamente".',
      emotionalTriggers: ['Emoção', 'Presente', 'Família'],
      copyStructure: 'Novidade + vídeo → Promessa emocional máxima → Âncora de preço duplo → Reforço de presente → CTA soft (demo)',
    },
  },
  {
    id: 'demo_006',
    pageName: 'ColorizeAI',
    isActive: true,
    startDate: '2023-01-08',
    endDate: null,
    bodyText: 'Ver a foto em preto e branco do seu pai jovem... agora imagine-a colorida.\n\nNossa IA colore e restaura fotos antigas com perfeição fotográfica. Você não vai acreditar no resultado.\n\n✅ Mais de 100.000 fotos coloridas\n✅ Entrega em 24h\n✅ Satisfação garantida',
    headline: 'Veja como era a cor dos olhos do seu pai jovem',
    description: 'Colorização de fotos com IA. R$14,90.',
    cta: 'Colorir minha foto',
    imageUrl: null, videoUrl: null, thumbnailUrl: null,
    impressionsLow: 80000, impressionsHigh: 300000,
    analysis: {
      fitScore: 9,
      fitReason: 'Headline extremamente específico ("cor dos olhos do seu pai") — cria curiosidade irresistível no público certo.',
      salesAngle: 'Curiosidade',
      angleExplanation: 'O headline desperta uma curiosidade muito específica que o público 50+ nunca considerou antes. Uma vez que a ideia entra na cabeça, a compra se torna quase inevitável.',
      adaptationTip: 'Teste headlines hiper-específicos: "Você sabe qual era a cor do cabelo da sua avó?", "Como era a cor dos olhos da sua mãe aos 20 anos?" — curiosidade específica converte muito.',
      emotionalTriggers: ['Curiosidade', 'Família', 'Descoberta'],
      copyStructure: 'Headline curiosidade específica → Visualização → Prova social em bullets → CTAs de baixa fricção',
    },
  },
];

async function main() {
  const outputDir = path.join(__dirname, 'output');
  fs.mkdirSync(outputDir, { recursive: true });

  console.log('\n🎨  Gerando dashboard de demonstração...\n');
  const reportPath = await runReportGenerator(DEMO_ADS);
  console.log(`✅  Dashboard demo gerado: ${reportPath}`);
  console.log(`🌐  Abra: file://${path.resolve(reportPath)}\n`);
}

main().catch(console.error);
