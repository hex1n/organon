export interface Req {
  userId: string;
  /** Header names are lower-cased by the server before handlers see them. */
  headers: Record<string, string>;
  body: unknown;
}

export interface Res {
  status: number;
  body: unknown;
}

export type Handler = (req: Req) => Promise<Res>;
