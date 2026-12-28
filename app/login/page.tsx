import LoginForm from "@/components/LoginForm";
import { areAccountsEnabled } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return <LoginForm accountsEnabled={areAccountsEnabled()} />;
}
