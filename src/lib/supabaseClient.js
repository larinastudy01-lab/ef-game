import { createClient } from "@supabase/supabase-js"
import { measurePhase } from "./performance"
import { reliableFetch } from "./reliableFetch"

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: (...args) => measurePhase("api.transport", () => reliableFetch(...args)) },
})
