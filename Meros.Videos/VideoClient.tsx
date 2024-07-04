import * as React from "react";
import { RouteObject } from 'react-router'
import { Lite } from "@framework/Signum.Entities";
import { ImportComponent } from '@framework/ImportComponent'
import { Navigator, EntitySettings } from "@framework/Navigator";
import { ajaxGet, ajaxPost } from "@framework/Services";
import { VideoCategoryEntity, VideoEntity, VideoViewLogEntity } from "./Meros.Videos";
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'

export namespace VideoClient {
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.Video", () => import("./Changelog"));
  
    options.routes.push({ path: "/video/:videoId", element: <ImportComponent onImport={() => import("./Templates/VideoPage")} /> });
    options.routes.push({ path: "/video/category/:categoryId", element: <ImportComponent onImport={() => import("./Templates/CategoryPage")} /> });
    Navigator.addSettings(new EntitySettings(VideoEntity, v => import('./Templates/Video')));
  }
  
  export module API {
    export function getAllVideos(): Promise<Array<VideoEntity>> {
      return ajaxGet({ url: `/api/videos/all`});
    }
  
    export function getVideosInCategory(categoryId: string): Promise<Array<VideoEntity>> {
      return ajaxGet({ url: `/api/videos/${categoryId}`});
    }
  
    export function setVideoStarted(request: Lite<VideoEntity>): Promise<void> {
      return ajaxPost({ url: "/api/videoviewlog/start" }, request);
    }
  
    export function setVideoWatched(request: Lite<VideoEntity>): Promise<void> {
        return ajaxPost({ url: "/api/videoviewlog/watched" }, request);
    }
  
    export function getVideoLogsByUser(): Promise<Array<Lite<VideoEntity>>> {
      return ajaxGet({ url: "/api/videoviewlog"});
    }
  }
}
