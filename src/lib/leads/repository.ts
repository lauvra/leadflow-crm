import type { Lead, LeadStatus, NewLead } from "./types";

/**
 * Data access contract for leads. The UI only talks to this interface, so swapping the
 * temporary browser adapter for a Supabase adapter is a one-file change.
 */
export interface LeadRepository {
  list(): Promise<Lead[]>;
  create(input: NewLead): Promise<Lead>;
  updateStatus(id: string, status: LeadStatus): Promise<void>;
}

const KEY = "leadflow.leads";
const read = (): Lead[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Lead[]; } catch { return []; }
};
const write = (l: Lead[]) => localStorage.setItem(KEY, JSON.stringify(l));
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Temporary adapter: stores leads in this browser only, until the database is connected. */
export const browserLeadRepository: LeadRepository = {
  async list() {
    return read().sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async create(input) {
    await delay(700);
    const lead: Lead = { ...input, id: crypto.randomUUID(), status: "new", ai_rating: null, created_at: new Date().toISOString() };
    write([lead, ...read()]);
    return lead;
  },
  async updateStatus(id, status) {
    write(read().map((l) => (l.id === id ? { ...l, status } : l)));
  },
};

export const leadRepository: LeadRepository = browserLeadRepository;
