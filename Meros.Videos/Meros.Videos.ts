//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'


export const VideoCategoryEntity = new Type<VideoCategoryEntity>("VideoCategory");
export interface VideoCategoryEntity extends Entities.Entity {
  Type: "VideoCategory";
  name: string;
}

export module VideoCategoryOperation {
  export const Save : Operations.ExecuteSymbol<VideoCategoryEntity> = registerSymbol("Operation", "VideoCategoryOperation.Save");
  export const Delete : Operations.DeleteSymbol<VideoCategoryEntity> = registerSymbol("Operation", "VideoCategoryOperation.Delete");
}

export const VideoEntity = new Type<VideoEntity>("Video");
export interface VideoEntity extends Entities.Entity {
  Type: "Video";
  name: string;
  thumbnail: Files.FilePathEmbedded;
  video: Files.FilePathEmbedded;
  shortDescription: string;
  category: Entities.Lite<VideoCategoryEntity>;
  description: string;
  order: number;
  duration: string /*TimeSpan*/ | null;
}

export module VideoFileType {
  export const VideoThumbnails : Files.FileTypeSymbol = registerSymbol("FileType", "VideoFileType.VideoThumbnails");
  export const Videos : Files.FileTypeSymbol = registerSymbol("FileType", "VideoFileType.Videos");
}

export module VideoOperation {
  export const Save : Operations.ExecuteSymbol<VideoEntity> = registerSymbol("Operation", "VideoOperation.Save");
  export const Delete : Operations.DeleteSymbol<VideoEntity> = registerSymbol("Operation", "VideoOperation.Delete");
}

export const VideoViewLogEntity = new Type<VideoViewLogEntity>("VideoViewLog");
export interface VideoViewLogEntity extends Entities.Entity {
  Type: "VideoViewLog";
  video: Entities.Lite<VideoEntity>;
  user: Entities.Lite<Authorization.UserEntity>;
  startDate: string /*DateTime*/;
  endDate: string /*DateTime*/ | null;
}

