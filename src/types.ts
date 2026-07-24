export type RedirectStatus = 302 | 307;

export interface LinkDefinition {
  destination: string;
  status?: RedirectStatus;
  defaults?: Readonly<Record<string, string>>;
}

export type LinkMap = Readonly<Record<string, Readonly<LinkDefinition>>>;

export interface ResolvedLink {
  slug: string;
  destination: URL;
  status: RedirectStatus;
}

export interface ClickEvent {
  slug: string;
  destinationHost: string;
  status: RedirectStatus;
  timestamp: number;
}

export interface AnalyticsDataset {
  writeDataPoint(event: {
    blobs?: string[];
    doubles?: number[];
    indexes?: string[];
  }): void;
}

export interface Env {
  CLICKS?: AnalyticsDataset;
}
