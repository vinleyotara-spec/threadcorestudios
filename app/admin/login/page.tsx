import { LoginForm } from "@/components/admin/LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5 py-12">
      <h1 className="text-2xl font-semibold text-ink">Threadcore admin</h1>
      <p className="mt-2 text-sm text-muted">Sign in to message your clients.</p>
      <LoginForm />
    </div>
  );
}
