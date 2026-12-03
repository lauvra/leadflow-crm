import type { Lead, LeadStatus, NewLead } from "./types";
import {
  createLead,
  listLeads,
  updateLeadStatus,
  deleteLead,
} from "./leads.functions";
import { getPin } from "./pin";

/** Data access contract for leads. The UI only talks to this interface. */
export interface LeadRepository {
  list(): Promise<Lead[]>;
  create(input: NewLead): Promise<void>;
  updateStatus(id: string, status: LeadStatus): Promise<void>;
  delete(id: string): Promise<void>;
}

/** Lovable Cloud adapter: all reads/writes go through server functions; inbox calls carry the PIN. */
export const leadRepository: LeadRepository = {
  list: () => listLeads({ data: { pin: getPin() } }),
  async create(input) {
    await createLead({ data: input as never });
  },
  async updateStatus(id, status) {
    await updateLeadStatus({ data: { pin: getPin(), id, status } });
  },
  async delete(id) {
    await deleteLead({ data: { pin: getPin(), id } });
  },
};
