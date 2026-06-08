'use strict';

const fs = require('fs');
const path = require('path');

// ──────────────────────────────────────────────
// Contexto do produto para calibrar a análise
// ──────────────────────────────────────────────
const PRODUCT_CONTEXT = `
Produto: Serviço de restauração de fotos antigas com Inteligência Artificial.
Como funciona: O cliente envia uma foto antiga e danificada; a empresa devolve a foto restaurada, colorizada ou animada.
Público-alvo: Pessoas mais velhas (50+), B2C, que têm fotos de família deterioradas e querem preservar memórias.
Ticket: R$10–R$17,90 por foto restaurada. Upsell: vídeo animado por R$37,90.
Diferencial percebido: Resultado rápido e acessível — a maioria do público não entende que é IA, sente como "mágica".
Gatilhos emocionais fortes: nostalgia, memória, família, saudade, legado, eternizar momentos, presente para avós/pais.
`.trim();

// ──────────────────────────────────────────────
// Filtra os 30 anúncios mais antigos ainda ativos
// ──────────────────────────────────────────────
function filterTop30(ads) {
  const withDate = ads.filter(ad => ad.startDate);
  const withoutDate = ads.filter(ad => !ad.startDate);

  // Ordena: ativos primeiro, depois pelo startDate mais antigo (mais tempo rodando = mais validado)
  const sorted = [
    ...withDate.sort((a, b) => {
      const aActive = a.isActive ? 0 : 1;
      const bActive = b.isActive ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      return new Date(a.startDate) - new Date(b.startDate);
    }),
    ...withoutDate,
  ];

  return sorted.slice(0, 30);
}

// ──────────────────────────────────────────────
// Análise com Claude (se ANTHROPIC_API_KEY disponível)
// ──────────────────────────────────────────────
async function analyzeWithClaude(ads) {
  const Anthropic = require('@anthropic-ai/sdk');
  const client = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });

  console.log('🤖  Analisando anúncios com Claude AI...\n');
  const analyzed = [];

  for (let i = 0; i < ads.length; i++) {
    const ad = ads[i];
    const copyText = [ad.headline, ad.bodyText, ad.description, ad.cta]
      .filter(Boolean)
      .join('\n')
      .trim();

    if (!copyText || copyText.length < 10) {
      console.log(`  [${i + 1}/${ads.length}] ⚠  Sem copy suficiente — usando análise básica`);
      analyzed.push({ ...ad, analysis: ruleBasedAnalysis(ad) });
      continue;
    }

    console.log(`  [${i + 1}/${ads.length}] Analisando: "${(ad.pageName || 'sem nome').slice(0, 40)}..."`);

    try {
      const prompt = `Você é um especialista em copywriting e growth hacking com foco em produtos digitais B2C de ticket baixo.

CONTEXTO DO MEU PRODUTO:
${PRODUCT_CONTEXT}

ANÚNCIO PARA ANALISAR:
Anunciante: ${ad.pageName}
Início da veiculação: ${ad.startDate || 'Desconhecido'}
Status: ${ad.isActive ? 'ATIVO' : 'INATIVO'}
Copy completa:
---
${copyText}
---

Responda APENAS com um JSON válido (sem markdown, sem explicações extras) no seguinte formato:
{
  "fitScore": <número de 1 a 10 indicando o quanto esse anúncio se adapta ao meu produto>,
  "fitReason": "<1 frase explicando o score>",
  "salesAngle": "<nome do ângulo de venda usado, ex: 'Nostalgia', 'Urgência', 'Prova Social', 'Problema-Solução', 'Transformação', 'Curiosidade', 'Oferta Irresistível'>",
  "angleExplanation": "<2-3 frases explicando como o ângulo foi usado e por que funciona>",
  "adaptationTip": "<1 sugestão prática de como adaptar esse ângulo para o produto de restauração de fotos>",
  "emotionalTriggers": ["<gatilho1>", "<gatilho2>"],
  "copyStructure": "<headline / hook / CTA — descreva brevemente a estrutura>"
}`;

      const message = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 600,
        messages: [{ role: 'user', content: prompt }],
      });

      const raw = message.content[0]?.text || '{}';
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      const analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : ruleBasedAnalysis(ad);

      analyzed.push({ ...ad, analysis });

      // Pausa para respeitar rate-limit do Claude
      if (i < ads.length - 1) await sleep(300);
    } catch (err) {
      console.warn(`     ⚠  Erro na análise IA: ${err.message} — usando fallback`);
      analyzed.push({ ...ad, analysis: ruleBasedAnalysis(ad) });
    }
  }

  return analyzed;
}

// ──────────────────────────────────────────────
// Análise baseada em regras (fallback sem API key)
// ──────────────────────────────────────────────
function ruleBasedAnalysis(ad) {
  const text = [ad.headline, ad.bodyText, ad.description].join(' ').toLowerCase();

  const triggers = {
    nostalgia: ['memória', 'memórias', 'lembranç', 'saudade', 'antigamente', 'nostalgia', 'memory', 'memories', 'remember', 'recuerdo', 'nostalgia'],
    urgencia: ['últimas', 'hoje', 'agora', 'limitad', 'urgente', 'now', 'today', 'limited', 'ahora', 'hoy'],
    transformacao: ['antes e depois', 'transformação', 'before and after', 'transformation', 'restaur', 'restore'],
    familia: ['família', 'avó', 'avô', 'pai', 'mãe', 'family', 'grandma', 'parents', 'familia', 'abuela'],
    prova_social: ['cliente', 'depoimento', 'avaliação', 'estrelas', 'reviews', 'testimonio'],
    oferta: ['grátis', 'desconto', 'free', 'discount', 'oferta', 'precio', 'precio especial'],
  };

  const detected = [];
  let fitScore = 5;

  for (const [trigger, keywords] of Object.entries(triggers)) {
    if (keywords.some(kw => text.includes(kw))) {
      detected.push(trigger);
      if (['nostalgia', 'familia', 'transformacao'].includes(trigger)) fitScore = Math.min(10, fitScore + 1.5);
      if (['urgencia', 'oferta'].includes(trigger)) fitScore = Math.min(10, fitScore + 0.5);
    }
  }

  const mainAngle = detected[0]
    ? { nostalgia: 'Nostalgia', urgencia: 'Urgência', transformacao: 'Transformação', familia: 'Família/Emoção', prova_social: 'Prova Social', oferta: 'Oferta Irresistível' }[detected[0]]
    : 'Direto ao Produto';

  return {
    fitScore: Math.round(fitScore),
    fitReason: `Análise automática — ${detected.length} gatilhos identificados: ${detected.join(', ') || 'nenhum claro'}`,
    salesAngle: mainAngle,
    angleExplanation: `O anúncio utiliza gatilhos de ${detected.join(' e ') || 'produto/serviço direto'}. Análise baseada em padrões de copy — adicione ANTHROPIC_API_KEY para análise detalhada.`,
    adaptationTip: 'Configure ANTHROPIC_API_KEY no .env para obter sugestões personalizadas.',
    emotionalTriggers: detected.slice(0, 3).map(t => t.charAt(0).toUpperCase() + t.slice(1)),
    copyStructure: ad.headline ? `Headline: "${ad.headline.slice(0, 60)}..."` : 'Sem headline identificado',
  };
}

// ──────────────────────────────────────────────
// Entry point
// ──────────────────────────────────────────────
async function runAnalyzer(rawAds) {
  let ads = rawAds;

  if (!ads) {
    const rawPath = path.join(__dirname, '..', 'output', 'raw_ads.json');
    if (!fs.existsSync(rawPath)) throw new Error('raw_ads.json não encontrado. Rode o scraper primeiro.');
    ads = JSON.parse(fs.readFileSync(rawPath, 'utf-8'));
  }

  console.log(`\n📊  Total de anúncios recebidos: ${ads.length}`);
  console.log('🔬  Filtrando os 30 mais antigos/validados...\n');

  const top30 = filterTop30(ads);
  console.log(`✅  Top 30 selecionados. Datas: ${top30[0]?.startDate || 'N/A'} → ${top30[top30.length - 1]?.startDate || 'N/A'}\n`);

  let analyzed;
  if (process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.startsWith('sk-ant')) {
    analyzed = await analyzeWithClaude(top30);
  } else {
    console.log('⚠  ANTHROPIC_API_KEY não configurado — usando análise baseada em regras.\n');
    analyzed = top30.map(ad => ({ ...ad, analysis: ruleBasedAnalysis(ad) }));
  }

  const outputPath = path.join(__dirname, '..', 'output', 'analyzed_ads.json');
  fs.writeFileSync(outputPath, JSON.stringify(analyzed, null, 2), 'utf-8');
  console.log(`\n💾  Análise salva em: output/analyzed_ads.json\n`);

  return analyzed;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

module.exports = { runAnalyzer, filterTop30, ruleBasedAnalysis };
