import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth, signOut } from "@/lib/auth";

const ADMIN_SIGN_IN_PATH = "/admin/sign-in";
const ADMIN_DEFAULT_ROUTE = "/admin/products";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    redirect(ADMIN_SIGN_IN_PATH);
  }

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: ADMIN_SIGN_IN_PATH });
  }

  return (
    <div className="admin-shell">
      <header className="admin-shell__header">
        <div>
          <h1 className="admin-shell__brand">管理ダッシュボード</h1>
          <p className="admin-shell__subtitle">{session.user.email}</p>
        </div>
        <nav className="admin-shell__nav">
          <Link href={ADMIN_DEFAULT_ROUTE}>商品管理</Link>
          <Link href="/admin/analytics">分析</Link>
          <form action={handleSignOut}>
            <button type="submit">サインアウト</button>
          </form>
        </nav>
      </header>
      <div className="admin-shell__content">{children}</div>
    </div>
  );
}
