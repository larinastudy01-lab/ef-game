// Isolated audit bundle only. Uses production modules against loopback services.
import "./ari-audio-browser-entry";
import React from "react";
import { createRoot } from "react-dom/client";
import { supabase } from "../src/lib/supabaseClient";
import { readClinicalPages, verifyClinicalCloudRecords } from "../src/lib/clinicalRecordIntegrity";
import { describeRecord } from "../src/utils/professionalMetrics";
import { ProfessionalRecords } from "../src/components/professional/ProfessionalRecords";
let root;
window.medicalIntegrityAudit = {
  async read(id) {
    const rows = await readClinicalPages(supabase, "game_results", "*", query => query.eq("id", id));
    const verified = await verifyClinicalCloudRecords(supabase, rows);
    return verified.map(raw => ({ id: raw.id, raw, gameKey: raw.game_id, gameName: raw.game_id, type: raw.mode, trials: raw.payload?.trials || [] }));
  },
  async render(id) {
    const records = await this.read(id);
    let host = document.getElementById("medical-audit");
    if (!host) { host=document.createElement("div"); host.id="medical-audit"; document.body.append(host); root=createRoot(host); }
    root.render(<ProfessionalRecords records={records} selectedIds={[]} onToggle={()=>{}} onOpen={()=>{}} onExport={()=>{}}/>);
    return records.map(record => describeRecord(record).dataIntegrity);
  },
  async login(account) {
    const { error }=await supabase.auth.signInWithPassword(account);
    if(error)throw error;
  },
};
