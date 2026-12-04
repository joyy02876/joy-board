import { db } from "./db";
import type { ProjectStats, Shoot, ShootStats, Shot } from "./types";

const PROJECT_STATS_SELECT = `
  SELECT p.*,
    (SELECT COUNT(*) FROM shoots s WHERE s.project_id = p.id) AS shoot_count,
    (SELECT MIN(s.shoot_date) FROM shoots s
      WHERE s.project_id = p.id AND s.shoot_date >= date('now', 'localtime')) AS next_shoot,
    (SELECT COUNT(*) FROM shots x JOIN shoots s2 ON s2.id = x.shoot_id
      WHERE s2.project_id = p.id) AS shot_total,
    (SELECT COUNT(*) FROM shots x JOIN shoots s2 ON s2.id = x.shoot_id
      WHERE s2.project_id = p.id AND x.status = 'done') AS shot_done
  FROM projects p
`;

export function getProjects(userId: number): ProjectStats[] {
  return db
    .prepare(`${PROJECT_STATS_SELECT} WHERE p.user_id = ? ORDER BY p.created_at DESC`)
    .all(userId) as unknown as ProjectStats[];
}

export function getProject(userId: number, projectId: number): ProjectStats | null {
  const row = db
    .prepare(`${PROJECT_STATS_SELECT} WHERE p.user_id = ? AND p.id = ?`)
    .get(userId, projectId) as unknown as ProjectStats | undefined;
  return row ?? null;
}

export function getProjectShoots(userId: number, projectId: number): (Shoot & { shot_total: number; shot_done: number })[] {
  return db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM shots x WHERE x.shoot_id = s.id) AS shot_total,
        (SELECT COUNT(*) FROM shots x WHERE x.shoot_id = s.id AND x.status = 'done') AS shot_done
       FROM shoots s
       WHERE s.user_id = ? AND s.project_id = ?
       ORDER BY s.shoot_date ASC, s.start_time ASC`,
    )
    .all(userId, projectId) as unknown as (Shoot & { shot_total: number; shot_done: number })[];
}

export function getUpcomingShoots(userId: number, limit = 5): ShootStats[] {
  return db
    .prepare(
      `SELECT s.*, p.title AS project_title,
        (SELECT COUNT(*) FROM shots x WHERE x.shoot_id = s.id) AS shot_total,
        (SELECT COUNT(*) FROM shots x WHERE x.shoot_id = s.id AND x.status = 'done') AS shot_done
       FROM shoots s
       JOIN projects p ON p.id = s.project_id
       WHERE s.user_id = ? AND s.shoot_date >= date('now', 'localtime')
       ORDER BY s.shoot_date ASC, s.start_time ASC
       LIMIT ?`,
    )
    .all(userId, limit) as unknown as ShootStats[];
}

export function getShoot(userId: number, shootId: number): ShootStats | null {
  const row = db
    .prepare(
      `SELECT s.*, p.title AS project_title,
        (SELECT COUNT(*) FROM shots x WHERE x.shoot_id = s.id) AS shot_total,
        (SELECT COUNT(*) FROM shots x WHERE x.shoot_id = s.id AND x.status = 'done') AS shot_done
       FROM shoots s
       JOIN projects p ON p.id = s.project_id
       WHERE s.user_id = ? AND s.id = ?`,
    )
    .get(userId, shootId) as unknown as ShootStats | undefined;
  return row ?? null;
}

export function getShots(userId: number, shootId: number): Shot[] {
  return db
    .prepare(
      `SELECT * FROM shots
       WHERE user_id = ? AND shoot_id = ?
       ORDER BY position ASC, id ASC`,
    )
    .all(userId, shootId) as unknown as Shot[];
}

export type DashboardCounts = {
  active_projects: number;
  upcoming_shoots: number;
  pending_shots: number;
  completed_shots: number;
};

export function getDashboardCounts(userId: number): DashboardCounts {
  return db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM projects WHERE user_id = ? AND status = 'active') AS active_projects,
        (SELECT COUNT(*) FROM shoots WHERE user_id = ? AND shoot_date >= date('now', 'localtime')) AS upcoming_shoots,
        (SELECT COUNT(*) FROM shots WHERE user_id = ? AND status = 'todo') AS pending_shots,
        (SELECT COUNT(*) FROM shots WHERE user_id = ? AND status = 'done') AS completed_shots`,
    )
    .get(userId, userId, userId, userId) as unknown as DashboardCounts;
}
