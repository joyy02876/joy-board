export type User = {
  id: number;
  email: string;
  name: string;
  created_at: string;
};

export type Project = {
  id: number;
  user_id: number;
  title: string;
  type: string;
  client_name: string | null;
  description: string | null;
  status: string;
  created_at: string;
};

export type ProjectStats = Project & {
  shoot_count: number;
  next_shoot: string | null;
  shot_total: number;
  shot_done: number;
};

export type Shoot = {
  id: number;
  user_id: number;
  project_id: number;
  title: string;
  shoot_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  participants: string | null;
  description: string | null;
  creative_direction: string | null;
  deliverables: string | null;
  budget_cents: number | null;
  notes: string | null;
  status: string;
  created_at: string;
};

export type ShootStats = Shoot & {
  project_title: string;
  shot_total: number;
  shot_done: number;
};

export type Board = {
  id: number;
  user_id: number;
  project_id: number | null;
  title: string;
  created_at: string;
  updated_at: string;
};

export type BoardStats = Board & {
  item_count: number;
  project_title: string | null;
};

export type BoardItemKind = "image" | "image_url" | "note" | "palette";

export type BoardItem = {
  id: number;
  user_id: number;
  board_id: number;
  kind: BoardItemKind;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  text: string | null;
  color: string | null;
  upload_id: number | null;
  source_url: string | null;
  created_at: string;
};

export type Shot = {
  id: number;
  user_id: number;
  shoot_id: number;
  name: string;
  description: string | null;
  priority: string;
  location: string | null;
  assigned_to: string | null;
  equipment: string | null;
  status: string;
  position: number;
  created_at: string;
};
