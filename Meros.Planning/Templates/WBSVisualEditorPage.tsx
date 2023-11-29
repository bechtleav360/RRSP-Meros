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
import './Planning.css'
import TextEllipsis from '@extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { Color } from '@framework/Basics/Color'
import { translate } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils'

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
      <div className={classes("mt-3")} ref={setContainer}>
        {items && div && <WBSVisualEditor onReload={() => setRefreshCount(refreshCount + 1)} div={div} items={items.filter(i => !i.entity.isNew)} project={model.project} />}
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

  var chartWidth = p.div.clientWidth - 10;

  var yRule = Rule.create({
    margin: 5,
    project: 50,
    pbm: 50,
    rootItem: 50,
    ribm: 10,
  });

  function handleClick(e: React.MouseEvent<SVGElement, MouseEvent>, liteOrEntity: Lite<Entity> | Entity) {
    e.preventDefault();
    e.stopPropagation();
    Navigator.view(liteOrEntity).then(p.onReload);
  }

  var levels = p.items.filter(i => i.entity.code != null).groupBy(i => i.entity.code!.before('.')).max(gr => gr.elements!.length) ?? 0;
  var mouseCursor = "pointer";
  var rectWidth = 200;
  var rectHeight = 50;
  var rowMargin = yRule.size('ribm');
  var rectColor = 'lightBlue';
  var chartHeight = yRule.start('rootItem') + (levels * (rectHeight + rowMargin)) ?? 0;
  var projectStartX = (chartWidth - rectWidth) / 2;
  
  return (<svg xmlns="http://www.w3.org/2000/svg"
    width={chartWidth}
    height={chartHeight}
    shapeRendering={'crispEdges'}
  >
    <g key={"project" + p.project.id} transform={translate(projectStartX, yRule.end('margin'))} className="animated-rect">
      <rect className="animated-rect"
        rx={7}
        transform={translate(0, 0)}
        width={rectWidth}
        height={yRule.size('project')}
        fill={rectColor}
        strokeWidth="1"
        stroke="gray"
        cursor={mouseCursor}
        onClick={e => handleClick(e, p.project)}
      />
      <TextEllipsis className="animated-rect"
          transform={translate(10, yRule.size('project') / 2)}
          textAnchor="start"
          maxWidth={rectWidth - 10}
          dominantBaseline="middle"
          fill={Color.parse(rectColor).opositePole().toString()}
          style={{ fontWeight: "bold", fontSize: "14px" }}
          cursor={mouseCursor}
          onClick={e => handleClick(e, p.project)}
        >
          {getToString(p.project)}
      </TextEllipsis>      
    </g>

    <g>
      {p.items.filter(i => i.entity.parent == null).map((w, i) => {
        var wbs = w.entity;
        var startY = yRule.end('pbm');
        var startX = i * (rectWidth * 2);
        return (<g key={"root" + wbs.id} transform={translate(startX, startY)} className="animated-rect">
          <rect className="animated-rect"
            rx={7}
            transform={translate(0, 0)}
            width={rectWidth}
            height={rectHeight}
            fill={rectColor}
            strokeWidth="1"
            stroke="gray"
            cursor={mouseCursor}
            onClick={e => handleClick(e, wbs)}
          />
          <TextEllipsis className="animated-rect"
            transform={translate(10, rectHeight / 2)}
            textAnchor="start"
            maxWidth={rectWidth - 10}
            dominantBaseline="middle"
            fill={Color.parse(rectColor).opositePole().toString()}
            style={{ fontWeight: "bold", fontSize: "14px" }}
            cursor={mouseCursor}
            onClick={e => handleClick(e, wbs)}
          >
            {getToString(wbs)}
          </TextEllipsis>
          {renderChilds(p.items.filter(e => is(e.entity.parent, toLite(wbs))), startX + 50, rectHeight + yRule.size('ribm')) }
        </g>)
      })}
    </g>
  </svg>);

  function renderChilds(childs: WBSItemInfo[], x: number, y: number) {
    return (<g>
      {childs?.map((w, i) => {
        var wbs = w.entity;
        var wbsStartY = y + (i * (rectHeight + yRule.size('ribm')));
        return (<g key={"root" + wbs.id} transform={translate(x, wbsStartY)} className="animated-rect">
          <rect className="animated-rect"
            rx={7}
            transform={translate(0, 0)}
            width={rectWidth}
            height={rectHeight}
            fill={rectColor}
            strokeWidth="1"
            stroke="gray"
            cursor={mouseCursor}
            onClick={e => handleClick(e, wbs)}
          />
          <TextEllipsis className="animated-rect"
            transform={translate(10, rectHeight / 2)}
            textAnchor="start"
            maxWidth={rectWidth - 10}
            dominantBaseline="middle"
            fill={Color.parse(rectColor).opositePole().toString()}
            style={{ fontWeight: "bold", fontSize: "14px" }}
            cursor={mouseCursor}
            onClick={e => handleClick(e, wbs)}
          >
            {getToString(wbs)}
          </TextEllipsis>
          {renderChilds(p.items.filter(e => is(e.entity.parent, toLite(wbs))), x + 50, wbsStartY + rectHeight + yRule.size('ribm'))}
        </g>)
      })}

    </g>);
  }
}

