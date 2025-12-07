import { format } from "date-fns";
import { ja } from "date-fns/locale";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function AdminAnalyticsPage() {
  const session = await auth();
  const userEmail = session?.user?.email ?? "ゲスト";

  const metricTotals = await prisma.productAnalytics.groupBy({
    by: ["metric"],
    _sum: { value: true },
    _count: { value: true },
  });

  const recentEvents = await prisma.productAnalytics.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      product: {
        select: {
          slug: true,
        },
      },
    },
  });

  const hasAnalytics = metricTotals.length > 0;

  return (
    <section className="admin-analytics">
      <header className="admin-analytics__header">
        <div>
          <h2>分析ダッシュボード</h2>
          <p className="admin-analytics__subtitle">
            {userEmail} さん向けの最新メトリクス概要です。
          </p>
        </div>
        <p className="admin-analytics__hint">
          Prisma ProductAnalytics テーブルからの集計値を表示しています。実データが登録されると自動で更新されます。
        </p>
      </header>

      <section className="admin-analytics__cards">
        {hasAnalytics ? (
          metricTotals.map((metric) => (
            <article key={metric.metric} className="admin-card admin-card--metric">
              <h3>{metric.metric}</h3>
              <p className="admin-card__value">{metric._sum.value?.toLocaleString() ?? "0"}</p>
              <p className="admin-card__note">レコード数: {metric._count.value}</p>
            </article>
          ))
        ) : (
          <article className="admin-card">
            <h3>まだ分析データがありません</h3>
            <p>
              ProductAnalytics テーブルに値を登録すると、ここに指標サマリーが表示されます。
              Supabase コンソールやシードスクリプトでテストデータを投入してみてください。
            </p>
          </article>
        )}
      </section>

      <section className="admin-card admin-card--full">
        <h3>最新イベント</h3>
        {recentEvents.length === 0 ? (
          <p>イベントが登録されていません。</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table admin-table--compact">
              <thead>
                <tr>
                  <th>日時</th>
                  <th>商品</th>
                  <th>指標</th>
                  <th>値</th>
                  <th>期間</th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.map((event) => (
                  <tr key={event.id}>
                    <td>
                      {format(event.createdAt, "yyyy/MM/dd HH:mm", {
                        locale: ja,
                      })}
                    </td>
                    <td>
                      <code className="admin-table__code">{event.product?.slug ?? "不明"}</code>
                    </td>
                    <td>{event.metric}</td>
                    <td>{event.value.toLocaleString()}</td>
                    <td>
                      {format(event.windowStart, "MM/dd", { locale: ja })} -{" "}
                      {format(event.windowEnd, "MM/dd", { locale: ja })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
