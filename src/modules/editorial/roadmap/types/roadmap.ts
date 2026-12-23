export interface RoadmapLabel {
  id: string;
  name: string;
  color: string;
}

export interface RoadmapObjective {
  id: string;
  versionId: string;
  title: string;
  description: string;
  labelId: string | null;
  completed: boolean;
  order: number;
  label: RoadmapLabel | null;
}

export interface RoadmapVersion {
  id: string;
  yearId: string;
  name: string;
  targetDate: string | null;
  order: number;
  objectives: RoadmapObjective[];
}

export interface RoadmapYear {
  id: string;
  year: number;
  versions: RoadmapVersion[];
}

export interface CreateRoadmapYearInput {
  year: number;
}

export interface UpdateRoadmapYearInput {
  year?: number;
}

export interface CreateRoadmapVersionInput {
  name: string;
  targetDate?: string | null;
  order?: number;
}

export interface UpdateRoadmapVersionInput {
  name?: string;
  targetDate?: string | null;
  order?: number;
}

export interface CreateRoadmapObjectiveInput {
  title: string;
  description: string;
  labelId?: string | null;
  completed?: boolean;
  order?: number;
}

export interface UpdateRoadmapObjectiveInput {
  title?: string;
  description?: string;
  labelId?: string | null;
  completed?: boolean;
  order?: number;
}

export interface MoveRoadmapObjectiveInput {
  versionId: string;
  order?: number;
}

export interface ReorderRoadmapObjectivesInput {
  objectiveIds: string[];
}

export interface CreateRoadmapLabelInput {
  name: string;
  color: string;
}

export interface UpdateRoadmapLabelInput {
  name?: string;
  color?: string;
}
