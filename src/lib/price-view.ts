export type PriceView = {
  metric: string;
  label: string;
  unit: string;
  currency: string;
  region: string;
  value: number;
  change: number;
  changePercent: number;
  history: { value: number; date: string }[];
};

export type PriceSnapshot = {
  updatedAt: string;
  series: PriceView[];
};
