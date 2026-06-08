'use strict';

const { ApifyClient } = require('apify-client');
const fs = require('fs');
const path = require('path');

const ACTOR_ID = 'curious_coder/facebook-ads-library-scraper';

// Palavras-chave estratégicas por idioma — foco em restauração de fotos, nostalgia, memória
const KEYWORD_BATCHES = [
  // PT-BR
  { query: 'restaurar foto antiga', country: 'BR' },
  { query: 'restauração de fotos antigas', country: 'BR' },
  { query: 'colorizar foto preto e branco', country: 'BR' },
  { query: 'reviver memórias fotos', country: 'BR' },
  { query: 'foto antiga restaurada IA', country: 'BR' },
  // EN — EUA
  { query: 'photo restoration service', country: 'US' },
  { query: 'restore old photos', country: 'US' },
  { query: 'old photo colorization', country: 'US' },
  { query: 'family photo restoration', country: 'US' },
  { query: 'memorial photo repair', country: 'US' },
  // ES — LATAM (México como proxy)
  { query: 'restauración de fotos antiguas', country: 'MX' },
  { query: 'restaurar fotos viejas', country: 'MX' },
  { query: 'colorizar fotos antiguas', country: 'AR' },
  { query: 'revivir fotos antiguas recuerdos', country: 'CO' },
  { query: 'fotos antiguas mejoradas IA', country: 'MX' },
];

// Máx de anúncios por batch para atingir ~100 no total
const ADS_PER_BATCH = 8;

async function runScraper() {
  const client = new ApifyClient({ token: process.env.APIFY_API_KEY });
  const allAds = [];
  const seen = new Set();

  console.log(`\n🔍  Iniciando scraping de ${KEYWORD_BATCHES.length} combinações de palavras-chave...\n`);

  for (const batch of KEYWORD_BATCHES) {
    console.log(`  → "${batch.query}" [${batch.country}]`);
    try {
      const input = {
        searchTerms: [batch.query],
        country: batch.country,
        adType: 'ALL',
        maxResults: ADS_PER_BATCH,
      };

      const run = await client.actor(ACTOR_ID).call(input, { waitSecs: 120 });
      const { items } = await client.dataset(run.defaultDatasetId).listItems({ limit: ADS_PER_BATCH });

      let newCount = 0;
      for (const item of items) {
        const uid = item.adArchiveID || item.ad_archive_id || item.id || JSON.stringify(item).slice(0, 80);
        if (!seen.has(uid)) {
          seen.add(uid);
          allAds.push(normalizeAd(item));
          newCount++;
        }
      }
      console.log(`     ✓ ${newCount} novos anúncios (total: ${allAds.length})`);

      if (allAds.length >= 100) break;

      // Pausa gentil para não bater rate-limit
      await sleep(2000);
    } catch (err) {
      console.warn(`     ⚠  Falha no batch "${batch.query}": ${err.message}`);
    }
  }

  const finalAds = allAds.slice(0, 100);
  console.log(`\n✅  Scraping concluído. Total de anúncios únicos: ${finalAds.length}\n`);

  const outputPath = path.join(__dirname, '..', 'output', 'raw_ads.json');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(finalAds, null, 2), 'utf-8');
  console.log(`💾  Dados brutos salvos em: output/raw_ads.json\n`);

  return finalAds;
}

function normalizeAd(raw) {
  // Normaliza diferentes formatos que o actor pode retornar
  const startDate = raw.startDate || raw.start_date || raw.adDeliveryStartTime || raw.ad_delivery_start_time || null;
  const endDate = raw.endDate || raw.end_date || raw.adDeliveryStopTime || raw.ad_delivery_stop_time || null;

  const snapshot = raw.snapshot || raw.adSnapshot || {};
  const cards = snapshot.cards || [];
  const videos = snapshot.videos || [];
  const images = snapshot.images || [];

  // Extrai todas as cópias disponíveis
  const bodyText = (
    raw.adCreativeBody ||
    raw.ad_creative_bodies?.[0] ||
    snapshot.body?.markup?.['__html'] ||
    snapshot.body_translations?.en ||
    cards[0]?.body ||
    ''
  ).replace(/<[^>]+>/g, '').trim();

  const headline = (
    raw.adCreativeLinkTitle ||
    snapshot.title ||
    cards[0]?.title ||
    ''
  ).trim();

  const description = (
    raw.adCreativeLinkDescription ||
    snapshot.link_description ||
    cards[0]?.description ||
    ''
  ).trim();

  // Extrai URL de mídia (imagem ou vídeo)
  const imageUrl =
    snapshot.images?.[0]?.original_image_url ||
    snapshot.images?.[0]?.resized_image_url ||
    raw.imageUrl ||
    images[0]?.original_image_url ||
    cards[0]?.original_image_url ||
    null;

  const videoUrl =
    snapshot.videos?.[0]?.video_hd_url ||
    snapshot.videos?.[0]?.video_sd_url ||
    snapshot.video_hd_url ||
    raw.videoUrl ||
    videos[0]?.video_sd_url ||
    null;

  const thumbnailUrl =
    snapshot.videos?.[0]?.video_preview_image_url ||
    videos[0]?.video_preview_image_url ||
    imageUrl ||
    null;

  return {
    id: raw.adArchiveID || raw.ad_archive_id || raw.id || null,
    pageName: raw.pageName || raw.page_name || raw.advertiserName || 'Desconhecido',
    pageId: raw.pageID || raw.page_id || null,
    startDate,
    endDate,
    isActive: !endDate,
    country: raw.publisherPlatform || raw.delivery_by_region?.[0]?.region || 'N/A',
    bodyText,
    headline,
    description,
    cta: raw.adCreativeLinkCaption || snapshot.cta_text || '',
    imageUrl,
    videoUrl,
    thumbnailUrl,
    impressionsLow: raw.impressionsLowerBound || raw.impressions?.lower_bound || null,
    impressionsHigh: raw.impressionsUpperBound || raw.impressions?.upper_bound || null,
    currency: raw.currency || 'BRL',
    spendLow: raw.spendLowerBound || raw.spend?.lower_bound || null,
    spendHigh: raw.spendUpperBound || raw.spend?.upper_bound || null,
    platforms: raw.publisherPlatform || [],
    raw,
  };
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

module.exports = { runScraper };
