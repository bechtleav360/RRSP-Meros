import React from "react";
import { useLocation, useParams } from "react-router";
import { Link } from "react-router-dom";
import { useAPIWithReload, useForceUpdate } from "@framework/Hooks";
import { TypeContext } from "@framework/Lines";
import { DocumentationImageEntity, VideoEntity } from "../Meros.Videos";
import * as AppContext from "@framework/AppContext"
import { VideoClient } from "../VideoClient";
import Modal from "react-bootstrap/Modal";
import { IModalProps, openModal } from "@framework/Modals";
import { UserEntity } from "@extensions/Signum.Authorization/Signum.Authorization";
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { getToString, JavascriptMessage, toLite } from "@framework/Signum.Entities";
import { DateTime, Duration } from "luxon";
import "./Videos.css"
import { classes } from "@framework/Globals";
import { useEffect } from "react";
import { CustomHtmlViewer } from "./CustomHtmlEditor";
import { Expander } from "@framework/AppContext";

/*{videos.then(v => v ? v.map(vi => vi.name) : null)}*/
export default function VideoPage(): React.JSX.Element {
  const params = useParams() as { videoId: string };

  var [videos, reload] = useAPIWithReload(signal => VideoClient.API.getAllVideos(), []);
  var [videoLogViews, reloadLogViews] = useAPIWithReload(signal => VideoClient.API.getVideoLogsByUser().then(vls => vls.toObject(a => a.id!.toString())), [params.videoId], { avoidReset: true });

  var mainVideo = videos && videos.singleOrNull(a => a.id?.toString() == params.videoId);

  React.useEffect(() => {
    if (mainVideo == null || mainVideo.video == null)
      return;
    const wasExpanded = Expander.setExpanded(true);
    return () => { Expander.setExpanded(wasExpanded); }
  }, [mainVideo]);

  return (
    <div>
      <h1 className="mb-3">
        {mainVideo === null ? ` Not Found!` : mainVideo === undefined ? JavascriptMessage.loading.niceToString() : mainVideo.name}
      </h1>

      {mainVideo == null ? null : mainVideo.content ? <div className="mt-4" >
        <CustomHtmlViewer text={mainVideo.content} imagePr={DocumentationImageEntity.propertyRouteAssert(a => a.file)} />
      </div> : mainVideo.video?.fileName.toLowerCase().endsWith("pdf") ? <PdfViewer doc={mainVideo} /> :
        <div className="row">
          <div className="col-sm-8">
            <VideoViewer video={mainVideo} refresh={reloadLogViews} />
          </div>
          <div className="col-sm-4">
            {videos &&
              <div style={{ maxHeight: "1000px", overflowY: "auto", scrollBehavior: "smooth" }} id="thumbContainer">
                {
                  videos.groupBy(vi => vi.category, c => c.id!.toString())
                    .map(gr =>
                      <div key={gr.key.id} className="mb-3">
                        <h5>{getToString(gr.key)}</h5>
                        {gr.elements.map(vi => <VideoThumbnail key={vi.id} video={vi}
                          selected={vi.id == params.videoId}
                          isNew={videoLogViews != null && videoLogViews[vi.id!.toString()] == null} />)}
                      </div>
                    )
                }
              </div>
            }
          </div>
        </div>}
    </div>
  );
}


export function VideoThumbnail(p: { video: VideoEntity, isNew: boolean, selected: boolean }): React.JSX.Element {

  const vi = p.video;

  var duration = vi.duration ? Duration.fromISOTime(vi.duration) : null;

  const size = vi.video?.fileLength ?? 0 / 1024 / 1024;
  const divRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (p.selected) {
      var div = document.getElementById("thumbContainer") as HTMLDivElement;
      div.scrollTop = divRef.current!.offsetTop - 200;
    }
  }, [p.selected])

  function handleClickVideo(video: VideoEntity) {
    AppContext.navigate("/video/" + p.video.id);
  }


  return (
    <div ref={divRef} key={vi.id}
      className={classes("card video-shadow", "p-3 my-2 mx-3", p.selected && "selected")}
      style={{ display: "flex", position: "relative", cursor: "pointer" }}
      onClick={() => handleClickVideo(vi)}>
      <img src={AppContext.toAbsoluteUrl("/api/videothumbnail/" + vi.id)} style={{ width: "160px", height: "90px" }} />
      <div className="px-2">
        <h5>{vi.name}</h5>
        <small>{vi.shortDescription}</small>
        {vi.duration && <div className="video-stats">{duration!.toFormat("mm:ss") + "    -   " + (size).toString().substr(0, size.toString().lastIndexOf(".") + 3) + " MB"}</div>}
      </div>
      {p.isNew && <span className="notify-badge" style={{ right: "0", top: "0" }}>NEW</span>}
    </div>
  );
}


export function VideoViewer(p: {
  video: VideoEntity;
  refresh: () => void;
}): React.JSX.Element {

  function handleOnPlay() {
    VideoClient.API.setVideoStarted(toLite(p.video)).then(p.refresh);
  }

  function handleWatched() {
    VideoClient.API.setVideoWatched(toLite(p.video)).then(p.refresh);
  }

  var url = AppContext.toAbsoluteUrl(p.video.video!.fullWebPath!);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <video key={p.video.id} controls style={{ width: "100%" }} onPlay={handleOnPlay} onEnded={handleWatched} >
          <source src={url} type="video/mp4" />
          <source src={url} type="video/ogg" />
          <p>Your browser does not support the video tag.</p>
        </video >
      </div>
      <div>
        <h3 className="mt-4">
          {p.video.shortDescription}
        </h3>
        <p style={{
          whiteSpace: "pre-wrap",
          background: "#f8f8f8",
          padding: "10px"
        }}>
          {p.video.description}
        </p>
      </div>
    </div>
  );
}

export function PdfViewer(p: { doc: VideoEntity }): React.JSX.Element {
  var url = AppContext.toAbsoluteUrl(p.doc.video!.fullWebPath!);

  return (
    <div style={{ height: window.innerHeight - 130}}>
      <object data={url} type="application/pdf" className="w-100 h-100">
        <embed src={url} type="application/pdf" />
      </object>
    </div>
  );

}
