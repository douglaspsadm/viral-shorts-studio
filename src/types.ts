export type AspectRatio = '9:16' | '16:9';
export type ChannelId = 'roblox' | 'curiosidades';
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
  channel?: ChannelId;
  status?: string;
  aspect?: AspectRatio | string;
  voice?: string;
  voice_rate?: string;
  voice_pitch?: string;
  bgm?: string;
  caption_style?: 'word_highlight' | 'static' | string;
  caption_preset?: 'default' | 'roblox' | 'cinematic' | 'papercraft' | 'vox' | string;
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
  channel?: ChannelId;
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

export interface ReferenceVideo {
  id: string;
  title: string;
  channel: string;
  channel_url: string;
  url: string;
  views: number;
  views_label: string;
  published_at: string;
  duration: string;
  thumbnail: string;
  thumbnailUrl: string | null;
  hook_pattern: string;
}

export interface ReferenceTrack {
  id: string;
  name: string;
  aspect: AspectRatio | string;
  visual_style: string;
  caption_preset: string;
  caption_style: string;
  transition: string;
  target_duration: string;
  spec_path: string;
  specMarkdown: string;
  videos: ReferenceVideo[];
}

export interface ReferencesPayload {
  updatedAt: string;
  processDocPath: string;
  processMarkdown: string;
  tracks: ReferenceTrack[];
}

export type AssetStyle = 'roblox' | 'cinematic' | 'papercraft' | 'bgm' | 'sfx' | 'archive' | 'shared';
export type AssetKind = 'image' | 'audio' | 'video';

export interface AssetLibraryItem {
  path: string;
  source: string;
  style: AssetStyle;
  kind: AssetKind;
  bytes: number;
  tags: string[];
  description: string;
  publicUrl: string | null;
}

export interface AssetLibraryPayload {
  total: number;
  items: AssetLibraryItem[];
  countsByStyle: Record<string, number>;
  bgmFiles: AssetLibraryItem[];
  sfxFiles: AssetLibraryItem[];
}

export interface ArchiveSearchItem {
  identifier: string;
  title: string;
  mediatype: string;
  year?: string | number | null;
  licenseurl?: string | null;
  details_url: string;
  thumb_url: string;
}

export interface GeneratedAngleScene extends SceneItem {
  estimatedSeconds: number;
}

export interface GeneratedAnglePlan {
  angleNumber: number;
  angleName: string;
  angleStrategy: string;
  slug: string;
  title: string;
  channel?: ChannelId;
  category: 'roblox' | 'curiosidade' | 'longo';
  aspect: AspectRatio;
  visualStyle: string;
  hookType: string;
  bgm: string;
  transition: string;
  transitionDuration: number;
  transitionSfx: string;
  captionStyle: 'word_highlight' | 'static';
  captionPreset: string;
  estimatedDurationSec: number;
  scenes: GeneratedAngleScene[];
  decisionsMarkdown: string;
}

export interface GenerateAnglesResponse {
  trackId: string;
  trackName: string;
  sourceVideo: ReferenceVideo;
  angles: GeneratedAnglePlan[];
}


