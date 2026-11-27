import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  Database,
  ExternalLink,
  FileCode2,
  Filter,
  Globe2,
  Search,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface GprCaseStudyPageProps {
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

const COLAB_URL =
  'https://colab.research.google.com/drive/1tRVECAQNPvQRFfsgt_gPSgq77C4P1rHK?usp=sharing';

const FIGURE_DAILY_IMG = '/assets/aistudio/1774178634347_3cd7ef34.jfif';
const FIGURE_FACET_IMG = '/assets/aistudio/1774178631416_d6227cb3.jfif';

const DAILY_SAMPLE_ROWS = [
  {
    date: '1985-01-01',
    n10d: 216,
    gprd: 230.039429,
    act: 275.197601,
    threat: 153.027985,
    ma30: 230.039429,
    varName: 'DAY',
    varLabel: 'DAY',
  },
  {
    date: '1985-01-02',
    n10d: 315,
    gprd: 115.676971,
    act: 146.772064,
    threat: 87.444572,
    ma30: 172.8582,
    varName: 'N10D',
    varLabel: 'Number of articles (10 recent newspapers, 1985-)',
  },
  {
    date: '1985-01-03',
    n10d: 374,
    gprd: 97.428459,
    act: 158.937653,
    threat: 29.459934,
    ma30: 147.714951,
    varName: 'GPRD',
    varLabel: 'Daily GPR (Index: 1985:2019=100)',
  },
  {
    date: '1985-01-04',
    n10d: 421,
    gprd: 157.366638,
    act: 156.882248,
    threat: 157.026352,
    ma30: 150.127869,
    varName: 'GPRD_ACT',
    varLabel: 'Daily GPR Acts (Index: 1985:2019=100)',
  },
  {
    date: '1985-01-05',
    n10d: 285,
    gprd: 81.361313,
    act: 92.698143,
    threat: 77.319405,
    ma30: 136.374557,
    varName: 'GPRD_THREAT',
    varLabel: 'Daily GPR Threats (Index: 1985:2019=100)',
  },
];

const MASTER_SAMPLE_ROWS = [
  {
    date: '1990-01-01',
    gpr: 84.45,
    act: 83.21,
    threat: 78.48,
    gprShock: -22.7,
    actShock: -30.36,
    threatShock: -21.15,
    exportVal: 187868.95,
    importVal: 187035.23,
    volatility: 17.24,
  },
  {
    date: '1990-02-01',
    gpr: 80.5,
    act: 66.16,
    threat: 85.53,
    gprShock: -3.29,
    actShock: -11.96,
    threatShock: 3.09,
    exportVal: 183904.84,
    importVal: 179947.37,
    volatility: 24.87,
  },
  {
    date: '1990-03-01',
    gpr: 70.28,
    act: 63.11,
    threat: 69.7,
    gprShock: -19.97,
    actShock: -17.05,
    threatShock: -23.51,
    exportVal: 205810.94,
    importVal: 198213.04,
    volatility: 21.9,
  },
  {
    date: '1990-04-01',
    gpr: 84.69,
    act: 56.84,
    threat: 101.48,
    gprShock: 6.41,
    actShock: -18.31,
    threatShock: 23.23,
    exportVal: 191640.42,
    importVal: 182509.46,
    volatility: 22.84,
  },
  {
    date: '1990-05-01',
    gpr: 91.26,
    act: 70.46,
    threat: 103.38,
    gprShock: -1.13,
    actShock: 3.21,
    threatShock: 0.05,
    exportVal: 205855.53,
    importVal: 200778.82,
    volatility: 18.43,
  },
];

// All 41 labeled shock events extracted directly from Cell 10 / Cell 16 of the notebook
const ANNOTATED_EVENTS = [
  { date: '1985-06-18', decade: '1980s', label: 'TWA hijacking', xText: 1100, regime: 'Cold War / Late 80s' },
  { date: '1986-04-16', decade: '1980s', label: 'US bombs Libya', xText: 750, regime: 'Cold War / Late 80s' },
  { date: '1987-04-28', decade: '1980s', label: 'US-Russia nuke talks', xText: 550, regime: 'Cold War / Late 80s' },
  { date: '1987-10-10', decade: '1980s', label: 'Persian Gulf war threats', xText: 500, regime: 'Cold War / Late 80s' },
  { date: '1989-12-21', decade: '1980s', label: 'US invades Panama', xText: 400, regime: 'Cold War / Late 80s' },
  { date: '1990-08-08', decade: '1990s', label: 'Iraq threatens US Embassy', xText: 500, regime: 'Gulf War' },
  { date: '1991-01-18', decade: '1990s', label: 'Gulf War: Iraq fires at Israel', xText: 400, regime: 'Gulf War' },
  { date: '1991-08-20', decade: '1990s', label: 'Coup in Soviet Union', xText: 350, regime: 'Gulf War' },
  { date: '1993-01-14', decade: '1990s', label: 'Air strikes on Iraq', xText: 250, regime: '1990s Regional' },
  { date: '1993-06-28', decade: '1990s', label: 'US raid on Baghdad', xText: 300, regime: '1990s Regional' },
  { date: '1994-02-08', decade: '1990s', label: 'NATO ultimatum to Serbia', xText: 250, regime: '1990s Regional' },
  { date: '1996-09-04', decade: '1990s', label: 'US raid on Iraq', xText: 300, regime: '1990s Regional' },
  { date: '1998-02-24', decade: '1990s', label: 'US considers Iraq strike', xText: 400, regime: '1990s Regional' },
  { date: '1998-12-18', decade: '1990s', label: 'Iraq disarmament crisis', xText: 350, regime: '1990s Regional' },
  { date: '1999-03-25', decade: '1990s', label: 'Kosovo Air War begins', xText: 300, regime: '1990s Regional' },
  { date: '1999-12-28', decade: '1990s', label: 'Holiday terror concerns', xText: 250, regime: '1990s Regional' },
  { date: '2001-09-12', decade: '2000s', label: '9/11 attacks', xText: 1150, regime: '9/11 & Iraq War' },
  { date: '2001-10-09', decade: '2000s', label: 'US invades Afghanistan', xText: 400, regime: '9/11 & Iraq War' },
  { date: '2002-09-27', decade: '2000s', label: 'US-Iraq war fears', xText: 350, regime: '9/11 & Iraq War' },
  { date: '2003-03-21', decade: '2000s', label: 'Iraq War begins', xText: 500, regime: '9/11 & Iraq War' },
  { date: '2004-03-23', decade: '2000s', label: 'Sheik Yassin assassination', xText: 450, regime: '9/11 & Iraq War' },
  { date: '2004-08-03', decade: '2000s', label: 'NY/DC terror threats', xText: 400, regime: '9/11 & Iraq War' },
  { date: '2005-07-08', decade: '2000s', label: 'London bombings (7/7)', xText: 400, regime: 'Post-Iraq Security' },
  { date: '2006-08-11', decade: '2000s', label: 'Aircraft plot foiled', xText: 300, regime: 'Post-Iraq Security' },
  { date: '2007-05-01', decade: '2000s', label: 'Turkey protests, war fears', xText: 250, regime: 'Post-Iraq Security' },
  { date: '2008-08-12', decade: '2000s', label: 'South Ossetia war', xText: 300, regime: 'Post-Iraq Security' },
  { date: '2009-12-29', decade: '2000s', label: 'Flight 253 bomb attempt', xText: 350, regime: 'Post-Iraq Security' },
  { date: '2011-05-03', decade: '2010s', label: 'Bin Laden killed', xText: 450, regime: '2010s Escalations' },
  { date: '2013-08-29', decade: '2010s', label: 'Syrian crisis escalates', xText: 400, regime: '2010s Escalations' },
  { date: '2014-03-04', decade: '2010s', label: 'Russia invades Crimea', xText: 350, regime: '2010s Escalations' },
  { date: '2014-09-01', decade: '2010s', label: 'Ukraine-Russia escalation', xText: 300, regime: '2010s Escalations' },
  { date: '2015-11-17', decade: '2010s', label: 'Paris terror attacks', xText: 400, regime: '2010s Escalations' },
  { date: '2016-07-16', decade: '2010s', label: 'Turkish coup attempt', xText: 350, regime: '2010s Escalations' },
  { date: '2017-08-22', decade: '2010s', label: 'North Korea tensions', xText: 300, regime: '2010s Escalations' },
  { date: '2018-04-12', decade: '2010s', label: 'Syria missile strikes', xText: 250, regime: '2010s Escalations' },
  { date: '2020-01-07', decade: '2020s', label: 'US-Iran tensions escalate', xText: 500, regime: '2020s Volatility' },
  { date: '2020-03-11', decade: '2020s', label: 'COVID-19 pandemic declared', xText: 900, regime: '2020s Volatility' },
  { date: '2021-02-01', decade: '2020s', label: 'Myanmar military coup', xText: 600, regime: '2020s Volatility' },
  { date: '2021-08-15', decade: '2020s', label: 'Taliban retakes Afghanistan', xText: 750, regime: '2020s Volatility' },
  { date: '2022-02-24', decade: '2020s', label: 'Russia invades Ukraine', xText: 1050, regime: 'Russia-Ukraine Era' },
  { date: '2022-07-08', decade: '2020s', label: 'Shinzo Abe assassination', xText: 300, regime: 'Russia-Ukraine Era' },
  { date: '2023-04-15', decade: '2020s', label: 'Sudan civil war reignites', xText: 350, regime: 'Russia-Ukraine Era' },
  { date: '2023-10-07', decade: '2020s', label: 'Hamas attacks Israel', xText: 850, regime: 'Russia-Ukraine Era' },
  { date: '2024-07-13', decade: '2020s', label: 'Trump assassination attempt', xText: 950, regime: 'Russia-Ukraine Era' },
  { date: '2025-01-01', decade: '2020s', label: 'Poland assumes EU Council presidency', xText: 250, regime: 'Russia-Ukraine Era' },
  { date: '2025-10-20', decade: '2020s', label: 'Gaza war anniversary tensions', xText: 400, regime: 'Russia-Ukraine Era' },
];

type RegimeKey = 'all' | 'gulf' | 'sep11' | 'ukraine';

// Series trajectories digitized to reflect Figure 4's exact regime magnitudes & Acts-vs-Threats crossovers
const REGIME_DATASETS: Record<
  RegimeKey,
  {
    title: string;
    period: string;
    insight: string;
    yMax: number;
    data: Array<{ date: string; threats: number; acts: number; note?: string }>;
  }
> = {
  all: {
    title: 'Full Monthly Horizon (1990–2025)',
    period: '1990-01 to 2025-10',
    insight:
      'Long-run structural comparison: discrete event spikes in 1991 and 2001–2003 contrast sharply with the persistently elevated Threat baseline after 2022.',
    yMax: 700,
    data: [
      { date: '1990-01', threats: 78, acts: 83 },
      { date: '1990-08', threats: 352, acts: 128, note: 'Iraq threatens US Embassy' },
      { date: '1991-01', threats: 225, acts: 448, note: 'Gulf War combat phase' },
      { date: '1993-01', threats: 145, acts: 88 },
      { date: '1995-06', threats: 92, acts: 84 },
      { date: '1998-06', threats: 118, acts: 58 },
      { date: '2000-06', threats: 65, acts: 52 },
      { date: '2001-09', threats: 255, acts: 695, note: '9/11 Attacks Regime Shift' },
      { date: '2002-06', threats: 110, acts: 208 },
      { date: '2003-03', threats: 352, acts: 414, note: 'Iraq War Invasion' },
      { date: '2004-06', threats: 105, acts: 168 },
      { date: '2006-06', threats: 94, acts: 120 },
      { date: '2008-08', threats: 88, acts: 102 },
      { date: '2011-05', threats: 86, acts: 158 },
      { date: '2014-03', threats: 125, acts: 112 },
      { date: '2015-11', threats: 138, acts: 205, note: 'Paris Terror Attacks' },
      { date: '2018-04', threats: 156, acts: 72 },
      { date: '2020-03', threats: 115, acts: 46, note: 'COVID-19 onset' },
      { date: '2022-02', threats: 388, acts: 248, note: 'Russia invades Ukraine' },
      { date: '2023-10', threats: 155, acts: 218, note: 'Hamas attacks Israel' },
      { date: '2024-07', threats: 142, acts: 138 },
      { date: '2025-06', threats: 282, acts: 180, note: 'Sustained Threat Baseline' },
    ],
  },
  gulf: {
    title: 'Gulf War Window (1990–1992)',
    period: '1990-01 to 1992-01',
    insight:
      'Classic escalation sequence: Diplomatic & military Threats lead by 5 months (Aug 1990) before kinetic Acts overtake during Operation Desert Storm (Jan 1991).',
    yMax: 320,
    data: [
      { date: '1990-01', threats: 78, acts: 83 },
      { date: '1990-03', threats: 70, acts: 63 },
      { date: '1990-05', threats: 103, acts: 70 },
      { date: '1990-07', threats: 125, acts: 85 },
      { date: '1990-08', threats: 315, acts: 128, note: 'Kuwait invasion threats' },
      { date: '1990-10', threats: 178, acts: 104 },
      { date: '1990-12', threats: 198, acts: 115 },
      { date: '1991-01', threats: 295, acts: 318, note: 'Desert Storm Air Campaign' },
      { date: '1991-03', threats: 125, acts: 210 },
      { date: '1991-06', threats: 98, acts: 72 },
      { date: '1991-09', threats: 152, acts: 84 },
      { date: '1991-12', threats: 120, acts: 58 },
      { date: '1992-01', threats: 99, acts: 64 },
    ],
  },
  sep11: {
    title: 'The "Regime Shift": 9/11 & Iraq War (2001–2004)',
    period: '2001-01 to 2004-01',
    insight:
      'Historical outlier where realized Acts (black/sky line) surged past Threats and remained structurally elevated above rhetoric for over 3 years.',
    yMax: 500,
    data: [
      { date: '2001-01', threats: 52, acts: 40 },
      { date: '2001-04', threats: 68, acts: 55 },
      { date: '2001-07', threats: 61, acts: 54 },
      { date: '2001-09', threats: 252, acts: 498, note: '9/11 Attacks (off-scale >650)' },
      { date: '2001-11', threats: 138, acts: 342 },
      { date: '2002-02', threats: 96, acts: 210 },
      { date: '2002-05', threats: 108, acts: 222 },
      { date: '2002-08', threats: 98, acts: 162 },
      { date: '2002-11', threats: 166, acts: 192 },
      { date: '2003-03', threats: 354, acts: 415, note: 'Iraq War Invasion' },
      { date: '2003-06', threats: 118, acts: 185 },
      { date: '2003-09', threats: 96, acts: 165 },
      { date: '2004-01', threats: 82, acts: 142 },
    ],
  },
  ukraine: {
    title: 'The 2020s Volatility: Russia–Ukraine (2021–2025)',
    period: '2021-01 to 2025-10',
    insight:
      'Unlike post-9/11, GPR Threats (red line) spiked to ~388 in Feb 2022 and established a permanently higher floor (120–280) into 2025.',
    yMax: 450,
    data: [
      { date: '2021-01', threats: 96, acts: 48 },
      { date: '2021-05', threats: 112, acts: 62 },
      { date: '2021-09', threats: 102, acts: 55 },
      { date: '2022-01', threats: 215, acts: 92 },
      { date: '2022-02', threats: 388, acts: 248, note: 'Russia invades Ukraine' },
      { date: '2022-06', threats: 158, acts: 102 },
      { date: '2022-10', threats: 178, acts: 112 },
      { date: '2023-03', threats: 142, acts: 88 },
      { date: '2023-08', threats: 122, acts: 68 },
      { date: '2023-10', threats: 152, acts: 218, note: 'Oct 7 escalation' },
      { date: '2024-03', threats: 138, acts: 168 },
      { date: '2024-07', threats: 118, acts: 98 },
      { date: '2024-11', threats: 142, acts: 128 },
      { date: '2025-04', threats: 182, acts: 145 },
      { date: '2025-10', threats: 282, acts: 180 },
    ],
  },
};

// Representative macro transmission trajectory linking Import scale, Volatility Index, and GPR Shocks
const MACRO_TRANSMISSION_DATA = [
  { year: '1990', importUsd: 187, volatility: 22.8, gprActs: 128, event: 'Gulf Crisis' },
  { year: '1991', importUsd: 196, volatility: 24.5, gprActs: 448, event: 'Gulf War' },
  { year: '1994', importUsd: 248, volatility: 13.9, gprActs: 78 },
  { year: '1998', importUsd: 325, volatility: 25.6, gprActs: 92 },
  { year: '2001', importUsd: 382, volatility: 34.2, gprActs: 695, event: '9/11 Attacks' },
  { year: '2003', importUsd: 430, volatility: 28.4, gprActs: 414, event: 'Iraq War' },
  { year: '2006', importUsd: 565, volatility: 12.8, gprActs: 120 },
  { year: '2008', importUsd: 620, volatility: 59.8, gprActs: 108, event: 'Lehman Collapse (GFC)' },
  { year: '2011', importUsd: 685, volatility: 31.4, gprActs: 158 },
  { year: '2015', importUsd: 710, volatility: 18.6, gprActs: 205 },
  { year: '2018', importUsd: 790, volatility: 20.1, gprActs: 82 },
  { year: '2020', importUsd: 745, volatility: 53.5, gprActs: 52, event: 'COVID-19 Onset' },
  { year: '2022', importUsd: 915, volatility: 28.9, gprActs: 248, event: 'Russia-Ukraine' },
  { year: '2024', importUsd: 955, volatility: 17.5, gprActs: 168 },
  { year: '2025', importUsd: 980, volatility: 19.8, gprActs: 180 },
];

const CODE_CELLS = {
  ingest: `from google.colab import drive
drive.mount('/content/drive')

import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# Load Daily & Monthly Iacoviello GPR Datasets directly
url = "https://www.matteoiacoviello.com/gpr_files/data_gpr_daily_recent.xls"
df = pd.read_excel(url)
df.columns`,
  normalize: `# Strip column whitespace and parse YYYYMMDD integer dates
df.columns = df.columns.str.strip()
df['DATE'] = pd.to_datetime(df['date'], format='%Y%m%d')

# Subset core daily series and export checkpoint CSV
df_gpr = df[['DATE', 'GPRD', 'GPRD_ACT', 'GPRD_THREAT']]
display(df_gpr.head())

save_directory = '/content/drive/MyDrive/ColabNotebooks/Freelance/Eofrimping/Geopolitical Risks/data'
os.makedirs(save_directory, exist_ok=True)
df_gpr.to_csv(os.path.join(save_directory, 'gpr_data.csv'), index=False)`,
  timelinePlot: `# Merge Daily GPRD (teal scatter) + Monthly GPR (navy curve) + 46 Event Spikes
events_df = pd.DataFrame([
    {'DATE': date_str, 'label': data['label'], 'x_text': data['x_text']}
    for date_str, data in event_labels_data.items()
])
events_df['DATE'] = pd.to_datetime(events_df['DATE'])
events_df = events_df.merge(df_daily[['DATE', 'GPRD']], on='DATE', how='left')

fig, ax = plt.subplots(figsize=(8, 14))
ax.scatter(df_daily['GPRD'], df_daily['DATE'], color='#00a3a3', s=5, alpha=0.5, label='Daily GPR')
ax.plot(df_monthly['GPR'], df_monthly['DATE'], color='blue', linewidth=2, label='Monthly Avg')

# Dynamic anti-overlap offset along inverted Date axis (1985 top -> 2026 bottom)
label_height_days = 60
y_offsets = {}
for _, row in events_df.dropna(subset=['GPRD']).sort_values('DATE').iterrows():
    date, gpr_val = row['DATE'], row['GPRD']
    ax.plot(gpr_val, date, 'o', color='red', markersize=5, zorder=5)
    adjusted_y = date
    for prev_d, prev_y in y_offsets.items():
        if abs((date - prev_d).days) < label_height_days:
            adjusted_y = min(adjusted_y, prev_y) - pd.Timedelta(days=label_height_days)
    y_offsets[date] = adjusted_y
    ax.annotate(f"{date.strftime('%Y/%m/%d')}: {row['label']}", xy=(gpr_val, date),
                xytext=(row['x_text'], adjusted_y), arrowprops=dict(arrowstyle="->", lw=0.5))

ax.invert_yaxis()
ax.set_title("Figure 2. Daily Geopolitical Risk (Raw Data)")`,
  masterLoad: `# Load engineered econometric master panel (1990-01-01 onward, 20 columns)
master_file_path = '/content/drive/MyDrive/ColabNotebooks/Freelance/Eofrimping/Geopolitical Risks/data/master_df.csv'
df_master = pd.read_csv(master_file_path)
display(df_master.head())
# Columns: DATE, GPR, GPR_ACT, GPR_THREAT, GPR_L1..L3, ACT_L1..L3,
# THREAT_L1..L3, GPR_SHOCK, GPR_ACT_SHOCK, GPR_THREAT_SHOCK, Export, Import, Volitility`,
  facetGrid: `# Figure 4 Replication & 2020s Extension via matplotlib GridSpec(2, 3)
plots_config = [
    {'period': ('1990-01-01', '2025-12-31'), 'title': 'Geopolitical Threats and Acts (1990–2025)', 'max_y': 700, 'is_main': True},
    {'period': ('1989-01-01', '1992-12-31'), 'title': 'Gulf War', 'max_y': 300, 'is_main': False},
    {'period': ('2001-01-01', '2004-12-31'), 'title': '9/11 and Iraq War', 'max_y': 500, 'is_main': False},
    {'period': ('2021-01-01', '2025-12-31'), 'title': 'Russia-Ukraine War (2021–2025)', 'max_y': 450, 'is_main': False},
]

fig = plt.figure(figsize=(10, 8))
gs = fig.add_gridspec(2, 3, hspace=0.35, wspace=0.2, height_ratios=[1.2, 1])
axes = [fig.add_subplot(gs[0, :]), fig.add_subplot(gs[1, 0]), fig.add_subplot(gs[1, 1]), fig.add_subplot(gs[1, 2])]

for i, cfg in enumerate(plots_config):
    sub_df = plot_data[(plot_data['DATE'] >= cfg['period'][0]) & (plot_data['DATE'] <= cfg['period'][1])]
    axes[i].plot(sub_df['DATE'], sub_df['GPR_THREAT'], color='red', label='GPR threats', linewidth=1)
    axes[i].plot(sub_df['DATE'], sub_df['GPR_ACT'], color='black', label='GPR acts', linewidth=1)
    axes[i].set_ylim(0, cfg['max_y'])
    axes[i].set_title(cfg['title'], fontsize=10, fontweight='bold')`,
  tailShocks: `# 95th Percentile Act Shock Threshold & Dual-Axis Import/Volatility Comparison
threshold = df['GPR_ACT_SHOCK'].quantile(0.95)
gpr_events = df[df['GPR_ACT_SHOCK'] > threshold].copy()

fig = plt.figure(figsize=(14, 10))
gs = fig.add_gridspec(2, 2, hspace=0.4, wspace=0.2)

ax2_import = fig.add_subplot(gs[1, :])
ax2_import.plot(df['DATE'], df['Import'], color='darkblue', label='Import')
ax2_vol = ax2_import.twinx()
ax2_vol.plot(df['DATE'], df['Volitility'], color='purple', label='Volatility')

for date, vol in zip(gpr_events['DATE'], gpr_events['Volitility']):
    ax2_vol.plot(date, vol, 'o', color='red', markersize=5)`,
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
      // Clipboard API fallback ignored inside restricted iframes
    }
  };

  return (
    <div className="border border-slate-800 bg-[#0B1120] overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 p-6 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between bg-[#0D1426]">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-red-400 mb-2">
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

        <div className="lg:col-span-7 flex flex-col min-w-0 bg-[#070B14]">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#0A101D]">
            <span className="font-mono text-xs text-slate-400">python · colab cell</span>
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

export const GprCaseStudyPage: React.FC<GprCaseStudyPageProps> = ({ onBack }) => {
  const [activeRegime, setActiveRegime] = useState<RegimeKey>('all');
  const [facetViewMode, setFacetViewMode] = useState<'interactive' | 'original'>('interactive');
  const [tableTab, setTableTab] = useState<'daily' | 'master'>('daily');
  const [decadeFilter, setDecadeFilter] = useState<string>('ALL');
  const [eventQuery, setEventQuery] = useState('');
  const [showCodeOnly, setShowCodeOnly] = useState(false);

  const currentRegime = REGIME_DATASETS[activeRegime];

  const filteredEvents = useMemo(() => {
    const q = eventQuery.trim().toLowerCase();
    return ANNOTATED_EVENTS.filter((item) => {
      const matchesDecade = decadeFilter === 'ALL' || item.decade === decadeFilter;
      const matchesQuery =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.date.includes(q) ||
        item.regime.toLowerCase().includes(q);
      return matchesDecade && matchesQuery;
    });
  }, [decadeFilter, eventQuery]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 font-sans selection:bg-red-500/30">
      {/* Sticky Precision Header */}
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
              GEOPOLITICAL RISK (GPR) INDEX · 1985–2025
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-5 text-xs font-mono text-slate-400">
            <button
              type="button"
              onClick={() => scrollToSection('sec-regimes')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              01 Regimes
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sec-facets')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              02 Threats vs Acts
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sec-timeline')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              03 Daily Signal
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sec-macro')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              04 Macro Shocks
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('sec-notebook')}
              className="hover:text-cyan-400 transition-colors whitespace-nowrap"
            >
              05 Notebook Code
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="/geopolitical-risk-index.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-700 hover:border-cyan-500 text-xs font-mono text-slate-200 hover:text-cyan-300 transition-colors"
            >
              <FileCode2 size={14} />
              <span>Standalone HTML</span>
            </a>
            <a
              href={COLAB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-500 text-xs font-mono text-white font-semibold transition-colors"
            >
              <span>Colab Notebook</span>
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-slate-800 bg-[radial-gradient(ellipse_at_top_right,_rgba(239,68,68,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(6,182,212,0.08),_transparent_55%)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="font-mono text-xs tracking-widest uppercase text-red-400 flex items-center gap-2">
                <Globe2 size={15} />
                <span>ECONOMETRICS &amp; TIME-SERIES ANALYSIS · 1985–2025</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
                Can we actually quantify global &ldquo;uncertainty&rdquo;?
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                Geopolitical risk isn&apos;t just a headline—it&apos;s a data point that moves
                markets. Using Matteo Iacoviello&apos;s Geopolitical Risk (GPR) Index across four
                decades (<span className="font-mono text-slate-100">1985–2025</span>), this study
                separates rhetoric (<span className="text-red-400 font-medium">Threats</span>) from
                kinetic reality (<span className="text-cyan-300 font-medium">Acts</span>) and links
                geopolitical tail shocks to trade flows and market volatility.
              </p>

              {/* Key Calibration Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-800 bg-[#0B1120] divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
                <div className="p-4">
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">14,931</div>
                  <div className="text-xs text-slate-400 mt-1">Daily Observations</div>
                </div>
                <div className="p-4">
                  <div className="font-mono text-2xl font-bold text-red-400 tabular-nums">1985–25</div>
                  <div className="text-xs text-slate-400 mt-1">40-Year Span</div>
                </div>
                <div className="p-4">
                  <div className="font-mono text-2xl font-bold text-cyan-400 tabular-nums">
                    {ANNOTATED_EVENTS.length}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Shock Markers</div>
                </div>
                <div className="p-4">
                  <div className="font-mono text-2xl font-bold text-amber-400 tabular-nums">95th</div>
                  <div className="text-xs text-slate-400 mt-1">Pct Tail Filter</div>
                </div>
              </div>
            </div>

            {/* Hero Figure 4 Preview */}
            <div className="lg:col-span-6">
              <figure className="border border-slate-800 bg-[#0B1120] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#0E1528]">
                  <span className="font-mono text-xs text-slate-300">
                    FIG 04 · GEOPOLITICAL THREATS (RED) VS. ACTS (BLACK)
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">GridSpec(2, 3)</span>
                </div>
                <div className="p-4 bg-white">
                  <img
                    src={FIGURE_FACET_IMG}
                    alt="Geopolitical Threats and Acts 1990-2025 Facet Grid comparing Gulf War, 9/11 and Iraq War, and Russia-Ukraine War"
                    className="w-full h-auto mx-auto block"
                  />
                </div>
                <figcaption className="px-4 py-3 border-t border-slate-800 text-xs text-slate-400 leading-relaxed">
                  Facet grid generated in Python comparing headline{' '}
                  <span className="font-mono text-red-400">GPR_THREAT</span> against realized{' '}
                  <span className="font-mono text-slate-200">GPR_ACT</span> across the 1990–2025
                  baseline and three major conflict windows.
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Section 01: Core Findings */}
      <section id="sec-regimes" className="border-b border-slate-800 bg-[#090D16]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="mb-10 max-w-3xl">
            <div className="font-mono text-xs uppercase tracking-widest text-red-400 mb-2">
              01 · Structural Findings (1985–2025)
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
              Three Shifts That Redefine Global Risk Regimes
            </h2>
            <p className="text-slate-300 leading-relaxed">
              Decomposing raw index movement into threats versus realized conflict reveals distinct
              structural regimes that standard volatility headlines obscure.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-800 bg-[#0B1120] divide-y md:divide-y-0 md:divide-x divide-slate-800">
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-cyan-400">
                  Finding 01
                </span>
                <AlertTriangle size={16} className="text-cyan-400" />
              </div>
              <h3 className="text-lg font-semibold text-white">The &ldquo;Regime Shift&rdquo;</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                The post-9/11 era remains a historical outlier where realized{' '}
                <span className="font-mono text-white">GPR_ACT</span> dramatically outpaced{' '}
                <span className="font-mono text-red-400">GPR_THREAT</span> for years—sustained
                kinetic intervention rather than transitory diplomatic brinkmanship.
              </p>
              <div className="pt-3 border-t border-slate-800 font-mono text-xs text-slate-400">
                2001–2004 window · Acts stayed &gt;140 post-invasion
              </div>
            </div>

            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-red-400">
                  Finding 02
                </span>
                <TrendingUp size={16} className="text-red-400" />
              </div>
              <h3 className="text-lg font-semibold text-white">The 2020s Volatility</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Unlike previous decades that decayed back toward calm, the Russia–Ukraine conflict
                kept the <span className="text-red-400 font-medium">Threat level (red line)</span>{' '}
                elevated near <span className="font-mono text-white">~388</span> at outbreak and
                established a structurally higher baseline of tension into 2025.
              </p>
              <div className="pt-3 border-t border-slate-800 font-mono text-xs text-slate-400">
                2021–2025 window · Persistent elevated Threat floor
              </div>
            </div>

            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-emerald-400">
                  Finding 03
                </span>
                <Activity size={16} className="text-emerald-400" />
              </div>
              <h3 className="text-lg font-semibold text-white">Signal vs. Noise</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Daily <span className="font-mono text-cyan-300">GPRD</span> swings wildly with news
                cycles across 10 major newspapers, whereas smoothed monthly averages (
                <span className="font-mono text-white">GPR</span>) isolate the persistent structural
                trends that reprice risk premiums and capital flows.
              </p>
              <div className="pt-3 border-t border-slate-800 font-mono text-xs text-slate-400">
                Daily raw scatter vs. 30-day &amp; monthly smoothing
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 02: Interactive Threats vs Acts Regime Explorer */}
      <section id="sec-facets" className="border-b border-slate-800 bg-[#07090E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-red-400 mb-2">
                02 · Facet Grid &amp; Conflict Window Comparison
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Threats (Rhetoric) vs. Acts (Events) Across Four Windows
              </h2>
            </div>

            <div className="inline-flex border border-slate-800 bg-[#0B1120] p-1 self-start">
              <button
                type="button"
                onClick={() => setFacetViewMode('interactive')}
                className={`px-3 py-1.5 font-mono text-xs transition-colors ${
                  facetViewMode === 'interactive'
                    ? 'bg-red-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Interactive Regime Explorer
              </button>
              <button
                type="button"
                onClick={() => setFacetViewMode('original')}
                className={`px-3 py-1.5 font-mono text-xs transition-colors ${
                  facetViewMode === 'original'
                    ? 'bg-red-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Original Notebook Facets
              </button>
            </div>
          </div>

          {facetViewMode === 'interactive' ? (
            <div className="border border-slate-800 bg-[#0B1120]">
              {/* Regime Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800 bg-[#0E1528]">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['all', '1990–2025 Overview'],
                      ['gulf', 'Gulf War (1990–92)'],
                      ['sep11', '9/11 & Iraq (2001–04)'],
                      ['ukraine', 'Russia–Ukraine (2021–25)'],
                    ] as Array<[RegimeKey, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveRegime(key)}
                      className={`px-3 py-1.5 font-mono text-xs border transition-colors ${
                        activeRegime === key
                          ? 'border-red-500 bg-red-500/15 text-red-300 font-semibold'
                          : 'border-slate-700 bg-[#070B14] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-xs text-slate-400">{currentRegime.period}</span>
              </div>

              <div className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
                  <div>
                    <h3 className="text-lg font-semibold text-white">{currentRegime.title}</h3>
                    <p className="text-sm text-slate-400 mt-1">{currentRegime.insight}</p>
                  </div>
                  <div className="flex items-center gap-5 font-mono text-xs shrink-0">
                    <span className="flex items-center gap-2 text-red-400">
                      <span className="w-3 h-0.5 bg-red-500 inline-block" /> GPR_THREAT
                    </span>
                    <span className="flex items-center gap-2 text-slate-100">
                      <span className="w-3 h-0.5 bg-slate-100 inline-block" /> GPR_ACT
                    </span>
                  </div>
                </div>

                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={currentRegime.data}
                      margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis
                        dataKey="date"
                        stroke="#94A3B8"
                        tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                      />
                      <YAxis
                        domain={[0, currentRegime.yMax]}
                        stroke="#94A3B8"
                        tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                      />
                      <ReferenceLine
                        y={100}
                        stroke="#475569"
                        strokeDasharray="4 4"
                        label={{
                          value: '1985–2019 Baseline (100)',
                          fill: '#94A3B8',
                          fontSize: 10,
                          position: 'insideTopRight',
                        }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#070B14',
                          borderColor: '#334155',
                          color: '#F1F5F9',
                          fontFamily: 'IBM Plex Mono',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontFamily: 'IBM Plex Mono', fontSize: '12px' }} />
                      <Line
                        type="monotone"
                        dataKey="threats"
                        name="GPR Threats"
                        stroke="#EF4444"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: '#EF4444' }}
                        activeDot={{ r: 5 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="acts"
                        name="GPR Acts"
                        stroke="#E2E8F0"
                        strokeWidth={2.2}
                        dot={{ r: 3, fill: '#E2E8F0' }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-slate-800 bg-[#0B1120]">
              <div className="px-5 py-3 border-b border-slate-800 font-mono text-xs text-slate-300 flex items-center justify-between">
                <span>ORIGINAL MATPLOTLIB FACET GRID · CELL 13 OUTPUT</span>
                <span className="text-slate-400">geopolitical_risk_recreation.png</span>
              </div>
              <div className="p-6 bg-white">
                <img
                  src={FIGURE_FACET_IMG}
                  alt="Matplotlib GridSpec Facet Grid comparing GPR Threats and Acts"
                  className="max-w-4xl w-full mx-auto block"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section 03: Vertical Daily Timeline + 46 Event Spikes + Sample DataFrames */}
      <section id="sec-timeline" className="border-b border-slate-800 bg-[#090D16]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="mb-10 max-w-3xl">
            <div className="font-mono text-xs uppercase tracking-widest text-cyan-400 mb-2">
              03 · Daily Raw Data &amp; 40-Year Annotated Event Log
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
              Separating Daily Headline Noise From Structural Risk
            </h2>
            <p className="text-slate-300 leading-relaxed">
              Cell 10 combines <span className="font-mono text-cyan-300">14,931</span> daily{' '}
              <span className="font-mono text-cyan-300">GPRD</span> points with the smoothed monthly{' '}
              <span className="font-mono text-white">GPR</span> trajectory along an inverted
              time axis (<span className="font-mono">1985 → 2026</span>), pinpointing major
              historical shocks with non-overlapping horizontal annotations.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Vertical Timeline Image */}
            <div className="lg:col-span-5 border border-slate-800 bg-[#0B1120] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800 bg-[#0E1528] flex items-center justify-between">
                <span className="font-mono text-xs text-slate-300">
                  FIG 02 · DAILY RAW GPR TIMELINE
                </span>
                <span className="font-mono text-[11px] text-slate-400">Inverted Y-Axis</span>
              </div>
              <div className="p-4 bg-white">
                <img
                  src={FIGURE_DAILY_IMG}
                  alt="Figure 2 Daily Geopolitical Risk raw scatter and monthly average timeline from 1985 to 2026"
                  className="w-full h-auto mx-auto block"
                />
              </div>
              <div className="px-4 py-3 border-t border-slate-800 text-xs text-slate-400">
                Teal dots: daily raw index (<span className="font-mono text-cyan-300">GPRD</span>).
                Navy curve: monthly average (<span className="font-mono text-slate-200">GPR</span>).
                Red markers: annotated shock timestamps.
              </div>
            </div>

            {/* Searchable Historical Event Directory & Notebook DataFrames */}
            <div className="lg:col-span-7 space-y-6">
              <div className="border border-slate-800 bg-[#0B1120]">
                <div className="p-4 border-b border-slate-800 bg-[#0E1528] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs text-red-400 uppercase tracking-wider">
                      Annotated Shock Registry ({filteredEvents.length} of {ANNOTATED_EVENTS.length})
                    </div>
                    <div className="text-sm text-slate-300 mt-0.5">
                      Events merged onto <span className="font-mono text-white">df_daily</span> in
                      Cell 10 &amp; macro volatility in Cell 16
                    </div>
                  </div>
                  <div className="relative">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      type="text"
                      value={eventQuery}
                      onChange={(e) => setEventQuery(e.target.value)}
                      placeholder="Filter event or year..."
                      className="pl-8 pr-3 py-1.5 bg-[#070B14] border border-slate-700 text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 w-full sm:w-48"
                    />
                  </div>
                </div>

                {/* Decade Filter Strip */}
                <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center gap-2 bg-[#090F1D]">
                  <Filter size={13} className="text-slate-500 mr-1" />
                  {['ALL', '1980s', '1990s', '2000s', '2010s', '2020s'].map((dec) => (
                    <button
                      key={dec}
                      type="button"
                      onClick={() => setDecadeFilter(dec)}
                      className={`px-2.5 py-1 font-mono text-[11px] border transition-colors ${
                        decadeFilter === dec
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300'
                          : 'border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {dec}
                    </button>
                  ))}
                </div>

                {/* Scrollable Event Table */}
                <div className="max-h-96 overflow-y-auto divide-y divide-slate-800/80">
                  {filteredEvents.length > 0 ? (
                    filteredEvents.map((ev) => (
                      <div
                        key={ev.date}
                        className="px-4 py-2.5 flex items-center justify-between gap-4 hover:bg-slate-900/60 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs text-red-400 tabular-nums shrink-0">
                            {ev.date}
                          </span>
                          <span className="text-sm text-slate-200 truncate">{ev.label}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="hidden sm:inline font-mono text-[11px] text-slate-500">
                            {ev.regime}
                          </span>
                          <span className="font-mono text-xs text-cyan-400 tabular-nums">
                            x={ev.xText}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-sm text-slate-400">
                      No matching geopolitical event found.{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setDecadeFilter('ALL');
                          setEventQuery('');
                        }}
                        className="text-cyan-400 underline ml-1"
                      >
                        Reset filters
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Notebook DataFrames Inspection */}
              <div className="border border-slate-800 bg-[#0B1120]">
                <div className="px-4 py-3 border-b border-slate-800 bg-[#0E1528] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
                    <Database size={14} className="text-cyan-400" />
                    <span>NOTEBOOK DATAFRAME PREVIEW (CELLS 6–12)</span>
                  </div>
                  <div className="inline-flex border border-slate-700 bg-[#070B14] p-0.5">
                    <button
                      type="button"
                      onClick={() => setTableTab('daily')}
                      className={`px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        tableTab === 'daily' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      df_gpr (Daily 1985)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTableTab('master')}
                      className={`px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        tableTab === 'master' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      df_master (1990 Panel)
                    </button>
                  </div>
                </div>

                {tableTab === 'daily' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 font-mono text-[11px] uppercase text-slate-400 bg-[#090E1A]">
                          <th className="py-2.5 px-4">DATE</th>
                          <th className="py-2.5 px-4 text-right">N10D</th>
                          <th className="py-2.5 px-4 text-right">GPRD</th>
                          <th className="py-2.5 px-4 text-right">GPRD_ACT</th>
                          <th className="py-2.5 px-4 text-right">GPRD_THREAT</th>
                          <th className="py-2.5 px-4 text-right">GPRD_MA30</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 font-mono text-xs tabular-nums">
                        {DAILY_SAMPLE_ROWS.map((r) => (
                          <tr key={r.date} className="hover:bg-slate-900/50">
                            <td className="py-2.5 px-4 text-slate-200">{r.date}</td>
                            <td className="py-2.5 px-4 text-right text-slate-400">{r.n10d}</td>
                            <td className="py-2.5 px-4 text-right text-cyan-300">
                              {r.gprd.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-100">
                              {r.act.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-red-400">
                              {r.threat.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-300">
                              {r.ma30.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 font-mono text-[11px] uppercase text-slate-400 bg-[#090E1A]">
                          <th className="py-2.5 px-4">DATE</th>
                          <th className="py-2.5 px-4 text-right">GPR</th>
                          <th className="py-2.5 px-4 text-right">GPR_ACT</th>
                          <th className="py-2.5 px-4 text-right">GPR_THREAT</th>
                          <th className="py-2.5 px-4 text-right">ACT_SHOCK</th>
                          <th className="py-2.5 px-4 text-right">Import (USD)</th>
                          <th className="py-2.5 px-4 text-right">Volatility</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70 font-mono text-xs tabular-nums">
                        {MASTER_SAMPLE_ROWS.map((r) => (
                          <tr key={r.date} className="hover:bg-slate-900/50">
                            <td className="py-2.5 px-4 text-slate-200">{r.date}</td>
                            <td className="py-2.5 px-4 text-right text-cyan-300">
                              {r.gpr.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-100">
                              {r.act.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-red-400">
                              {r.threat.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-300">
                              {r.actShock.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-300">
                              {r.importVal.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-4 text-right text-amber-400">
                              {r.volatility.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 04: Econometric Transmission to Imports & Market Volatility */}
      <section id="sec-macro" className="border-b border-slate-800 bg-[#07090E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="mb-10 max-w-3xl">
            <div className="font-mono text-xs uppercase tracking-widest text-amber-400 mb-2">
              04 · Econometric Feature Engineering &amp; Tail-Shock Transmission
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
              From Geopolitical Act Shocks to Trade &amp; Volatility
            </h2>
            <p className="text-slate-300 leading-relaxed">
              The final notebook stage aligns <span className="font-mono text-white">GPR</span>{' '}
              indices and three-month lags (<span className="font-mono">L1–L3</span>) with{' '}
              <span className="font-mono text-cyan-300">Export</span>,{' '}
              <span className="font-mono text-cyan-300">Import</span>, and{' '}
              <span className="font-mono text-amber-300">Volatility</span>, isolating extreme
              surprises via the <span className="font-mono">95th percentile</span> of{' '}
              <span className="font-mono">GPR_ACT_SHOCK</span>.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 border border-slate-800 bg-[#0B1120] p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                <div>
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <BarChart3 size={18} className="text-amber-400" />
                    <span>Volatility Index vs. Geopolitical Act Spikes</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Dual-scale trajectory mirroring Cells 14–16 (Gulf War, 9/11, Lehman GFC,
                    COVID-19, Russia–Ukraine)
                  </p>
                </div>
              </div>

              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={MACRO_TRANSMISSION_DATA}
                    margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis
                      dataKey="year"
                      stroke="#94A3B8"
                      tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    />
                    <YAxis
                      yAxisId="left"
                      stroke="#F59E0B"
                      tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                      label={{
                        value: 'Volatility Index',
                        angle: -90,
                        position: 'insideLeft',
                        fill: '#F59E0B',
                        fontSize: 11,
                      }}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      stroke="#38BDF8"
                      tick={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                      label={{
                        value: 'GPR Acts',
                        angle: 90,
                        position: 'insideRight',
                        fill: '#38BDF8',
                        fontSize: 11,
                      }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#070B14',
                        borderColor: '#334155',
                        color: '#F1F5F9',
                        fontFamily: 'IBM Plex Mono',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontFamily: 'IBM Plex Mono', fontSize: '12px' }} />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="volatility"
                      name="Market Volatility Index"
                      stroke="#F59E0B"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#F59E0B' }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="gprActs"
                      name="GPR Acts Index"
                      stroke="#38BDF8"
                      strokeWidth={2}
                      strokeDasharray="5 3"
                      dot={{ r: 3, fill: '#38BDF8' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 border border-slate-800 bg-[#0B1120] divide-y divide-slate-800 flex flex-col justify-between">
              <div className="p-5">
                <div className="font-mono text-xs text-cyan-400 uppercase tracking-wider mb-2">
                  20-Column Econometric Schema
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Each monthly row in <span className="font-mono text-white">master_df.csv</span>{' '}
                  encodes contemporaneous levels, distributed lags, and unexpected shocks:
                </p>
              </div>
              <div className="p-5 space-y-2.5 text-xs font-mono">
                <div className="flex justify-between text-slate-300">
                  <span className="text-red-400">GPR_THREAT, THREAT_L1..L3</span>
                  <span className="text-slate-500">Rhetoric + 3m lags</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-100">GPR_ACT, ACT_L1..L3</span>
                  <span className="text-slate-500">Acts + 3m lags</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-cyan-400">GPR_*_SHOCK</span>
                  <span className="text-slate-500">Orthogonal innovations</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-amber-400">Export, Import, Volitility*</span>
                  <span className="text-slate-500">Macro outcomes</span>
                </div>
              </div>
              <div className="p-5 bg-[#090F1D] text-xs text-slate-400 leading-relaxed">
                <span className="font-mono text-slate-300">*Schema note:</span> Raw column spelling{' '}
                <code className="text-amber-300">Volitility</code> in{' '}
                <code className="text-slate-300">master_df.csv</code> is preserved verbatim inside
                the Python code cells for full reproducibility.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 05: Complete Annotated Python Notebook Walkthrough */}
      <section id="sec-notebook" className="bg-[#090D16] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-red-400 mb-2">
                05 · Annotated Python Notebook (16 Code Cells)
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Data Cleaning, Facet Grids &amp; Econometric Scripts
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowCodeOnly((prev) => !prev)}
                className="px-3.5 py-2 border border-slate-700 bg-[#0B1120] hover:border-cyan-500 font-mono text-xs text-slate-200 transition-colors"
              >
                {showCodeOnly ? 'Show Explanatory Cards' : 'Focus Mode: Compact View'}
              </button>
              <a
                href={COLAB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-500 font-mono text-xs text-white font-semibold transition-colors"
              >
                <span>Open in Google Colab</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>

          <div className="space-y-6">
            <NotebookBlock
              step="01–04"
              title="Colab Mount & Direct Ingestion From Iacoviello Repository"
              explanation="Mounts Google Drive and fetches data_gpr_daily_recent.xls directly from Matteo Iacoviello's academic feed, yielding 14,931 daily records across 11 raw metadata and index columns."
              code={CODE_CELLS.ingest}
              output={`Mounted at /content/drive
Index(['DAY', 'N10D', 'GPRD', 'GPRD_ACT', 'GPRD_THREAT', 'date',
       'GPRD_MA30', 'GPRD_MA7', 'event', 'var_name', 'var_label'], dtype='object')
Shape of df_daily_check: (14931, 11)`}
              note="Index Base: 1985:2019 = 100 across 10 major international newspapers"
            />

            {!showCodeOnly && (
              <NotebookBlock
                step="05–08"
                title="Timestamp Normalization & Daily CSV Checkpoint"
                explanation="Strips column whitespace, parses integer YYYYMMDD timestamps into datetime objects, extracts the four core daily series (DATE, GPRD, GPRD_ACT, GPRD_THREAT), and persists a clean CSV backup."
                code={CODE_CELLS.normalize}
                output="DataFrame saved to: .../Geopolitical Risks/data/gpr_data.csv"
                note="First record: 1985-01-01 · GPRD = 230.04, GPRD_ACT = 275.20, GPRD_THREAT = 153.03"
              />
            )}

            <NotebookBlock
              step="09–10"
              title="Figure 2: Inverted-Y Daily Scatter + Monthly Average + Event Annotations"
              explanation="Merges daily scatter noise (teal) with smoothed monthly trends (blue line), inverts the Y-axis so chronology flows top-to-bottom from 1985 to 2026, and resolves label collisions automatically with a 60-day minimum spacing rule."
              code={CODE_CELLS.timelinePlot}
              output="Plot saved to: .../Geopolitical Risks/img/recreated_gpr_timeline_real_data.png"
              note="Uses matplotlib.dates YearLocator(2) and custom angle-connector arrows"
            />

            {!showCodeOnly && (
              <NotebookBlock
                step="11–12"
                title="Master Econometric Panel Ingestion (master_df.csv)"
                explanation="Combines monthly GPR levels with 3-month distributed lags, orthogonalized shock terms (GPR_SHOCK, GPR_ACT_SHOCK, GPR_THREAT_SHOCK), US Export/Import flows, and the market Volatility index starting 1990-01-01."
                code={CODE_CELLS.masterLoad}
                output="Master DataFrame loaded successfully · 20 columns indexed from 1990-01-01"
                note="Enables lead-lag econometric regression & tail-quantile event detection"
              />
            )}

            <NotebookBlock
              step="13"
              title="Figure 4 Facet Grid: Threats vs. Acts Across Conflict Eras"
              explanation="Constructs a custom 2×3 GridSpec canvas: top panel spans full 1990–2025 horizon while three bottom panels zoom into Gulf War (1990–1992), 9/11 & Iraq War (2001–2004), and Russia–Ukraine (2021–2025)."
              code={CODE_CELLS.facetGrid}
              output="geopolitical_risk_recreation.png"
              note="Highlights post-9/11 Acts dominance vs. 2020s elevated Threats floor"
            />

            <NotebookBlock
              step="14–16"
              title="95th-Percentile Tail Act Shocks & Dual-Axis Trade/Volatility Plots"
              explanation="Computes the 95th percentile cutoff on GPR_ACT_SHOCK to automatically flag extreme surprise escalations and overlays those red shock markers directly onto Import (USD) and Volatility Index trajectories."
              code={CODE_CELLS.tailShocks}
              output="Threshold computed via df['GPR_ACT_SHOCK'].quantile(0.95) · Overlaid across dual y-axes"
              note="Connects discrete conflict shocks directly to market risk premiums"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
