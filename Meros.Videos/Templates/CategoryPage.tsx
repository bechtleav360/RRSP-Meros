import React from "react";
import { useParams } from "react-router";
import { useAPI, useAPIWithReload } from "@framework/Hooks";
import { API } from "../VideoClient";
import * as Navigator from "@framework/Navigator";
import { VideoBoardThumbnail } from "./VideoBoard";

/*{videos.then(v => v ? v.map(vi => vi.name) : null)}*/
export default function CategoryPage() {
  const params = useParams() as { categoryId: string };
  var [videos, reload] = useAPIWithReload(signal => API.getVideosInCategory(params.categoryId), []);
  var category = useAPI(() => videos == null ? Promise.resolve(null) : Navigator.API.fetch(videos.first().category), [videos]);
  const [videoLogViews, reloadLogViews] = useAPIWithReload(signal => API.getVideoLogsByUser().then(vls => vls.toObject(a => a.id!.toString())), []);

  return (
    <div className="container">
      <h2>{category?.name}</h2>
      <p style={{
        whiteSpace: "pre-wrap",
        background: "#f8f8f8",
        padding: "10px"
      }}>
        {category?.description}
      </p>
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


