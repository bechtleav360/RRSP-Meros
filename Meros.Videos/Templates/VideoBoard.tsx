import React from "react";
import { useAPIWithReload, useForceUpdate } from "@framework/Hooks";
import { VideoEntity, VideoMessage } from "../Meros.Videos";
import * as AppContext from "@framework/AppContext"
import { VideoClient } from "../VideoClient";
import { FileImage } from "@extensions/Signum.Files/Files";
import Modal from "react-bootstrap/Modal";
import { IModalProps, openModal } from "@framework/Modals";
import { getToString, toLite } from "@framework/Signum.Entities";
import "./Videos.css"
import { Duration } from "luxon";

/*{videos.then(v => v ? v.map(vi => vi.name) : null)}*/
export default function VideoBoard(): React.JSX.Element {

  const [videos, reload] = useAPIWithReload(signal => VideoClient.API.getAllVideos(), []);
  const [videoLogViews, reloadLogViews] = useAPIWithReload(signal => VideoClient.API.getVideoLogsByUser().then(vls => vls.toObject(a => a.id!.toString())), []);

  var countVideos = videos && videoLogViews && videos.filter(f => videoLogViews[f.id!.toString()] == null).length;

  return (
    <div>
      <h2>{VideoMessage.TrainingVideos.niceToString()} {countVideos && <span className="notify-badge" style={{ marginTop: "6px", marginLeft: "3px", fontSize: "12px" }}>{countVideos} NEW</span>}
      </h2>
      <p>
        {VideoMessage.WeHavePreparedAFewVideosHighlightingTheMostImportantFeaturesOfAgile360CheckThemOut.niceToString()}
      </p>
      { videos && videos.groupBy(vi => vi.category, c => c.id!.toString())
        .map(gr =>
          <div className="mt-3" key={gr.key.id}>
            <h4>{getToString(gr.key)}</h4>
            <div style={{ display: "flex", flexFlow: "wrap" }}>
              {gr.elements.map(vi => <VideoBoardThumbnail key={vi.id} video={vi} isNew={videoLogViews != null && videoLogViews[vi.id!.toString()] == null} />)}
            </div>
          </div>
        )}
    </div>
  );
}

export function VideoBoardThumbnail(p: { video: VideoEntity, isNew: boolean }): React.JSX.Element {

  const vi = p.video;

  var duration = vi.duration ? Duration.fromISOTime(vi.duration) : null;

  var size = vi.video?.fileLength ?? 0 / 1024 / 1024;

  function handleClickVideo(video: VideoEntity) {
    AppContext.navigate("/video/" + p.video.id);
  }

  return (
    <button
      key={vi.id}
      type="button"
      className="position-relative"
      style={{ margin: "10px", border: "none", background: "none", padding: 0 }}
      onClick={() => handleClickVideo(vi)}
      aria-label={`${vi.name}. ${vi.shortDescription}. ${vi.duration ? `${VideoMessage.Video.niceToString()}: ${duration!.toFormat("mm:ss")} - ${(size).toFixed(2)} MB` : ""}`}>
      <div className={"card video-shadow"} style={{ width: "240px", height: "100%" }}>
        <img
          src={AppContext.toAbsoluteUrl("/api/videothumbnail/" + vi.id)}
          style={{ width: "238px", height: "134px" }}
          alt={`${vi.name} thumbnail`}/>
        <div className={"card-body pt-2"}>
          <h5 className={"card-title"}>{vi.name}</h5>
          <small className={"card-text"}>{vi.shortDescription}</small>
          {vi.duration && (
            <div className="video-stats">
              {VideoMessage.Video.niceToString()}: {duration!.toFormat("mm:ss")} - {size.toFixed(2)} MB
            </div>
          )}
        </div>
      </div>
      {p.isNew && (
        <span className="notify-badge" style={{ right: "0", top: "0" }}>
          {VideoMessage.New.niceToString()}
        </span>
      )}
    </button>
  );
}
