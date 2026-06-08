#!/usr/bin/env node
'use strict';

require('dotenv').config();

const { runScraper } = require('./src/scraper');
const { runAnalyzer } = require('./src/analyzer');
const { runReportGenerator } = require('./src/report');
const path = require('path');
const fs = require('fs');

const args = process.argv.slice(2);
const onlyScrape = args.includes('--only-scrape');
const onlyAnalyze = args.includes('--only-analyze');
const onlyReport = args.includes('--only-report');
const runAll = !onlyScrape && !onlyAnalyze && !onlyReport;

const outputDir = path.join(__dirname, 'output');
fs.mkdirSync(outputDir, { recursive: true });

async function main() {
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║   🔍  Motor de Inteligência Competitiva        ║');
  console.log('║   Facebook Ads Library — Restauração de Fotos  ║');
  console.log('╚════════════════════════════════════════════════╝\n');

  if (!process.env.APIFY_API_KEY) {
    console.error('❌  APIFY_API_KEY não encontrado no .env\n');
    process.exit(1);
  }

  let rawAds = null;
  let analyzedAds = null;

  try {
    // ── ETAPA 1: Scraping ──────────────────────────────
    if (runAll || onlyScrape) {
      console.log('═══ ETAPA 1: Scraping ═══════════════════════════\n');
      rawAds = await runScraper();
    }

    if (onlyScrape) {
      console.log('✅  Scraping concluído. Use --only-analyze para o próximo passo.\n');
      return;
    }

    // ── ETAPA 2: Curadoria & Análise ──────────────────
    if (runAll || onlyAnalyze) {
      console.log('═══ ETAPA 2: Curadoria & Análise com IA ════════\n');
      analyzedAds = await runAnalyzer(rawAds);
    }

    if (onlyAnalyze) {
      console.log('✅  Análise concluída. Use --only-report para gerar o dashboard.\n');
      return;
    }

    // ── ETAPA 3: Dashboard ────────────────────────────
    if (runAll || onlyReport) {
      console.log('═══ ETAPA 3: Gerando Dashboard ══════════════════\n');
      const reportPath = await runReportGenerator(analyzedAds);

      console.log('╔════════════════════════════════════════════════╗');
      console.log('║   ✅  CONCLUÍDO!                                ║');
      console.log('╚════════════════════════════════════════════════╝\n');
      console.log('📁  Arquivos gerados:');
      console.log(`   • output/raw_ads.json      → dados brutos dos 100 anúncios`);
      console.log(`   • output/analyzed_ads.json → top 30 com análise da IA`);
      console.log(`   • output/report.html        → dashboard visual premium\n`);
      console.log(`🌐  Abra no navegador: file://${path.resolve(reportPath)}\n`);

      // Tenta abrir automaticamente
      try {
        const open = require('open');
        await open(reportPath);
        console.log('   (Abrindo dashboard automaticamente...)\n');
      } catch (_) {}
    }

  } catch (err) {
    console.error('\n❌  Erro durante a execução:', err.message);
    if (process.env.DEBUG) console.error(err.stack);
    process.exit(1);
  }
}

main();
