import { supabase } from "../lib/supabase";

export async function fetchReports() {
  const { data, error } = await supabase
    .from("reportes")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createReport(report) {
  const { data, error } = await supabase
    .from("reportes")
    .insert(report)
    .select()
    .single();
  if (error) throw error;
  return data;
}
