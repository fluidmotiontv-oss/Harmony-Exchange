import { DataAsset, DataDictionaryItem } from './types';

export interface DeploymentPackage {
  manifest: {
    datasetId: string;
    title: string;
    category: string;
    schemaVersion: string;
    license: string;
    format: string;
    checksumSha256: string;
    provider: string;
    timestamp: string;
    environment: 'production' | 'staging' | 'edge-node';
    recordCountGenerated: number;
    totalDatasetSize: string;
    privacyEpsilon?: string;
    citation?: string;
  };
  zeroKnowledgeAttestation: {
    circuit: string;
    provingSystem: string;
    snarkConstraints: number;
    verificationKeyHash: string;
    merkleRootHash: string;
    accuracyScore: string;
    encryptionAlgorithm: string;
    verificationStatus: 'verified-sound';
    proofWitnessId: string;
  };
  dataDictionary: DataDictionaryItem[];
  apiIntegration: {
    restEndpoint: string;
    streamingEndpoint: string;
    grpcHost: string;
    authHeaderPattern: string;
  };
  records: Record<string, any>[];
}

// Deterministic Pseudo-Random Number Generator to ensure consistent, realistic reproducible data
function pseudoRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Generate realistic deployment records for any dataset
export function generateDeploymentRecords(asset: DataAsset, count: number = 30): Record<string, any>[] {
  const seed = asset.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 100);
  const rand = pseudoRandom(seed);

  const records: Record<string, any>[] = [];

  for (let i = 0; i < count; i++) {
    const r = rand();
    const r2 = rand();
    const r3 = rand();
    const r4 = rand();

    switch (asset.id) {
      case 'asset-7': { // Soil Microbiome & Organic Carbon
        const crops = [
          'Clover / Winter Rye / Heirloom Emmer',
          'Crimson Clover / Buckwheat / Squash',
          'Alfalfa / Daikon Radish / Sunflowers',
          'Hairy Vetch / Oats / Ancient Einkorn',
          'Phacelia / Sudangrass / Field Peas',
          'Winter Wheat / Crimson Clover / Radish'
        ];
        const som = +(5.2 + r * 2.8).toFixed(2);
        records.push({
          plot_id: `ORG-PLOT-${400 + i}`,
          crop_rotation: crops[i % crops.length],
          soil_organic_matter_pct: som,
          mycorrhizal_hyphae_m_g: +(130 + r2 * 50).toFixed(1),
          fungal_bacterial_ratio: +(2.0 + r3 * 0.9).toFixed(2),
          active_carbon_ppm: Math.round(750 + r4 * 220),
          nitrogen_mineralization_kg_ha: +(42.5 + r * 18.0).toFixed(1),
          soil_ph: +(6.4 + r2 * 0.7).toFixed(2),
          synthetic_chemical_residue: '0.00 ppm (Clean)'
        });
        break;
      }

      case 'asset-14': { // Heirloom Seed Phenomics
        const varieties = [
          { name: 'HEIR-MAIZE-HopBlue', guild: 'Three Sisters (Squash + Climbing Bean)' },
          { name: 'HEIR-BEAN-Tarasca', guild: 'Three Sisters (Squash + Climbing Bean)' },
          { name: 'HEIR-TOM-CherokeePurp', guild: 'Basil + Marigold + Borage guild' },
          { name: 'HEIR-SQUASH-Waltham', guild: 'Three Sisters (Squash + Climbing Bean)' },
          { name: 'HEIR-PEPPER-Chimayo', guild: 'Cilantro + Allium guild' },
          { name: 'HEIR-KALE-LacinatoHeir', guild: 'Nasturtium + Mint guild' }
        ];
        const v = varieties[i % varieties.length];
        records.push({
          variety_id: `${v.name}-${101 + i}`,
          companion_guild: v.guild,
          drought_tolerance_index: +(8.4 + r * 1.5).toFixed(1),
          brix_sugar_content: +(11.0 + r2 * 5.2).toFixed(1),
          anthocyanin_antioxidant_mg_100g: +(170 + r3 * 160).toFixed(1),
          natural_borer_damage_pct: +(0.3 + r4 * 1.1).toFixed(2),
          germination_rate_pct: +(94.0 + r * 5.5).toFixed(1),
          non_gmo_organic: true
        });
        break;
      }

      case 'asset-8': { // Distributed Solar Microgrids
        const nodes = ['SOLAR-GRID-801', 'SOLAR-GRID-802', 'SOLAR-GRID-803', 'SOLAR-GRID-804', 'SOLAR-GRID-805'];
        const node = nodes[i % nodes.length];
        const solarKw = +(130 + r * 80).toFixed(1);
        const p2p = +(solarKw * (0.35 + r2 * 0.25)).toFixed(1);
        records.push({
          epoch_tick: 1719000000 + i * 300,
          timestamp: new Date(1719000000000 + i * 300000).toISOString(),
          microgrid_node: `${node}`,
          solar_gen_kw: solarKw,
          battery_soc_pct: +(85 + r3 * 14.5).toFixed(1),
          p2p_energy_routed_kwh: p2p,
          curtailment_prevented_kwh: +(10 + r4 * 12).toFixed(1),
          frequency_hz: +(59.98 + r * 0.04).toFixed(3),
          carbon_offset_kg_co2: +(solarKw * 0.65).toFixed(1)
        });
        break;
      }

      case 'asset-1': { // Global Weather Patterns
        const stations = ['SENS-0480', 'SENS-0481', 'SENS-0482', 'SENS-0483', 'SENS-0484'];
        records.push({
          timestamp: new Date(1736841600000 + i * 3600000).toISOString(),
          station_id: stations[i % stations.length],
          latitude: +(37.77 + r * 0.05).toFixed(4),
          longitude: +(-122.42 + r2 * 0.05).toFixed(4),
          temp_c: +(13.5 + r3 * 6.5).toFixed(1),
          humidity_pct: +(62 + r4 * 22).toFixed(1),
          barometric_hpa: +(1012.0 + r * 3.5).toFixed(2),
          wind_speed_mps: +(3.8 + r2 * 4.2).toFixed(1),
          solar_irradiance_w_m2: Math.round(350 + r3 * 500),
          zk_integrity_flag: true
        });
        break;
      }

      case 'asset-9': { // Gut Microbiome & Longevity
        records.push({
          cohort_id: `GUT-LONGEV-${100 + i}`,
          shannon_diversity_index: +(4.5 + r * 0.8).toFixed(2),
          akkermansia_muciniphila_pct: +(3.5 + r2 * 3.0).toFixed(1),
          faecalibacterium_prausnitzii_pct: +(12.0 + r3 * 4.5).toFixed(1),
          butyrate_scfa_mmol_kg: +(75 + r4 * 28).toFixed(1),
          hs_crp_inflammation_mg_l: +(0.18 + r * 0.32).toFixed(2),
          polyphenol_intake_mg_day: Math.round(1050 + r2 * 500),
          biological_age_delta_yrs: +(-3.5 - r3 * 4.5).toFixed(1)
        });
        break;
      }

      case 'asset-15': { // Epigenetic Aging Clocks
        const age = Math.round(40 + r * 25);
        records.push({
          participant_code: `EPIG-LONGEV-${200 + i}`,
          chronological_age: age,
          grimage_delta_yrs: +(-4.5 - r2 * 5.0).toFixed(1),
          dnam_phenoage_yrs: +(age - 3.8 - r2 * 3.5).toFixed(1),
          deep_sleep_min_night: Math.round(95 + r3 * 45),
          rmssd_hrv_ms: +(55 + r4 * 35).toFixed(1),
          fasting_glucose_mg_dl: Math.round(76 + r * 18),
          cellular_senescence_rfu: +(0.8 + r2 * 0.7).toFixed(2)
        });
        break;
      }

      case 'asset-10': { // Precision Aeroponics
        const crops = ['Heirloom Lacinato Kale', 'Genovese Sacred Basil', 'Wasabi Microgreens', 'Japanese Shiso', 'Alpine Wild Strawberry'];
        records.push({
          timestamp: new Date(1737000000000 + i * 60000).toISOString(),
          bay_id: `AERO-TOWER-${10 + (i % 8)}`,
          crop_cultivar: crops[i % crops.length],
          par_ppfd_umol_m2_s: Math.round(360 + r * 70),
          root_mist_sec: Math.round(22 + r2 * 10),
          water_recovery_pct: +(98.2 + r3 * 0.7).toFixed(1),
          ph_balance: +(6.15 + r4 * 0.22).toFixed(2),
          electrical_conductivity_ec: +(1.4 + r * 0.4).toFixed(2),
          daily_biomass_gain_pct: +(14.0 + r2 * 3.5).toFixed(1)
        });
        break;
      }

      case 'asset-11': { // Mycelium Bio-Composites
        const strains = ['Ganoderma sessile', 'Pleurotus ostreatus', 'Trametes versicolor', 'Fomes fomentarius'];
        const substrates = [
          'Organic Industrial Hemp Hurds',
          'Flax Shives + Oat Husks',
          'Non-GMO Cottonseed Hulls',
          'Upcycled Brewer Spent Grain'
        ];
        records.push({
          sample_code: `MYCO-COMP-${100 + i}`,
          fungal_strain: strains[i % strains.length],
          agricultural_substrate: substrates[i % substrates.length],
          compressive_yield_kpa: +(380 + r * 95).toFixed(1),
          flexural_modulus_mpa: +(18.5 + r2 * 7.2).toFixed(1),
          thermal_k_w_mk: +(0.034 + r3 * 0.009).toFixed(3),
          soil_compost_t90_days: Math.round(32 + r4 * 20),
          embodied_co2_kg_kg: +(-0.72 - r * 0.28).toFixed(2),
          voc_emission_g_l: 0.00
        });
        break;
      }

      case 'asset-12': { // Biophilic Urban Canopy
        records.push({
          station_id: `CANOPY-NODE-${101 + (i % 6)}`,
          tree_crown_density_pct: +(65 + r * 22).toFixed(1),
          microclimate_cooling_delta_c: +(-3.2 - r2 * 2.2).toFixed(1),
          pm2_5_ug_m3: +(2.5 + r3 * 2.4).toFixed(1),
          pm0_5_ug_m3: +(0.8 + r4 * 0.9).toFixed(1),
          total_voc_ppb: +(10.5 + r * 9.5).toFixed(1),
          biophony_sound_ratio: +(0.85 + r2 * 0.12).toFixed(2),
          negative_air_ions_cm3: Math.round(2200 + r3 * 1100)
        });
        break;
      }

      case 'asset-13': { // Ocean Kelp & Blue Carbon
        records.push({
          buoy_id: `PACIFIC-KELP-${String(1 + (i % 12)).padStart(2, '0')}`,
          depth_m: +(10 + r * 15).toFixed(1),
          sea_temp_c: +(12.2 + r2 * 1.8).toFixed(1),
          ph_alkalinity_index: +(8.21 + r3 * 0.12).toFixed(2),
          dic_carbon_drawdown_umol_kg: +(210 + r4 * 32).toFixed(1),
          daily_growth_rate_cm: +(26 + r * 8).toFixed(1),
          pelagic_species_richness: Math.round(38 + r2 * 18),
          dissolved_oxygen_saturation_pct: +(104 + r3 * 5).toFixed(1)
        });
        break;
      }

      case 'asset-16': { // Aquifer Hydrogeology
        records.push({
          basin_well_id: `AQUIFER-MON-${String(1 + (i % 16)).padStart(2, '0')}`,
          water_table_depth_m: +(13.5 + r * 6.5).toFixed(1),
          recharge_flux_mm_day: +(6.8 + r2 * 2.8).toFixed(1),
          nitrate_ppm: +(0.6 + r3 * 0.6).toFixed(1),
          dissolved_oxygen_mg_l: +(7.8 + r4 * 1.2).toFixed(1),
          riparian_filtration_eff_pct: +(91.5 + r * 4.8).toFixed(1),
          chemical_pollutants_detected: false,
          turbidity_ntu: +(0.2 + r2 * 0.3).toFixed(2)
        });
        break;
      }

      case 'asset-4': { // Genomic Sequence Metadata
        const chrs = ['chr1', 'chr7', 'chr11', 'chr13', 'chr17', 'chr22', 'chrX'];
        const refAlts = [
          { ref: 'C', alt: 'T' },
          { ref: 'A', alt: 'G' },
          { ref: 'G', alt: 'A' },
          { ref: 'T', alt: 'C' },
          { ref: 'TTG', alt: '-' }
        ];
        const clins = ['Benign', 'Likely Benign', 'VUS', 'Polymorphic', 'Protective'];
        const ra = refAlts[i % refAlts.length];
        records.push({
          cohort_id: `SYN-COHORT-${String(i + 1).padStart(3, '0')}`,
          chromosome: chrs[i % chrs.length],
          locus_bp: Math.round(10000000 + r * 150000000),
          reference_allele: ra.ref,
          variant_allele: ra.alt,
          allele_freq_pop: +(0.0001 + r2 * 0.15).toFixed(5),
          clinical_significance: clins[i % clins.length],
          read_depth_coverage: Math.round(45 + r3 * 50),
          homozygous_genotype_count: Math.round(r4 * 20)
        });
        break;
      }

      case 'asset-2': { // Decentralized Identity Models
        const layers = [
          'input_projection_dense',
          'zk_sparse_encoder_0',
          'zk_sparse_encoder_1',
          'sybil_feature_mixer',
          'biometric_vector_quantizer',
          'zk_hash_commitment_head'
        ];
        const layer = layers[i % layers.length];
        records.push({
          layer_name: `${layer}_${Math.floor(i / layers.length)}`,
          shape: [512 >> (i % 3), 256 >> (i % 3)],
          quantization: i % 2 === 0 ? 'INT8' : 'FP16',
          sparsity_ratio: +(0.35 + r * 0.25).toFixed(2),
          activation: 'GELU',
          parameter_count: Math.round(16384 + r2 * 65536),
          zk_hash_commitment: `0x${Array.from({ length: 16 }, () => Math.floor(rand() * 16).toString(16)).join('')}`
        });
        break;
      }

      case 'asset-5': { // Autonomous Vehicle Sensor Logs
        const conditions = ['Clear Day', 'Heavy Rain + Fog', 'Low-Light Dusk', 'Snow Dusting', 'Dense Urban Mixed'];
        records.push({
          frame_id: `LIDAR-FRM-${9200 + i}`,
          timestamp_utc: new Date(1736500000000 + i * 100).toISOString(),
          ego_speed_kmh: +(52.0 + r * 22.0).toFixed(1),
          weather_condition: conditions[i % conditions.length],
          detected_objects: Math.round(8 + r2 * 14),
          lidar_point_density: `${Math.round(220 + r3 * 40)} pts/m²`,
          collision_risk_score: +(0.02 + r4 * 0.08).toFixed(3),
          steering_angle_rad: +(-0.04 + r * 0.08).toFixed(3)
        });
        break;
      }

      case 'asset-6': { // Quantum Entanglement Readouts
        records.push({
          shot_seq: 1048576 + i,
          circuit_depth: 48 + (i % 4) * 16,
          active_qubits: 128,
          bell_state_fidelity: +(0.9940 + r * 0.0055).toFixed(4),
          t1_relaxation_us: +(138.0 + r2 * 8.0).toFixed(1),
          t2_dephasing_us: +(114.0 + r3 * 7.5).toFixed(1),
          readout_error_pct: +(0.12 + r4 * 0.08).toFixed(3),
          cryo_temperature_mk: +(14.8 + r * 0.6).toFixed(2)
        });
        break;
      }

      case 'asset-3': { // DeFi Liquidity Pool Analytics
        const pairs = ['ETH/USDC (0.05%)', 'Curve_TriCrypto (USDT/WBTC/WETH)', 'Balancer_v2 (wstETH/ETH 80/20)', 'SOL/USDC (0.30%)'];
        records.push({
          block_number: 21849100 + i * 2,
          dex: i % 2 === 0 ? 'Uniswap_v3' : 'Curve_Finance',
          pool_pair: pairs[i % pairs.length],
          swap_direction: i % 2 === 0 ? 'buy_base' : 'sell_base',
          amount_usd: +(45000 + r * 220000).toFixed(2),
          price_impact_bps: +(0.8 + r2 * 3.4).toFixed(1),
          mev_bundle_detected: r3 > 0.75,
          gas_priority_fee_gwei: +(12.0 + r4 * 18.0).toFixed(1)
        });
        break;
      }

      default: {
        records.push({
          record_index: i + 1,
          id: `REC-${1000 + i}`,
          timestamp: new Date(Date.now() - (count - i) * 60000).toISOString(),
          telemetry_value: +(100 + r * 50).toFixed(2),
          status: 'verified'
        });
      }
    }
  }

  return records;
}

// Build the full deployment manifest and package
export function buildDeploymentPackage(asset: DataAsset, recordCount: number = 30): DeploymentPackage {
  const records = generateDeploymentRecords(asset, recordCount);

  return {
    manifest: {
      datasetId: asset.id,
      title: asset.title,
      category: asset.category,
      schemaVersion: asset.schemaVersion || 'v2.5.0-prod',
      license: asset.license || 'Open Data Commons Open Database License (ODbL) v1.0',
      format: asset.format || 'Parquet / JSON-L / CSV',
      checksumSha256: asset.checksumSha256 || '0x' + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
      provider: asset.provider,
      timestamp: new Date().toISOString(),
      environment: 'production',
      recordCountGenerated: records.length,
      totalDatasetSize: asset.size,
      privacyEpsilon: asset.privacyEpsilon,
      citation: asset.citation
    },
    zeroKnowledgeAttestation: {
      circuit: asset.zkProofSummary?.circuit || 'Groth16 Verifier BN254',
      provingSystem: asset.zkProofSummary?.circuit?.includes('Plonk') ? 'PLONK / KZG' : asset.zkProofSummary?.circuit?.includes('STARK') ? 'STARK' : 'Groth16 / BN254',
      snarkConstraints: asset.zkProofSummary?.constraints || 250000,
      verificationKeyHash: asset.zkProofSummary?.verificationKeyHash || '0x9920a...3312c',
      merkleRootHash: asset.zkProofSummary?.merkleRootHash || '0x148ba...ef881',
      accuracyScore: asset.zkProofSummary?.accuracyScore || '99.98%',
      encryptionAlgorithm: asset.zkProofSummary?.encryptionAlgorithm || 'ChaCha20-Poly1305',
      verificationStatus: 'verified-sound',
      proofWitnessId: `zk-witness-${asset.id}-${Date.now()}`
    },
    dataDictionary: asset.dataDictionary || [],
    apiIntegration: {
      restEndpoint: asset.apiEndpoint || `https://api.harmonyexchange.io/v2/datasets/${asset.id}`,
      streamingEndpoint: `wss://stream.harmonyexchange.io/v2/${asset.id}/feed`,
      grpcHost: `grpc.harmonyexchange.io:443/${asset.id}`,
      authHeaderPattern: 'Authorization: Bearer <hmx_lease_token>'
    },
    records
  };
}

// Convert JSON array of records to formatted CSV string
export function convertRecordsToCsv(records: Record<string, any>[]): string {
  if (!records || records.length === 0) return '';
  const headers = Object.keys(records[0]);
  const csvRows: string[] = [headers.join(',')];

  for (const row of records) {
    const values = headers.map(header => {
      const val = row[header];
      if (val === null || val === undefined) return '';
      if (typeof val === 'object') {
        return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
      }
      const stringVal = String(val);
      if (stringVal.includes(',') || stringVal.includes('"') || stringVal.includes('\n')) {
        return `"${stringVal.replace(/"/g, '""')}"`;
      }
      return stringVal;
    });
    csvRows.push(values.join(','));
  }

  return csvRows.join('\n');
}

// Trigger file download in browser
export function triggerDownload(content: string, filename: string, mimeType: string = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Generate code snippet for interacting with this deployed dataset
export function generateDeploymentCodeSnippets(asset: DataAsset): Record<string, string> {
  const endpoint = asset.apiEndpoint || `https://api.harmonyexchange.io/v2/datasets/${asset.id}`;

  const python = `# Python (Pandas / DuckDB / Requests)
import requests
import pandas as pd
import json

# Authenticate with your Harmony Exchange cryptographic token
HMX_API_KEY = "hmx_live_sec_XXXXXXXXXXXXXXXX"
ENDPOINT = "${endpoint}"

headers = {
    "Authorization": f"Bearer {HMX_API_KEY}",
    "Accept": "application/json"
}

# Fetch production deployment batch
response = requests.get(f"{ENDPOINT}/records?limit=500", headers=headers)
data = response.json()

# Load into Pandas DataFrame
df = pd.DataFrame(data["records"])
print(f"Loaded {len(df)} records from ${asset.title}")
print(df.head())
`;

  const nodeJs = `// Node.js / TypeScript (Fetch & ZK Validation)
import { verifyZkProof } from '@harmony-exchange/zk-sdk';

const HMX_TOKEN = process.env.HMX_TOKEN;
const ENDPOINT = '${endpoint}';

async function fetchAndVerify() {
  const response = await fetch(ENDPOINT + '/deploy-bundle', {
    headers: { 'Authorization': \`Bearer \${HMX_TOKEN}\` }
  });
  const bundle = await response.json();

  // Validate Zero-Knowledge SNARK attestation locally
  const isValid = await verifyZkProof({
    circuit: bundle.zeroKnowledgeAttestation.circuit,
    merkleRoot: bundle.zeroKnowledgeAttestation.merkleRootHash,
    verificationKey: bundle.zeroKnowledgeAttestation.verificationKeyHash
  });

  if (!isValid) throw new Error("Cryptographic verification failed!");
  console.log("Verified sound dataset:", bundle.manifest.title);
  return bundle.records;
}

fetchAndVerify();
`;

  const curl = `# cURL Terminal Download
curl -X GET "${endpoint}/export?format=csv" \\
  -H "Authorization: Bearer <YOUR_HMX_SESSION_KEY>" \\
  -H "Accept: text/csv" \\
  -o "${asset.id}-deployment-data.csv"
`;

  const duckDb = `-- DuckDB Direct Query
INSTALL httpfs;
LOAD httpfs;

SET s3_endpoint='data.harmonyexchange.io';
CREATE OR REPLACE TABLE ${asset.id.replace(/-/g, '_')} AS
SELECT * FROM read_parquet('${endpoint}/live.parquet');

SELECT * FROM ${asset.id.replace(/-/g, '_')} LIMIT 10;
`;

  return {
    python,
    typescript: nodeJs,
    curl,
    duckDb
  };
}
