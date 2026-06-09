import { PostAnnouncement } from "@/components/actions";
import { Pill, ScreenHead } from "@/components/ui";
import { getAnnouncements } from "@/lib/data/live";

export default async function AnnouncementsPage() {
  const { rows } = await getAnnouncements();

  return (
    <section className="screen">
      <ScreenHead
        eyebrow="Announcements"
        title="Post once, the whole team sees it."
        sub="Company-wide updates with read tracking — posted straight to your database."
        status={
          <>
            <Pill tone="success">Live</Pill>
            <Pill tone="lav">{rows.length} posts</Pill>
          </>
        }
      />

      <div className="card">
        <div className="card-head">
          <div>
            <h3>Announcement feed</h3>
            <p>Read receipts show how many people saw each post.</p>
          </div>
          <PostAnnouncement />
        </div>
        <div className="list">
          {rows.map((a) => (
            <div key={a.id} className="row">
              <div className="module-icon" style={{ margin: 0 }}>
                📣
              </div>
              <div className="grow">
                <div className="name">{a.title}</div>
                <div className="meta">{a.body}</div>
              </div>
              <Pill tone="success">{a.reads} read</Pill>
            </div>
          ))}
          {rows.length === 0 && <div className="muted">No announcements yet — post one.</div>}
        </div>
      </div>
    </section>
  );
}
