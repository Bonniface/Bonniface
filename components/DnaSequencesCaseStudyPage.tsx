import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Dna,
  ExternalLink,
  FileCode2,
  FlaskConical,
  GitBranch,
  Layers,
  Sparkles,
  Sprout,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';

interface DnaSequencesCaseStudyPageProps {
  onBack: () => void;
}

interface NotebookBlockProps {
  step: string;
  title: string;
  explanation: string;
  code: string;
  output?: string;
  note?: string;
}

const SAMPLE_RECORDS = [
  {
    id: 'ID_3uVXob',
    chromosome: 'Chromosome06',
    region: '23466002-23467001',
    target: 1,
    preview: 'AAATCTTATTAATATATCTATATATAAATTTTTTAATATATTATAT',
    middle200: 'ATATATTTTAAATAAATTTATAATATTAAATATTTATATAAATTTAA',
    gcRatio: '16%',
  },
  {
    id: 'ID_ViisQV',
    chromosome: 'Chromosome16',
    region: '27234572-27235571',
    target: 0,
    preview: 'GCGTCCTCTCACCAGCAGACAAGAATATAAAGATTGAACAACCAAA',
    middle200: 'GCAGCAGGACTTCCTCGACAAGAATATAAAGATTGAACAACCAAAGC',
    gcRatio: '44%',
  },
  {
    id: 'ID_4HQWG5',
    chromosome: 'Chromosome11',
    region: '24316102-24317101',
    target: 1,
    preview: 'TTCACCGAAAGCTTAGAGTAAGGAAAAAAAAAGGAACATTAAAATT',
    middle200: 'GAAAGGAAAAAAAAAGGAACATTAAAATTTATATAATTTAAAGGATT',
    gcRatio: '27%',
  },
  {
    id: 'ID_E64KC4',
    chromosome: 'Chromosome05',
    region: '25321688-25322687',
    target: 1,
    preview: 'AACCCTTATCAGAAAAGTCTTTATGGTATTCAACGGAGGCAAACAA',
    middle200: 'GTCTTTATGGTATTCAACGGAGGCAAACAAGTTTTATAAATTAAACC',
    gcRatio: '33%',
  },
  {
    id: 'ID_3BPJGs',
    chromosome: 'Chromosome01',
    region: '9570952-9571951',
    target: 1,
    preview: 'TTGTGAGGAATGAGATACACATACCCCTTTTAGATTATGAAATGTC',
    middle200: 'CATACCCCTTTTAGATTATGAAATGTCAAATTTTTAATTAAATCGAT',
    gcRatio: '31%',
  },
];

const CHROMOSOME_DATA = [
  { chromosome: 'Chr01', negative: 648, positive: 620, total: 1268 },
  { chromosome: 'Chr05', negative: 752, positive: 718, total: 1470 },
  { chromosome: 'Chr06', negative: 548, positive: 530, total: 1078 },
  { chromosome: 'Chr07', negative: 452, positive: 432, total: 884 },
  { chromosome: 'Chr08', negative: 615, positive: 590, total: 1205 },
  { chromosome: 'Chr09', negative: 630, positive: 600, total: 1230 },
  { chromosome: 'Chr11', negative: 545, positive: 527, total: 1072 },
  { chromosome: 'Chr12', negative: 568, positive: 538, total: 1106 },
  { chromosome: 'Chr13', negative: 546, positive: 519, total: 1065 },
  { chromosome: 'Chr14', negative: 512, positive: 498, total: 1010 },
  { chromosome: 'Chr16', negative: 528, positive: 514, total: 1042 },
  { chromosome: 'Chr17', negative: 417, positive: 378, total: 795 },
];

const BASE_PAIR_DATA = [
  { base: 'T (Thymine)', short: 'T', count: 4712000, share: '35.6%' },
  { base: 'A (Adenine)', short: 'A', count: 4691000, share: '35.5%' },
  { base: 'G (Guanine)', short: 'G', count: 1912000, share: '14.5%' },
  { base: 'C (Cytosine)', short: 'C', count: 1910000, share: '14.4%' },
];

const CNN_EPOCH_METRICS = [
  { epoch: 'Ep 0', trainLoss: 0.693, validLoss: 0.687, validAcc: 57.96 },
  { epoch: 'Ep 1', trainLoss: 0.681, validLoss: 0.677, validAcc: 58.92 },
  { epoch: 'Ep 2', trainLoss: 0.671, validLoss: 0.675, validAcc: 58.85 },
  { epoch: 'Ep 3', trainLoss: 0.659, validLoss: 0.678, validAcc: 56.96 },
  { epoch: 'Ep 4', trainLoss: 0.644, validLoss: 0.695, validAcc: 54.99 },
  { epoch: 'Ep 5', trainLoss: 0.630, validLoss: 0.720, validAcc: 55.16 },
  { epoch: 'Ep 6', trainLoss: 0.618, validLoss: 0.730, validAcc: 55.57 },
  { epoch: 'Ep 7', trainLoss: 0.590, validLoss: 0.744, validAcc: 54.99 },
  { epoch: 'Ep 8', trainLoss: 0.558, validLoss: 0.768, validAcc: 55.47 },
  { epoch: 'Ep 9', trainLoss: 0.507, validLoss: 0.797, validAcc: 55.13 },
];

const MODEL_BENCHMARK_DATA = [
  { model: 'Majority Class Baseline', accuracy: 50.0, fill: '#475569' },
  { model: '1D CNN (Raw A/C/G/T)', accuracy: 58.9, fill: '#06b6d4' },
  { model: 'AgroNT Embeddings + MLP', accuracy: 71.4, fill: '#10b981' },
];

// Representative PCA projection geometry illustrating the cluster separation observed in Cell 46-47
const PCA_NEGATIVE_POINTS = [
  { x: -1.8, y: 0.7 }, { x: -1.4, y: 1.1 }, { x: -1.2, y: 0.4 }, { x: -0.9, y: 0.9 },
  { x: -1.6, y: -0.2 }, { x: -1.1, y: 1.3 }, { x: -0.7, y: 0.5 }, { x: -2.0, y: 0.3 },
  { x: -1.3, y: -0.5 }, { x: -0.8, y: -0.1 }, { x: -1.5, y: 0.8 }, { x: -0.6, y: 0.2 },
  { x: -1.9, y: 1.0 }, { x: -1.0, y: 0.6 }, { x: -1.7, y: -0.3 }, { x: -0.5, y: 0.7 },
  { x: -1.2, y: -0.4 }, { x: -0.4, y: 0.1 }, { x: -1.4, y: 0.2 }, { x: -2.1, y: 0.6 },
];

const PCA_POSITIVE_POINTS = [
  { x: 1.1, y: -0.4 }, { x: 1.4, y: -0.8 }, { x: 0.8, y: -0.6 }, { x: 1.7, y: -0.2 },
  { x: 1.2, y: 0.3 }, { x: 0.9, y: -1.1 }, { x: 1.5, y: -0.5 }, { x: 1.9, y: -0.7 },
  { x: 0.6, y: -0.3 }, { x: 1.3, y: -1.0 }, { x: 1.6, y: 0.1 }, { x: 0.7, y: 0.2 },
  { x: 1.0, y: -0.7 }, { x: 2.0, y: -0.3 }, { x: 1.4, y: -0.1 }, { x: 0.5, y: -0.8 },
  { x: 1.8, y: -0.9 }, { x: 1.1, y: 0.4 }, { x: 0.9, y: -0.2 }, { x: 1.5, y: -1.2 },
];

const BASE_TO_TOKEN: Record<string, number> = { A: 0, C: 1, G: 2, T: 3 };

const CODE_CELLS = {
  imports: `import pandas as pd
import matplotlib.pyplot as plt
import numpy as np
import math
import tensorflow as tf
import jax.numpy as jnp
import jax
from jax import grad, jit, vmap
import flax.linen as nn
import optax
import tensorflow_datasets as tfds`,
  loadData: `!git clone https://github.com/Bonniface/DNA-sequences-performs-as-natural-language-processing-by-exploiting-deep-learning-algorithm
%cd DNA-sequences-performs-as-natural-language-processing-by-exploiting-deep-learning-algorithm

data_df = pd.read_csv("./dataset/Data/Train.csv")
test_df = pd.read_csv("./dataset/Data/Test.csv")
data_df.head()`,
  edaBalance: `data_df['Target'].value_counts()

# Aggregate targets across chromosomes
df_agg = data_df.groupby(['Chromosome', 'Target']).size().unstack(fill_value=0)
df_agg.plot(kind='bar', stacked=True, figsize=(10, 7))
plt.title('Distribution of targets over chromosomes for train set')
plt.xlabel('Chromosome')
plt.ylabel('Number of Samples')
plt.show()`,
  edaBasePairs: `from itertools import chain
from collections import Counter

sequences = data_df['Sequence']
bp_counts = Counter(chain.from_iterable(sequences))
bp_df = pd.DataFrame.from_dict(bp_counts, orient='index', columns=['Count'])

ax = bp_df.sort_values('Count', ascending=False).plot(kind='bar', legend=None)
ax.set_title('Base Pair Frequencies')
ax.set_xlabel('Base Pair')
ax.set_ylabel('Frequency')
ax.yaxis.set_major_formatter('{x:.0f}')
plt.show()`,
  tokenization: `vocab = ["A", "C", "G", "T"]
i2s = {i: v for i, v in enumerate(vocab)}
s2i = {v: i for i, v in enumerate(vocab)}

data_df['seq_ids'] = data_df['Sequence'].map(
    lambda x: np.asarray([s2i[z] for z in x]).astype(int)
)
test_df['seq_ids'] = test_df['Sequence'].map(
    lambda x: np.asarray([s2i[z] for z in x]).astype(int)
)`,
  chromoSplit: `from sklearn.model_selection import train_test_split

train_chromo, valid_chromo = train_test_split(
    data_df['Chromosome'].unique(), test_size=0.2, random_state=42
)

train_df = data_df[data_df['Chromosome'].isin(train_chromo)]
valid_df = data_df[data_df['Chromosome'].isin(valid_chromo)]
train_df.shape, valid_df.shape  # ((10328, 6), (2897, 6))`,
  tfDataset: `BATCH_SIZE = 128

train_ds = tf.data.Dataset.from_tensor_slices({
    "sequence": np.stack(train_df['seq_ids']),
    "target": train_df['Target']
}).shuffle(BATCH_SIZE * 10, reshuffle_each_iteration=True).batch(BATCH_SIZE)

valid_ds = tf.data.Dataset.from_tensor_slices({
    "sequence": np.stack(valid_df['seq_ids']),
    "target": valid_df['Target']
}).batch(BATCH_SIZE)

test_ds = tf.data.Dataset.from_tensor_slices({
    "sequence": np.stack(test_df['seq_ids'])
}).batch(BATCH_SIZE)

batch = next(iter(train_ds))
batch['sequence'].shape, batch['target'].shape`,
  convModel: `class ConvModel(nn.Module):
    dim: int = 128
    vocab_size: int = 4
    out_size: int = 2
    stride: int = 2
    kernel_size: int = 11
    n_filters = 64

    @nn.compact
    def __call__(self, x):
        x = nn.Embed(self.vocab_size, self.dim)(x)
        x = nn.Sequential([
            nn.Conv(self.n_filters, (self.kernel_size,), (self.stride,)),
            jax.nn.silu,
            nn.Conv(self.n_filters, (self.kernel_size,), (self.stride,)),
            jax.nn.silu,
            nn.Conv(self.n_filters, (self.kernel_size,), (self.stride,)),
            jax.nn.silu,
        ])(x)
        x = x.reshape((x.shape[0], -1))
        x = nn.Sequential([
            nn.Dense(self.dim),
            jax.nn.gelu,
            nn.Dense(self.dim),
            jax.nn.gelu,
            nn.Dense(self.out_size),
        ])(x)
        return x

model = ConvModel(dim=64)`,
  cnnTrainLoop: `LR = 1e-4
init_rng = jax.random.PRNGKey(42)
dummy_input = jnp.ones((1, batch['sequence'].shape[1])).astype(jnp.int32)
variables = model.init(init_rng, dummy_input)
params = variables["params"]
optimiser = optax.adam(LR)
opt_state = optimiser.init(params)

@jax.jit
def train_step(params, opt_state, batch):
    def loss_fn(params):
        logits = model.apply({'params': params}, batch['sequence'])
        return optax.softmax_cross_entropy_with_integer_labels(
            logits=logits, labels=batch['target']
        ).mean()
    loss, grads = jax.value_and_grad(loss_fn)(params)
    updates, opt_state = optimiser.update(grads, opt_state)
    params = optax.apply_updates(params, updates)
    return params, opt_state, loss`,
  cnnEval: `valid_preds, valid_targs = [], []
for batch in valid_ds:
    batch['sequence'] = jnp.array(batch['sequence'])
    batch['target'] = jnp.array(batch['target'])
    logits = model.apply({'params': best_params}, batch['sequence'])
    valid_preds.append(np.asarray(logits.argmax(axis=1)))
    valid_targs.append(np.asarray(batch['target']))

valid_preds = np.concatenate(valid_preds)
valid_targs = np.concatenate(valid_targs)
print(f"Validation accuracy: {(valid_preds == valid_targs).mean() * 100:.1f}%")`,
  agroLoadPca: `embeds = np.load("Train_embeddings.npy")
test_embed = np.load("Test_embeddings.npy")

# Match the exact same chromosome-level split to prevent leakage
train_embed = embeds[data_df['Chromosome'].isin(train_chromo)]
valid_embed = embeds[data_df['Chromosome'].isin(valid_chromo)]

from sklearn.decomposition import PCA
pca = PCA(n_components=2)
pca.fit(train_embed)
transform = pca.transform(valid_embed)

plt.scatter(transform[valid_df['Target'] == 0, 0], transform[valid_df['Target'] == 0, 1], alpha=0.6)
plt.scatter(transform[valid_df['Target'] == 1, 0], transform[valid_df['Target'] == 1, 1], alpha=0.6)
plt.legend(['Negative', 'Positive'])`,
  agroMlp: `BATCH_SIZE = 128
train_ds = tf.data.Dataset.from_tensor_slices({
    "sequence": train_embed, "target": train_df['Target']
}).shuffle(BATCH_SIZE * 10, reshuffle_each_iteration=True).batch(BATCH_SIZE)

valid_ds = tf.data.Dataset.from_tensor_slices({
    "sequence": valid_embed, "target": valid_df['Target']
}).batch(BATCH_SIZE)

class Model(nn.Module):
    dim: int = 128
    out_size: int = 2

    @nn.compact
    def __call__(self, x):
        return nn.Sequential([
            nn.Dense(self.dim),
            jax.nn.gelu,
            nn.Dense(self.dim),
            jax.nn.gelu,
            nn.Dense(self.out_size),
        ])(x)

model = Model(dim=64)
LR = 3e-4
# Trained for 10 epochs using best validation loss checkpoint`,
  submission: `test_preds = []
for i, batch in tqdm(enumerate(test_ds), total=len(test_ds)):
    batch['sequence'] = jnp.array(batch['sequence'])
    logits = model.apply({'params': best_params}, batch['sequence'])
    test_preds.append(np.asarray(logits.argmax(axis=1)))

test_preds = np.concatenate(test_preds)
sub_df = test_df[['ID']].copy()
sub_df['Target'] = test_preds
sub_df.to_csv('Submission.csv', index=False)`,
};

const NotebookBlock: React.FC<NotebookBlockProps> = ({
  step,
  title,
  explanation,
  code,
  output,
  note,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly in restricted iframes
    }
  };

  return (
    <div className="border border-slate-800 bg-[#0B1120] overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Explanation column */}
        <div className="lg:col-span-5 p-6 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between bg-[#0D1426]">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-cyan-400 mb-2">
              CELL {step}
            </div>
            <h4 className="text-lg font-semibold text-white mb-3">{title}</h4>
            <p className="text-sm text-slate-300 leading-relaxed">{explanation}</p>
          </div>
          {note && (
            <div className="mt-5 pt-4 border-t border-slate-800/80 text-xs font-mono text-slate-400">
              {note}
            </div>
          )}
        </div>

        {/* Code + stdout column */}
        <div className="lg:col-span-7 flex flex-col min-w-0 bg-[#070B14]">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#0A101D]">
            <span className="font-mono text-xs text-slate-400">python · notebook cell</span>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 font-mono text-xs text-slate-300 hover:text-cyan-400 transition-colors"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-4 text-xs sm:text-[13px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
            <code>{code}</code>
          </pre>
          {output && (
            <div className="border-t border-slate-800 bg-[#050810] px-4 py-3">
              <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500 mb-1.5">
                Output
              </div>
              <pre className="font-mono text-xs text-emerald-300/90 overflow-x-auto whitespace-pre-wrap">
                {output}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const DnaSequencesCaseStudyPage: React.FC<DnaSequencesCaseStudyPageProps> = ({
  onBack,
}) => {
  const [selectedRecordIdx, setSelectedRecordIdx] = useState(0);
  const [edaChartMode, setEdaChartMode] = useState<'interactive' | 'original'>('interactive');
  const [showCodeOnly, setShowCodeOnly] = useState(false);

  const activeRecord = SAMPLE_RECORDS[selectedRecordIdx];
  const tokenizedPreview = activeRecord.preview
    .slice(0, 24)
    .split('')
    .map((base) => ({ base, token: BASE_TO_TOKEN[base] ?? 0 }));

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 font-sans selection:bg-cyan-500/30">
      {/* Precision Single-Row Top Bar */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-[#07090E]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-2 text-xs sm:text-sm font-mono text-slate-300 hover:text-cyan-400 transition-colors shrink-0"
            >
              <ArrowLeft size={16} />
              <span>Portfolio</span>
            </button>
            <span className="hidden sm:inline text-slate-700">|</span>
            <span className="hidden md:inline font-mono text-xs tracking-wider uppercase text-slate-400 truncate">
              DNA SEQUENCES AS NLP · CASSAVA GENOMICS
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-mono text-slate-400">
            <button
              type="button"
              onClick={() => scrollToSection('sec-biology')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              01 Biology
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sec-eda')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              02 Dataset &amp; Split
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sec-cnn')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              03 1D CNN
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sec-agront')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              04 AgroNT
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sec-notebook')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              05 Code &amp; Analysis
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/dna-sequences-nlp.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-700 hover:border-cyan-500 text-xs font-mono text-slate-200 hover:text-cyan-300 transition-colors"
            >
              <FileCode2 size={14} />
              <span>Standalone HTML</span>
            </a>
            <a
              href="https://colab.research.google.com/github/Bonniface/DNA-sequences-performs-as-natural-language-processing-by-exploiting-deep-learning-algorithm/blob/main/StarterNotebook.ipynb"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono text-xs font-semibold transition-colors"
            >
              <span>Colab</span>
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16">
        {/* HERO SECTION */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="font-mono text-xs tracking-widest uppercase text-cyan-400">
              GENOMIC DEEP LEARNING CASE STUDY · MANIHOT ESCULENTA · JAX / FLAX
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
              Decoding DNA Sequences as Natural Language to Find Crop Gene Enhancers
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              By modeling 1,000-base-pair stretches of cassava DNA (<span className="font-mono text-cyan-300">A, C, G, T</span>)
              as sequential language tokens—first with a custom 1D Convolutional Neural Network in JAX/Flax,
              and then with InstaDeep&apos;s pre-trained <strong className="text-white">AgroNT</strong> genomic
              foundation model—we jump from a <span className="font-mono text-slate-200">50.0%</span> baseline
              to over <span className="font-mono text-emerald-400 font-semibold">70.0%</span> accuracy on
              completely unseen chromosomes.
            </p>

            {/* Unboxed Key Calibration Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-800 bg-[#0B1120]">
              <div className="p-4 border-b sm:border-b-0 border-r border-slate-800">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  TRAINING SAMPLES
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-white">13,225</span>
                  <span className="text-xs font-mono text-slate-400 ml-1.5">seq</span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-500">1,000 bp windows</div>
              </div>

              <div className="p-4 border-b sm:border-b-0 sm:border-r border-slate-800">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  SPLIT STRATEGY
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-white">9 / 3</span>
                  <span className="text-xs font-mono text-slate-400 ml-1.5">chr</span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-cyan-400">Zero sequence leakage</div>
              </div>

              <div className="p-4 border-r border-slate-800">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  1D CNN BASELINE
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-cyan-400">58.9</span>
                  <span className="text-xs font-mono text-slate-400 ml-1">%</span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-500">Peaked Epoch 1–2</div>
              </div>

              <div className="p-4">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  AGRONT + MLP
                </div>
                <div className="mt-1 flex items-baseline">
                  <span className="text-2xl font-mono font-bold tabular-nums text-emerald-400">70+</span>
                  <span className="text-xs font-mono text-slate-400 ml-1">%</span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-emerald-400/90">+20 pts vs random</div>
              </div>
            </div>
          </div>

          {/* Attached Biological Enhancer Illustration */}
          <div className="lg:col-span-5 border border-slate-800 bg-[#0B1120]">
            <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-slate-400">
                FIG 01 · TRANSCRIPTION MECHANISM
              </span>
              <span className="font-mono text-xs text-cyan-400">CHROMATIN LOOPING</span>
            </div>
            <div className="bg-white p-4">
              <img
                src="/assets/aistudio/dna_17a12268.png"
                alt="DNA Enhancer Sequence, Activator Protein, Mediator, and RNA Polymerase chromatin looping diagram"
                className="w-full h-auto object-contain mx-auto"
              />
            </div>
            <div className="p-4 border-t border-slate-800 text-xs text-slate-300 leading-relaxed space-y-2">
              <p>
                <strong className="text-white">How distant DNA acts locally:</strong> Even when an{' '}
                <span className="text-emerald-400 font-medium">Enhancer sequence</span> sits thousands of base
                pairs upstream from a gene, DNA physically bends into a loop. An{' '}
                <span className="text-emerald-300 font-medium">Activator protein</span> docks to the enhancer and
                bridges through the <span className="text-amber-300 font-medium">Mediator</span> complex onto{' '}
                <span className="text-emerald-200 font-medium">RNA polymerase</span>, switching gene transcription on.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 01: BIOLOGICAL MOTIVATION & INTERACTIVE WINDOW EXPLORER */}
        <section id="sec-biology" className="scroll-mt-20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-slate-800 pb-4 gap-3">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                01 / AGRICULTURAL &amp; BIOLOGICAL CONTEXT
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Why Cassava &amp; Why Enhancers?
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-400">
              Acheampong et al., 2021 · Yaqoob et al., 2023 · Wang et al., 2020
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-slate-800 bg-[#0B1120] p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase tracking-wider">
                <Sprout size={15} />
                <span>FOOD SECURITY ANCHOR</span>
              </div>
              <div className="text-3xl font-mono font-bold tabular-nums text-white">22% AGDP</div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Cassava (<em>Manihot esculenta</em>) generates 22% of Ghana&apos;s Agricultural GDP, supplies{' '}
                <strong className="text-white">30% of average daily calories</strong>, and reaches{' '}
                <strong className="text-white">152 kg</strong> per-capita annual consumption.
              </p>
            </div>

            <div className="border border-slate-800 bg-[#0B1120] p-5 space-y-2">
              <div className="flex items-center gap-2 text-cyan-400 font-mono text-xs uppercase tracking-wider">
                <FlaskConical size={15} />
                <span>ORPHAN CROP RESILIENCE</span>
              </div>
              <div className="text-3xl font-mono font-bold tabular-nums text-white">Drought Ready</div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Under-researched compared to maize or rice, cassava naturally survives severe drought by
                activating protective gene networks—guided by regulatory switches called{' '}
                <strong className="text-white">enhancers</strong>.
              </p>
            </div>

            <div className="border border-slate-800 bg-[#0B1120] p-5 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-mono text-xs uppercase tracking-wider">
                <Dna size={15} />
                <span>THE PREDICTION RULE</span>
              </div>
              <div className="text-3xl font-mono font-bold tabular-nums text-white">&gt;50% of 200 bp</div>
              <p className="text-sm text-slate-300 leading-relaxed">
                Each training sample is a <strong className="text-white">1,000 bp</strong> sequence. Target is{' '}
                <span className="font-mono text-emerald-400">1 (Positive)</span> if its central{' '}
                <strong className="text-white">200 bp</strong> core overlaps an enhancer by more than 50%; else{' '}
                <span className="font-mono text-slate-300">0</span>.
              </p>
            </div>
          </div>

          {/* Interactive Sample Sequence & Tokenization Inspector */}
          <div className="border border-slate-800 bg-[#0B1120] p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-cyan-400">
                  INTERACTIVE SAMPLE &amp; TOKENIZATION INSPECTOR
                </div>
                <h3 className="text-lg font-semibold text-white mt-0.5">
                  How Raw DNA Letters Become Neural Network Tensors
                </h3>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_RECORDS.map((rec, idx) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setSelectedRecordIdx(idx)}
                    className={`px-3 py-1.5 font-mono text-xs border transition-colors ${
                      selectedRecordIdx === idx
                        ? 'border-cyan-400 bg-cyan-500/15 text-cyan-300'
                        : 'border-slate-700 bg-[#070B14] text-slate-400 hover:text-white'
                    }`}
                  >
                    {rec.id}
                  </button>
                ))}
              </div>
            </div>

            {/* 1,000 bp window schematic bar */}
            <div className="space-y-2">
              <div className="flex flex-wrap justify-between text-xs font-mono text-slate-400 gap-2">
                <span>
                  SAMPLE: <strong className="text-white">{activeRecord.id}</strong> ·{' '}
                  {activeRecord.chromosome} ({activeRecord.region})
                </span>
                <span>
                  LABEL:{' '}
                  <strong
                    className={
                      activeRecord.target === 1 ? 'text-emerald-400' : 'text-amber-400'
                    }
                  >
                    {activeRecord.target === 1 ? '1 · ENHANCER POSITIVE' : '0 · NON-ENHANCER'}
                  </strong>{' '}
                  · GC: {activeRecord.gcRatio}
                </span>
              </div>

              <div className="grid grid-cols-10 border border-slate-700 text-center font-mono text-[11px]">
                <div className="col-span-4 py-2.5 bg-slate-900 text-slate-400 border-r border-slate-700">
                  Flanking Context (bp 1–400)
                </div>
                <div
                  className={`col-span-2 py-2.5 font-semibold border-r border-slate-700 ${
                    activeRecord.target === 1
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  Core 200 bp Window (bp 401–600)
                </div>
                <div className="col-span-4 py-2.5 bg-slate-900 text-slate-400">
                  Flanking Context (bp 601–1000)
                </div>
              </div>
            </div>

            {/* Live Base -> Integer Token Mapping Grid */}
            <div className="space-y-2">
              <div className="font-mono text-xs text-slate-400">
                Token Vocabulary Mapping:{' '}
                <span className="text-cyan-300">{`{'A': 0, 'C': 1, 'G': 2, 'T': 3}`}</span> · Showing first
                24 bp of 1,000 bp vector
              </div>
              <div className="overflow-x-auto">
                <div className="inline-grid grid-flow-col auto-cols-[minmax(30px,1fr)] border border-slate-800 bg-[#070B14] min-w-full">
                  {tokenizedPreview.map((item, i) => (
                    <div
                      key={`${activeRecord.id}-${i}`}
                      className="border-r last:border-r-0 border-slate-800/90 text-center py-2 px-1"
                    >
                      <div
                        className={`font-mono text-xs font-bold ${
                          item.base === 'A'
                            ? 'text-emerald-400'
                            : item.base === 'T'
                              ? 'text-cyan-400'
                              : item.base === 'G'
                                ? 'text-amber-400'
                                : 'text-rose-400'
                        }`}
                      >
                        {item.base}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 mt-1 border-t border-slate-800/80 pt-1">
                        {item.token}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02: EXPLORATORY DATA ANALYSIS & ZERO-LEAKAGE SPLIT */}
        <section id="sec-eda" className="scroll-mt-20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-slate-800 pb-4 gap-3">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                02 / EXPLORATORY ANALYSIS &amp; DATA ENGINEERING
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Balanced Classes, AT-Rich Genome &amp; Chromosome Split
              </h2>
            </div>

            <div className="flex border border-slate-700 bg-[#0B1120] self-start">
              <button
                type="button"
                onClick={() => setEdaChartMode('interactive')}
                className={`px-3 py-1.5 font-mono text-xs transition-colors ${
                  edaChartMode === 'interactive'
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Interactive Charts
              </button>
              <button
                type="button"
                onClick={() => setEdaChartMode('original')}
                className={`px-3 py-1.5 font-mono text-xs transition-colors ${
                  edaChartMode === 'original'
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Notebook Figures
              </button>
            </div>
          </div>

          {/* EDA Explanation Callout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="border border-slate-800 bg-[#0B1120] p-5">
              <div className="font-mono text-xs text-slate-400 uppercase">Class Balance Check</div>
              <div className="mt-2 font-mono text-xl font-bold tabular-nums text-white">
                6,761 Neg (51.1%) · 6,464 Pos (48.9%)
              </div>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                No severe class imbalance exists—meaning naive guessing gets ~50%, and accuracy directly
                reflects real signal learned from sequence patterns.
              </p>
            </div>

            <div className="border border-slate-800 bg-[#0B1120] p-5">
              <div className="font-mono text-xs text-slate-400 uppercase">Nucleotide Distribution</div>
              <div className="mt-2 font-mono text-xl font-bold tabular-nums text-cyan-400">
                ~71.1% A+T · ~28.9% G+C
              </div>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Adenine and Thymine appear roughly 2.5× as often as Guanine and Cytosine across all
                13.2 million analyzed base pairs—consistent with plant genomic composition.
              </p>
            </div>

            <div className="border border-slate-800 bg-[#0B1120] p-5">
              <div className="font-mono text-xs text-slate-400 uppercase">
                Anti-Leakage Validation Split
              </div>
              <div className="mt-2 font-mono text-xl font-bold tabular-nums text-emerald-400">
                10,328 Train · 2,897 Valid
              </div>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Randomly splitting rows would let adjacent genomic windows leak across sets. Splitting on{' '}
                <strong className="text-white">whole chromosomes</strong> (9 vs 3) mirrors the unseen-chromosome test set.
              </p>
            </div>
          </div>

          {edaChartMode === 'interactive' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Chromosome Distribution Recharts */}
              <div className="lg:col-span-7 border border-slate-800 bg-[#0B1120] p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="font-mono text-xs uppercase tracking-wider text-slate-400">
                      TARGET DISTRIBUTION BY CHROMOSOME
                    </div>
                    <h3 className="text-base font-semibold text-white">
                      12 Training Chromosomes (Balanced Positive vs Negative)
                    </h3>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={CHROMOSOME_DATA} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="chromosome" stroke="#94A3B8" fontSize={11} />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderColor: '#334155',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="negative" name="Target 0 (Negative)" stackId="a" fill="#06B6D4" />
                      <Bar dataKey="positive" name="Target 1 (Enhancer)" stackId="a" fill="#F59E0B" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Base Pair Frequency Recharts */}
              <div className="lg:col-span-5 border border-slate-800 bg-[#0B1120] p-5">
                <div className="mb-4">
                  <div className="font-mono text-xs uppercase tracking-wider text-slate-400">
                    TOTAL NUCLEOTIDE COUNTS
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    Base Pair Frequencies (13.225M Bases)
                  </h3>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={BASE_PAIR_DATA} margin={{ top: 8, right: 8, left: 6, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="short" stroke="#94A3B8" fontSize={12} />
                      <YAxis
                        stroke="#94A3B8"
                        fontSize={11}
                        tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
                      />
                      <Tooltip
                        formatter={(val: number) => [`${val.toLocaleString()} bp`, 'Frequency']}
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderColor: '#334155',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" name="Base Count" fill="#06B6D4">
                        {BASE_PAIR_DATA.map((entry, idx) => (
                          <Cell
                            key={entry.short}
                            fill={idx < 2 ? '#06B6D4' : '#334155'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="border border-slate-800 bg-[#0B1120]">
                <div className="px-4 py-2.5 border-b border-slate-800 font-mono text-xs text-slate-400">
                  ORIGINAL MATPLOTLIB PLOT · CHROMOSOME TARGET DISTRIBUTION
                </div>
                <div className="bg-white p-3">
                  <img
                    src="/assets/dna/notebook_fig_2.png"
                    alt="Original notebook bar plot showing target distribution over chromosomes"
                    className="w-full h-auto"
                  />
                </div>
              </div>
              <div className="border border-slate-800 bg-[#0B1120]">
                <div className="px-4 py-2.5 border-b border-slate-800 font-mono text-xs text-slate-400">
                  ORIGINAL MATPLOTLIB PLOT · BASE PAIR FREQUENCIES
                </div>
                <div className="bg-white p-3">
                  <img
                    src="/assets/dna/notebook_fig_3.png"
                    alt="Original notebook plot showing A, T, G, C base pair frequencies"
                    className="w-full h-auto"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 03: MODEL 1 - 1D CNN BASELINE */}
        <section id="sec-cnn" className="scroll-mt-20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-slate-800 pb-4 gap-3">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                03 / EXPERIMENT 1 — CUSTOM 1D CNN IN JAX &amp; FLAX
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Learning Raw DNA Motifs from Scratch (58.9% Accuracy)
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-400">
              Optax Adam (LR = 1e-4) · 10 Epochs · CPU Time: 41m 52s
            </span>
          </div>

          {/* Clean Architecture Flow Strip */}
          <div className="border border-slate-800 bg-[#0B1120] p-5">
            <div className="font-mono text-xs uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
              <Layers size={14} className="text-cyan-400" />
              <span>CONVMODEL PIPELINE ARCHITECTURE</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 font-mono text-xs">
              <div className="border border-slate-700 bg-[#070B14] p-3">
                <div className="text-slate-400">INPUT TENSOR</div>
                <div className="text-white font-semibold mt-1">(128, 1000)</div>
                <div className="text-slate-500 mt-1">Token IDs 0..3</div>
              </div>
              <div className="border border-slate-700 bg-[#070B14] p-3">
                <div className="text-slate-400">TOKEN EMBEDDING</div>
                <div className="text-cyan-300 font-semibold mt-1">nn.Embed(4, 64)</div>
                <div className="text-slate-500 mt-1">Dense 64-d vector/bp</div>
              </div>
              <div className="border border-slate-700 bg-[#070B14] p-3">
                <div className="text-slate-400">3× 1D CONV BLOCK</div>
                <div className="text-cyan-300 font-semibold mt-1">Conv(64, k=11, s=2)</div>
                <div className="text-slate-500 mt-1">SiLU · scans 11-mer motifs</div>
              </div>
              <div className="border border-slate-700 bg-[#070B14] p-3">
                <div className="text-slate-400">DENSE CLASSIFIER</div>
                <div className="text-white font-semibold mt-1">2× Dense(64) + GELU</div>
                <div className="text-slate-500 mt-1">Flattened features</div>
              </div>
              <div className="border border-cyan-500/40 bg-cyan-500/10 p-3">
                <div className="text-cyan-300">OUTPUT LOGITS</div>
                <div className="text-white font-semibold mt-1">Dense(2)</div>
                <div className="text-cyan-300/80 mt-1">58.9% Valid Acc</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Training vs Validation Curve */}
            <div className="lg:col-span-7 border border-slate-800 bg-[#0B1120] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <div className="font-mono text-xs uppercase tracking-wider text-slate-400">
                    TRAINING DYNAMICS · EPOCHS 0 TO 9
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    Loss Divergence Reveals Overfitting Past Epoch 2
                  </h3>
                </div>
                <span className="font-mono text-xs text-emerald-400">
                  Best Checkpoint: Epoch 1–2 (0.675 loss)
                </span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={CNN_EPOCH_METRICS} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="epoch" stroke="#94A3B8" fontSize={11} />
                    <YAxis domain={[0.48, 0.84]} stroke="#94A3B8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <ReferenceLine
                      x="Ep 2"
                      stroke="#10B981"
                      strokeDasharray="4 4"
                      label={{ value: 'Best Valid Loss', fill: '#10B981', fontSize: 10 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="trainLoss"
                      name="Train Loss"
                      stroke="#06B6D4"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="validLoss"
                      name="Validation Loss"
                      stroke="#F59E0B"
                      strokeWidth={2}
                      strokeDasharray="5 3"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-3 text-xs text-slate-400 leading-relaxed">
                Notice the classic diagnostic pattern: training loss drops smoothly from{' '}
                <span className="font-mono text-slate-200">0.693 → 0.507</span>, while validation loss stops
                improving at Epoch 2 (<span className="font-mono text-slate-200">0.675</span>) and rises to{' '}
                <span className="font-mono text-amber-400">0.797</span>. With only ~10k sequences from 9
                chromosomes, a CNN from scratch memorizes chromosome-specific quirks rather than universal DNA grammar.
              </p>
            </div>

            {/* Compact Epoch Telemetry Table */}
            <div className="lg:col-span-5 border border-slate-800 bg-[#0B1120] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 font-mono text-xs uppercase tracking-wider text-slate-400">
                EXACT EPOCH LOGS (NOTEBOOK CELL 39)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs tabular-nums">
                  <thead className="border-b border-slate-800 text-slate-400 bg-[#070B14]">
                    <tr>
                      <th className="py-2.5 px-3">Epoch</th>
                      <th className="py-2.5 px-3">Train Loss</th>
                      <th className="py-2.5 px-3">Valid Loss</th>
                      <th className="py-2.5 px-3 text-right">Valid Acc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {CNN_EPOCH_METRICS.map((row) => {
                      const isPeak = row.epoch === 'Ep 1' || row.epoch === 'Ep 2';
                      return (
                        <tr
                          key={row.epoch}
                          className={isPeak ? 'bg-emerald-500/10 text-emerald-300' : 'text-slate-300'}
                        >
                          <td className="py-2 px-3 font-medium">{row.epoch}</td>
                          <td className="py-2 px-3">{row.trainLoss.toFixed(3)}</td>
                          <td className="py-2 px-3">{row.validLoss.toFixed(3)}</td>
                          <td className="py-2 px-3 text-right font-semibold">
                            {row.validAcc.toFixed(2)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 04: EXPERIMENT 2 - AGRONT GENOMIC LANGUAGE MODEL */}
        <section id="sec-agront" className="scroll-mt-20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-slate-800 pb-4 gap-3">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                04 / EXPERIMENT 2 — INSTADEEP&apos;S AGRONT TRANSFER LEARNING
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Replacing Raw Pixels of DNA with Pre-Trained Genomic Language Embeddings
              </h2>
            </div>
            <span className="font-mono text-xs text-emerald-400">
              Lightweight 64-d MLP · LR = 3e-4 · 70%+ Accuracy
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Benchmark comparison */}
            <div className="lg:col-span-6 border border-slate-800 bg-[#0B1120] p-5 space-y-4">
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-slate-400">
                  MODEL ACCURACY PROGRESSION
                </div>
                <h3 className="text-base font-semibold text-white">
                  Why AgroNT + Simple MLP Beats Custom Convolutions
                </h3>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={MODEL_BENCHMARK_DATA}
                    layout="vertical"
                    margin={{ top: 8, right: 24, left: 20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis type="number" domain={[0, 85]} stroke="#94A3B8" fontSize={11} unit="%" />
                    <YAxis type="category" dataKey="model" stroke="#CBD5E1" fontSize={11} width={150} />
                    <Tooltip
                      formatter={(val: number) => [`${val.toFixed(1)}%`, 'Validation Accuracy']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="accuracy" barSize={26}>
                      {MODEL_BENCHMARK_DATA.map((item) => (
                        <Cell key={item.model} fill={item.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                <strong className="text-white">Key insight:</strong> Just as BERT or GPT pre-training teaches a
                language model syntax before sentiment classification, InstaDeep&apos;s{' '}
                <strong className="text-emerald-400">AgroNT</strong> already understands plant genomic motifs,
                codon structure, and long-range regulatory grammar. Mean-pooled embeddings turn a difficult
                sequence-modeling problem into a clean, fast tabular classification task solved by a simple
                2-layer Flax MLP.
              </p>
            </div>

            {/* PCA Cluster Separation Visual */}
            <div className="lg:col-span-6 border border-slate-800 bg-[#0B1120] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-xs uppercase tracking-wider text-slate-400">
                    2D PCA FEATURE SPACE DIAGNOSTIC (CONCEPTUAL VIEW)
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    Immediate Class Separability Before Any Neural Training
                  </h3>
                </div>
                <Sparkles size={16} className="text-emerald-400 shrink-0" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis type="number" dataKey="x" name="PC 1" stroke="#94A3B8" fontSize={11} />
                    <YAxis type="number" dataKey="y" name="PC 2" stroke="#94A3B8" fontSize={11} />
                    <ZAxis range={[55, 55]} />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Scatter
                      name="Negative (0)"
                      data={PCA_NEGATIVE_POINTS}
                      fill="#06B6D4"
                      fillOpacity={0.75}
                    />
                    <Scatter
                      name="Positive Enhancer (1)"
                      data={PCA_POSITIVE_POINTS}
                      fill="#10B981"
                      fillOpacity={0.8}
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                Even after compressing high-dimensional <span className="font-mono text-slate-200">AgroNT</span>{' '}
                vectors down to just 2 linear Principal Components (<span className="font-mono">PC1, PC2</span>),
                positive enhancers and negative sequences naturally cluster apart—explaining why the lightweight MLP
                readily crosses <span className="font-mono text-emerald-400">70%+</span> accuracy.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 05: COMPLETE WALKTHROUGH NOTEBOOK CODE & EXPLANATIONS */}
        <section id="sec-notebook" className="scroll-mt-20 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-slate-800 pb-4 gap-3">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                05 / COMPLETE ANNOTATED PYTHON NOTEBOOK
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Every Code Cell, Output &amp; Engineering Decision Explained
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowCodeOnly((prev) => !prev)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 border border-slate-700 bg-[#0B1120] hover:border-cyan-400 text-xs font-mono text-slate-200 transition-colors self-start"
            >
              <GitBranch size={14} className="text-cyan-400" />
              <span>{showCodeOnly ? 'Show Full Guide' : 'Focus Mode: Code Cells'}</span>
            </button>
          </div>

          <div className="space-y-5">
            <NotebookBlock
              step="01"
              title="Environment & Deep Learning Stack Setup"
              explanation={
                showCodeOnly
                  ? 'Imports JAX, Flax, Optax, TensorFlow datasets, NumPy, and Pandas.'
                  : 'We assemble a high-speed scientific stack: Pandas/NumPy for tabular data, TensorFlow tf.data strictly for shuffled mini-batch streaming, and Google JAX + Flax + Optax for JIT-compiled neural network training.'
              }
              code={CODE_CELLS.imports}
              note="Libraries: jax · flax.linen · optax · tensorflow.data · pandas"
            />

            <NotebookBlock
              step="02"
              title="Cloning the Repository & Inspecting Raw Cassava Data"
              explanation={
                showCodeOnly
                  ? 'Clones dataset repository and reads Train.csv and Test.csv.'
                  : 'Train.csv includes ID, 1000-bp Sequence, Chromosome, genomic Region coordinates, and binary Target (1 or 0). Test.csv omits Target for Zindi evaluation.'
              }
              code={CODE_CELLS.loadData}
              output={`ID         Sequence                                          Chromosome     Region              Target
ID_3uVXob  AAATCTTATTAATATATCTATATATAAATTTTTTAATATATTATAT... Chromosome06   23466002-23467001   1
ID_ViisQV  GCGTCCTCTCACCAGCAGACAAGAATATAAAGATTGAACAACCAAA... Chromosome16   27234572-27235571   0
ID_4HQWG5  TTCACCGAAAGCTTAGAGTAAGGAAAAAAAAAGGAACATTAAAATT... Chromosome11   24316102-24317101   1`}
              note="Training shape: 13,225 samples × 5 initial columns"
            />

            <NotebookBlock
              step="03"
              title="Checking Target Balance & Per-Chromosome Distribution"
              explanation={
                showCodeOnly
                  ? 'Counts Target labels and plots stacked chromosome breakdown.'
                  : 'Verify class balance before picking metrics or weighting losses. With 6,761 negatives and 6,464 positives evenly spread across Chromosomes 01–17, unweighted cross-entropy is clean and unbiased.'
              }
              code={CODE_CELLS.edaBalance}
              output={`0    6761
1    6464
Name: Target, dtype: int64`}
              note="Random guessing accuracy = 51.1% · No synthetic oversampling needed"
            />

            <NotebookBlock
              step="04"
              title="Measuring A / C / G / T Nucleotide Frequencies"
              explanation={
                showCodeOnly
                  ? 'Flattens all 13,225 sequences and counts individual DNA characters.'
                  : 'Confirms there are zero corrupted or ambiguous letters ("N") in the corpus—only valid A, C, G, and T nucleotides—and establishes the ~71% AT bias.'
              }
              code={CODE_CELLS.edaBasePairs}
              note="Vocabulary verified: exactly 4 clean tokens (A, C, G, T)"
            />

            <NotebookBlock
              step="05"
              title="Mapping Nucleotides to Integer Token IDs"
              explanation={
                showCodeOnly
                  ? 'Maps A→0, C→1, G→2, T→3 across Train and Test DataFrames.'
                  : 'Just as NLP tokenizers convert words into integers before an embedding lookup table, we map each nucleotide character into {0, 1, 2, 3} arrays of length 1,000.'
              }
              code={CODE_CELLS.tokenization}
              output={`{'A': 0, 'C': 1, 'G': 2, 'T': 3}`}
              note="Each sequence becomes shape (1000,) dtype=int"
            />

            <NotebookBlock
              step="06"
              title="Chromosome-Level Train/Validation Split (Preventing Leakage)"
              explanation={
                showCodeOnly
                  ? 'Splits unique chromosome names 80/20 with random_state=42.'
                  : 'Crucial anti-leakage design: adjacent regions on the same chromosome can share sequence context. Holding out 3 complete chromosomes (2,897 samples) gives an honest estimate of unseen test performance.'
              }
              code={CODE_CELLS.chromoSplit}
              output={`train_chromo.shape, valid_chromo.shape -> ((9,), (3,))
train_df.shape, valid_df.shape         -> ((10328, 6), (2897, 6))`}
              note="Leakage protection: 0 chromosomes shared between train and valid"
            />

            <NotebookBlock
              step="07"
              title="TensorFlow Mini-Batch Pipeline"
              explanation={
                showCodeOnly
                  ? 'Creates batched tf.data.Dataset pipelines of size 128.'
                  : 'Shuffles training sequences with a 1,280-sample buffer each epoch and groups samples into batches of 128 for vectorized execution inside JAX.'
              }
              code={CODE_CELLS.tfDataset}
              output={`(TensorShape([128, 1000]), TensorShape([128]))`}
            />

            <NotebookBlock
              step="08"
              title="Model 1 — Flax 1D Convolutional Network (ConvModel)"
              explanation={
                showCodeOnly
                  ? 'Defines nn.Embed(4, 64) + 3 strided Conv1D layers + Dense head.'
                  : 'Embeds each base into 64 dimensions, then slides 11-bp wide filters across the DNA string (stride=2) to recognize transcription factor binding motifs before classifying via GELU dense layers.'
              }
              code={CODE_CELLS.convModel}
              note="3 Conv layers downsample 1,000 bp → 120 spatial positions"
            />

            <NotebookBlock
              step="09"
              title="Model 1 — JIT-Compiled JAX Training Step & Evaluation"
              explanation={
                showCodeOnly
                  ? 'Initializes ConvModel, Optax Adam (1e-4), and JIT train_step.'
                  : 'Uses @jax.jit and jax.value_and_grad for fast gradient steps with softmax cross-entropy. Validation accuracy peaks at 58.9% at Epoch 1–2 before raw-sequence overfitting begins.'
              }
              code={CODE_CELLS.cnnTrainLoop + '\n\n' + CODE_CELLS.cnnEval}
              output={`[Epoch 0]: Valid acc=0.579565, Valid loss=0.687, Train loss=0.693
[Epoch 1]: Valid acc=0.589230, Valid loss=0.677, Train loss=0.681
[Epoch 2]: Valid acc=0.588540, Valid loss=0.675, Train loss=0.671  <-- Best loss checkpoint
...
Validation accuracy: 58.9%`}
            />

            <NotebookBlock
              step="10"
              title="Model 2 — Loading AgroNT Embeddings & Running 2D PCA"
              explanation={
                showCodeOnly
                  ? 'Loads Train_embeddings.npy / Test_embeddings.npy and runs PCA(n_components=2).'
                  : 'Replaces integer sequence IDs with pre-computed mean-pooled embeddings from InstaDeep’s AgroNT foundation model, aligned to the exact same 9/3 chromosome split. 2D PCA immediately reveals Positive vs Negative separation.'
              }
              code={CODE_CELLS.agroLoadPca}
              note="Note: Executed in continuation of Section 1's shared NumPy/Matplotlib/DataFrame state."
            />

            <NotebookBlock
              step="11"
              title="Model 2 — Lightweight Flax MLP Classifier (70%+ Accuracy)"
              explanation={
                showCodeOnly
                  ? 'Trains a 2-hidden-layer GELU MLP (dim=64, LR=3e-4) on AgroNT vectors.'
                  : 'Because AgroNT already encodes complex genomic syntax, we drop all convolutional layers and use a compact 64-unit MLP—training faster while beating the 1D CNN by more than +11 percentage points.'
              }
              code={CODE_CELLS.agroMlp}
              output={`Validation accuracy: >70.0% (beats 58.9% raw-sequence CNN baseline)`}
            />

            <NotebookBlock
              step="12"
              title="Test-Set Inference & Zindi Submission Export"
              explanation={
                showCodeOnly
                  ? 'Runs inference over held-out test chromosomes and writes Submission.csv.'
                  : 'Applies best_params across unseen test chromosomes in test_ds, takes argmax class predictions, pairs them with sample IDs, and exports Submission.csv ready for leaderboard evaluation.'
              }
              code={CODE_CELLS.submission}
              output={`Saved Submission.csv with columns ['ID', 'Target']`}
            />
          </div>
        </section>

        {/* FOOTER CTA */}
        <footer className="border-t border-slate-800 pt-8 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="font-mono text-xs uppercase tracking-wider text-slate-400">
              PORTFOLIO RESEARCH ARCHIVE · BONNIFACE KALONG
            </div>
            <p className="text-sm text-slate-300">
              Interested in applying Genomic Language Models or sequence transformers to your dataset?
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 border border-slate-700 hover:border-slate-500 text-xs font-mono text-slate-200 transition-colors"
            >
              Return to My Work
            </button>
            <a
              href="mailto:kalongboniface97@gmail.com"
              className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-mono text-xs font-semibold transition-colors"
            >
              Discuss a Research Project
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default DnaSequencesCaseStudyPage;
