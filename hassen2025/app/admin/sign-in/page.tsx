import { redirect } from "next/navigation";

import { auth, signIn } from "@/lib/auth";

const DEFAULT_REDIRECT = "/admin/products";

export default async function AdminSignInPage({
  searchParams,
}: {
  searchParams?: { [key: string]: string | string[] | undefined };
}) {
  const session = await auth();
  if (session?.user) {
    redirect(DEFAULT_REDIRECT);
  }

  const error = normalizeError(searchParams?.error);
  const callbackUrlParam = searchParams?.callbackUrl;
  const callbackUrl =
    typeof callbackUrlParam === "string" && callbackUrlParam.length > 0
      ? callbackUrlParam
      : DEFAULT_REDIRECT;

  async function handleSignIn(formData: FormData) {
    "use server";
    const email = formData.get("email");
    const password = formData.get("password");

    if (typeof email !== "string" || typeof password !== "string") {
      redirect(`/admin/sign-in?error=MissingCredentials&callbackUrl=${encodeURIComponent(callbackUrl)}`);
    }

    await signIn("admin-credentials", {
      email,
      password,
      redirectTo: callbackUrl,
    });
  }

  return (
    <main className="admin-auth">
      <h1>管理者サインイン</h1>
      <form className="admin-auth__form" action={handleSignIn}>
        <label className="admin-auth__label">
          メールアドレス
          <input type="email" name="email" required className="admin-auth__input" autoComplete="email" />
        </label>
        <label className="admin-auth__label">
          パスワード
          <input type="password" name="password" required className="admin-auth__input" autoComplete="current-password" />
        </label>
        {error && <p className="admin-auth__error" role="alert">{error}</p>}
        <button type="submit" className="admin-auth__submit">
          サインイン
        </button>
      </form>
    </main>
  );
}

function normalizeError(errorParam: string | string[] | undefined) {
  const error = Array.isArray(errorParam) ? errorParam[0] : errorParam;
  if (!error) {
    return null;
  }

  switch (error) {
    case "CredentialsSignin":
      return "メールアドレスまたはパスワードが正しくありません。";
    case "MissingCredentials":
      return "メールアドレスとパスワードを入力してください。";
    default:
      return "サインインに失敗しました。時間をおいて再度お試しください。";
  }
}
