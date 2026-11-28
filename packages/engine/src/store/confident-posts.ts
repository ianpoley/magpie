import type { DatabaseSync } from 'node:sqlite';

export function confidentPostIds(db: DatabaseSync, topicIds: number[]): Map<number, string[]> {
  const byTopic = new Map<number, string[]>(topicIds.map((id) => [id, []]));
  if (topicIds.length === 0) return byTopic;
  const rows = db
    .prepare(
      `SELECT topic_id, post_id FROM topic_membership
       WHERE band = 'confident' AND topic_id IN (${topicIds.map(() => '?').join(', ')})
       ORDER BY post_id`,
    )
    .all(...topicIds);
  for (const row of rows) byTopic.get(Number(row.topic_id))?.push(String(row.post_id));
  return byTopic;
}
