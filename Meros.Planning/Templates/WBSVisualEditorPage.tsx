import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityTable, TextBoxLine, EntityCombo } from '@framework/Lines'
import { useAPI, useForceUpdate, useSize } from '@framework/Hooks'
import { Entity, EntityControlMessage, getToString, is, JavascriptMessage, Lite, liteKey, newMListElement, toLite } from '@framework/Signum.Entities'
import { classes } from '@framework/Globals'
import { WBSItemEntity, WBSItemOperation, WBSMessage, WBSModel } from '../Meros.Planning'
import { API, WBSItemInfo } from '../PlanningClient'
import { UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { KeyNames } from '@framework/Components'
import { AutoFocus } from '@framework/Components/AutoFocus'
import { GraphExplorer } from '@framework/Reflection'
import * as Operations from '@framework/Operations'
import * as Navigator from '@framework/Navigator'
import { useParams } from 'react-router'
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { newLite } from '@framework/Reflection';
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule'

interface Cell {
  row: number;
  column: number;
}

export default function WBSVisualEditorPage() {

  const params = useParams();
  const [refreshCount, setRefreshCount] = React.useState(0);
  const { size, setContainer, element: div } = useSize(100, 200, true);

  const forceUpdate = useForceUpdate();

  var model = React.useMemo(() => {
    var m = WBSModel.New();
    if (params.projectId)
      m.project = newLite(ProjectEntity, params.projectId);
    return m;
  }, [params.projectId]);

  Navigator.useFillToString(model.project);

  const tableRef = React.useRef<HTMLTableElement>();

  var ctx = TypeContext.root(model);

  var items = useAPI(signal => model?.project == null ? Promise.resolve(null) : API.getWBS(model.project), [model.project, refreshCount], { avoidReset: true });

  if (items === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  items?.forEach(i => model.wBSItems.push(newMListElement(i.entity)));
  var cellClasses = "";

  const lastColumnIndex = 8;

  return (
    <div>
      <div className="row align-items-end">
        <div className="col-sm-3">
          <h3 className="my-2" style={{ color: "navy" }}>{WBSMessage.WorkBreakdownStructure.niceToString()}</h3>
        </div>
        <div className="col-sm-3">
          <AutoFocus>
            <EntityLine ctx={ctx.subCtx(m => m.project)} onChange={forceUpdate} />
          </AutoFocus>
        </div>
      </div>
      <div className={classes("mt-3")} >
        {items && div && <WBSVisualEditor onReload={() => setRefreshCount(refreshCount + 1)} div={div} items={items} project={model.project} />}
      </div>
    </div>
  );  
}

function WBSVisualEditor(p: {
  onReload: () => void,
  div: HTMLDivElement,
  items: WBSItemInfo[],
  project: Lite<ProjectEntity>
}) {
  const lineColor = "lightGray";

  var divWidth = p.div.clientWidth - 10;

  var yRule = Rule.create({
    margin: 5,
  });

  function handleClick(e: React.MouseEvent<SVGElement, MouseEvent>, liteOrEntity: Lite<Entity> | Entity) {
    e.preventDefault();
    e.stopPropagation();
    Navigator.view(liteOrEntity).then(p.onReload);
  }

  var mouseCursor = "pointer";
 
  return (<svg xmlns="http://www.w3.org/2000/svg"
    width={divWidth}
    //height={yRule.end('content') + 2}
    height={500}
    shapeRendering={'crispEdges'}
  >
    <g key={"project" + p.project.id} className="animated-rect">
    </g>
  </svg>);
}
