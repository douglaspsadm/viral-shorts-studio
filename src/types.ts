export type AspectRatio = '9:16' | '16:9';
export type MotionPreset = 'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right' | 'static';
export type ProjectCategory = 'roblox' | 'curiosidade' | 'longo' | 'papercraft' | 'outro';
export type PublishState = 'published' | 'scheduled' | 'ready_queue' | 'draft';

export interface SceneItem {
  image?: string;
  video?: string;
  narration: string;
  caption?: string;
  visual_prompt?: string;
  motion?: MotionPreset | string;
  animate?: boolean;
  motion_prompt?: string;
  duration?: number;
}

export interface ResolvedScene extends SceneItem {
  index: number;
  imageUrl: string | null;
  animatedUrl: string | null;
  mediaExists: boolean;
  estimatedSeconds: number;
}

export interface YoutubeMetadata {
  title?: string;
  description?: string;
  tags?: string[];
  category_id?: string;
  language?: string;
  made_for_kids?: boolean;
  contains_synthetic_media?: boolean;
}

export interface ProjectManifest {
  title: string;
  status?: string;
  aspect?: AspectRatio | string;
  voice?: string;
  voice_rate?: string;
  voice_pitch?: string;
  bgm?: string;
  caption_style?: 'word_highlight' | 'static' | string;
  caption_preset?: 'default' | 'roblox' | 'papercraft' | 'vox' | string;
  transition?: string;
  transition_duration?: number;
  transition_sfx?: string;
  reference_notes?: {
    format?: string;
    skills_used?: string[];
    hook_type?: string;
  };
  scenes: SceneItem[];
  youtube?: YoutubeMetadata;
}

export interface UploadRecord {
  video_id?: string;
  post_id?: string;
  url?: string;
  kind?: string;
  requested_privacy?: string;
  returned_privacy?: string;
  video_state?: string;
  publish_at?: string | null;
  uploaded_at?: string | null;
  title?: string;
  aspect?: string;
}

export interface ValidationIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
  sceneIndex?: number;
}

export interface ValidationReport {
  validStrict: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  estimatedDurationSec: number;
  mediaPresentCount: number;
  mediaTotalCount: number;
  animatedClipsCount: number;
  visualRuleStatus: 'ok' | 'violation' | 'na';
  visualRuleLabel: string;
}

export interface ProjectSummary {
  slug: string;
  title: string;
  status: string;
  aspect: AspectRatio;
  category: ProjectCategory;
  publishState: PublishState;
  sceneCount: number;
  animatedCount: number;
  estimatedDurationSec: number;
  coverUrl: string | null;
  hasDecisions: boolean;
  youtubeUpload: UploadRecord | null;
  facebookUpload: UploadRecord | null;
  publishAt: string | null;
  uploadedAt: string | null;
  validation: ValidationReport;
  formatLabel: string;
}

export interface ProjectDetail extends ProjectSummary {
  manifest: ProjectManifest;
  resolvedScenes: ResolvedScene[];
  decisionsMarkdown: string;
  dryRunYoutube: Record<string, unknown>;
  dryRunFacebook: Record<string, unknown>;
}

export interface ScheduleSlot {
  isoUtc: string;
  brtLabel: string;
  dayLabel: string;
  kind: 'short' | 'long';
  aspect: AspectRatio;
  occupiedBySlug: string | null;
  occupiedByTitle: string | null;
}

export interface SkillDoc {
  id: string;
  kind: 'skill' | 'agent';
  name: string;
  description: string;
  filePath: string;
  content: string;
}
