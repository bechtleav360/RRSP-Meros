import React from "react";
import { useParams } from "react-router";
import { useAPI, useAPIWithReload } from "@framework/Hooks";
import { VideoClient } from "../VideoClient";
import { Navigator } from "@framework/Navigator";
import { VideoBoardThumbnail } from "./VideoBoard";
import { VideoCategoryEntity } from "../Meros.Videos";

/*{videos.then(v => v ? v.map(vi => vi.name) : null)}*/
export default function CategoryPage(): React.JSX.Element {
  const params = useParams() as { categoryId: string };
  var [videos, reload] = useAPIWithReload(signal => params.categoryId == null ? Promise.resolve(null) : VideoClient.API.getVideosInCategory(params.categoryId), [params.categoryId]);
  var category = useAPI(() => params.categoryId == null ? Promise.resolve(null) : Navigator.API.fetchEntity(VideoCategoryEntity, params.categoryId), [params.categoryId]);
  const [videoLogViews, reloadLogViews] = useAPIWithReload(signal => VideoClient.API.getVideoLogsByUser().then(vls => vls.toObject(a => a.id!.toString())), []);

  return (
    <div className="container">
      <div className="p-5 my-4 bg-light rounded-3">
        <h1 className="display-5">{category?.name}</h1>
        <br />
        <p className="col-md-10 fs-4 lead">
          {category?.description}
        </p>
      </div>
      {videos &&
        <div className="mt-3">
          <div style={{ display: "flex", flexFlow: "wrap" }}>
            {videos.map(vi => <VideoBoardThumbnail key={vi.id} video={vi} isNew={videoLogViews != null && videoLogViews[vi.id!.toString()] == null} />)}
          </div>
        </div>
      }
    </div>
  );
}


