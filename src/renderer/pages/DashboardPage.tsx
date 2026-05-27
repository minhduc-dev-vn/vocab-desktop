import type { DashboardStats, VocabularyItem } from "../../shared/types";
import { PageHeader } from "../components/PageHeader";
import { StatCard } from "../components/StatCard";

interface DashboardPageProps {
  stats: DashboardStats | null;
  dueWords: VocabularyItem[];
  onRefresh: () => Promise<void>;
}

export const DashboardPage = ({ stats, dueWords, onRefresh }: DashboardPageProps) => {
  return (
    <section className="page fade-in">
      <PageHeader
        title="Tổng quan"
        description="Thống kê nhanh tiến độ học tập hôm nay."
        action={
          <button className="ghost-btn" onClick={() => void onRefresh()}>
            Làm mới
          </button>
        }
      />

      <div className="stats-grid">
        <StatCard title="Tổng số từ" value={stats?.totalWords ?? 0} accent="sky" />
        <StatCard title="Cần ôn hôm nay" value={stats?.dueToday ?? 0} accent="amber" />
        <StatCard title="Chuỗi ngày học" value={`${stats?.streakDays ?? 0} ngày`} accent="mint" />
        <StatCard title="Độ chính xác" value={`${stats?.accuracy ?? 0}%`} accent="rose" />
      </div>

      <div className="panel">
        <h3>Từ cần ôn sắp tới</h3>
        {dueWords.length === 0 ? (
          <p className="muted">Hiện tại chưa có thẻ nào cần ôn. Bạn đang làm rất tốt.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Từ</th>
                <th>Nghĩa</th>
                <th>Từ loại</th>
                <th>Chủ đề</th>
              </tr>
            </thead>
            <tbody>
              {dueWords.slice(0, 8).map((item) => (
                <tr key={item.id}>
                  <td>{item.word}</td>
                  <td>{item.meaning}</td>
                  <td>{item.partOfSpeech || "-"}</td>
                  <td>{item.tags.join(", ") || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
