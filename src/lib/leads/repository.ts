import type { Lead, LeadStatus, NewLead } from "./types";
import {
  createLead,
  listLeads,
  updateLeadStatus,
  deleteLead,
} from "./leads.functions";
import { getPin } from "./pin";

/** Data access contract for leads. */
export interface LeadRepository {
  list(): Promise<Lead[]>;
  create(input: NewLead): Promise<void>;
  updateStatus(id: string, status: LeadStatus): Promise<void>;
  deleteWithPin(id: string, pin: string): Promise<void>;
}

/** Lovable Cloud adapter. */
export const leadRepository: LeadRepository = {
  list: () => listLeads({ data: { pin: getPin() } }),

  async create(input) {
    await createLead({ data: input as never });
  },

  async updateStatus(id, status) {
    await updateLeadStatus({ data: { pin: getPin(), id, status } });
  },

  async deleteWithPin(id, pin) {
    await deleteLead({ data: { pin, id } });
  },
};
