import { LanguageCode } from "@prisma/client";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

import { locales } from "@/app/i18n/settings";
import { toggleProductPublish } from "@/app/admin/products/actions";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MANAGE_ROLES = new Set(["OWNER", "EDITOR"]);

export default async function AdminProductsPage() {
  const session = await auth();
  const canManage = Boolean(session?.user?.role && MANAGE_ROLES.has(session.user.role));

  const products = await prisma.product.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      translations: {
        select: {
          languageCode: true,
          name: true,
        },
      },
    },
  });

  const totalProducts = products.length;
  const publishedProducts = products.filter((product) => product.isPublished).length;

  return (
    <section className="admin-products">
      <header className="admin-products__header">
        <div>
          <h2>商品管理</h2>
          <p className="admin-products__subtitle">
            公開済み {publishedProducts} 件 / 総数 {totalProducts} 件
          </p>
        </div>
        <p className="admin-products__hint">
          各商品は以下のロケールで自動的に公開されます: {locales.join(", ")}
        </p>
      </header>

      {products.length === 0 ? (
        <div className="admin-card">
          <p>まだ商品が登録されていません。Prisma コンソールやシードスクリプトで商品を作成してください。</p>
        </div>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>商品名</th>
                <th>スラッグ</th>
                <th>状態</th>
                <th>更新日時</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const primaryTranslation =
                  product.translations.find(
                    (translation) => translation.languageCode === LanguageCode.JA,
                  ) ?? product.translations[0];

                const displayName = primaryTranslation?.name ?? product.slug;

                const updatedAtLabel = formatDistanceToNow(product.updatedAt, {
                  addSuffix: true,
                  locale: ja,
                });

                return (
                  <tr key={product.id}>
                    <td>
                      <span className="admin-table__primary">{displayName}</span>
                      <span className="admin-table__secondary">
                        翻訳 {product.translations.length} 件
                      </span>
                    </td>
                    <td>
                      <code className="admin-table__code">{product.slug}</code>
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          product.isPublished ? "status-badge--published" : "status-badge--draft"
                        }`}
                      >
                        {product.isPublished ? "公開中" : "下書き"}
                      </span>
                    </td>
                    <td>
                      <span className="admin-table__secondary">{updatedAtLabel}</span>
                    </td>
                    <td>
                      {canManage ? (
                        <form action={toggleProductPublish}>
                          <input type="hidden" name="productId" value={product.id} />
                          <input
                            type="hidden"
                            name="publish"
                            value={(!product.isPublished).toString()}
                          />
                          <button
                            type="submit"
                            className="admin-action-button"
                            aria-label={
                              product.isPublished
                                ? `${displayName}を非公開にする`
                                : `${displayName}を公開する`
                            }
                          >
                            {product.isPublished ? "非公開にする" : "公開する"}
                          </button>
                        </form>
                      ) : (
                        <span className="admin-table__secondary">閲覧のみ</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
