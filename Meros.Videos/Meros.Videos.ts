//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'


export const DocumentationImageEntity: Type<DocumentationImageEntity> = new Type<DocumentationImageEntity>("DocumentationImage");
export interface DocumentationImageEntity extends Entities.Entity {
  Type: "DocumentationImage";
  creationDate: string /*DateTime*/;
  target: Entities.Lite<VideoEntity>;
  file: Files.FilePathEmbedded;
}

export interface ITextWithImagesEntity extends Entities.Entity {
  textWithImages: string | null;
}

export const VideoCategoryEntity: Type<VideoCategoryEntity> = new Type<VideoCategoryEntity>("VideoCategory");
export interface VideoCategoryEntity extends Entities.Entity {
  Type: "VideoCategory";
  name: string;
  description: string | null;
}

export namespace VideoCategoryOperation {
  export const Save : Operations.ExecuteSymbol<VideoCategoryEntity> = registerSymbol("Operation", "VideoCategoryOperation.Save");
  export const Delete : Operations.DeleteSymbol<VideoCategoryEntity> = registerSymbol("Operation", "VideoCategoryOperation.Delete");
}

export const VideoEntity: Type<VideoEntity> = new Type<VideoEntity>("Video");
export interface VideoEntity extends Entities.Entity, ITextWithImagesEntity {
  Type: "Video";
  name: string;
  thumbnail: Files.FilePathEmbedded;
  video: Files.FilePathEmbedded | null;
  shortDescription: string;
  category: Entities.Lite<VideoCategoryEntity>;
  description: string;
  content: string | null;
  restrictAccess: boolean;
  allowedRoles: Entities.MList<Entities.Lite<Authorization.RoleEntity>>;
  order: number;
  duration: string /*TimeSpan*/ | null;
}

export namespace VideoFileType {
  export const VideoThumbnails : Files.FileTypeSymbol = registerSymbol("FileType", "VideoFileType.VideoThumbnails");
  export const Videos : Files.FileTypeSymbol = registerSymbol("FileType", "VideoFileType.Videos");
  export const InlineImages : Files.FileTypeSymbol = registerSymbol("FileType", "VideoFileType.InlineImages");
}

export namespace VideoMessage {
  export const TrainingVideos: MessageKey = new MessageKey("VideoMessage", "TrainingVideos");
  export const WeHavePreparedAFewVideosHighlightingTheMostImportantFeaturesOfAgile360CheckThemOut: MessageKey = new MessageKey("VideoMessage", "WeHavePreparedAFewVideosHighlightingTheMostImportantFeaturesOfAgile360CheckThemOut");
  export const ContentShouldHaveValueWhenVideoIsNull: MessageKey = new MessageKey("VideoMessage", "ContentShouldHaveValueWhenVideoIsNull");
  export const VideoShouldHaveValueWhenContentIsNull: MessageKey = new MessageKey("VideoMessage", "VideoShouldHaveValueWhenContentIsNull");
  export const Video: MessageKey = new MessageKey("VideoMessage", "Video");
  export const New: MessageKey = new MessageKey("VideoMessage", "New");
}

export namespace VideoOperation {
  export const Save : Operations.ExecuteSymbol<VideoEntity> = registerSymbol("Operation", "VideoOperation.Save");
  export const Delete : Operations.DeleteSymbol<VideoEntity> = registerSymbol("Operation", "VideoOperation.Delete");
}

export const VideoViewLogEntity: Type<VideoViewLogEntity> = new Type<VideoViewLogEntity>("VideoViewLog");
export interface VideoViewLogEntity extends Entities.Entity {
  Type: "VideoViewLog";
  video: Entities.Lite<VideoEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  startDate: string /*DateTime*/;
  endDate: string /*DateTime*/ | null;
}

