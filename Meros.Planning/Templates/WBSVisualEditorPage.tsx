import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityTable, TextBoxLine, EntityCombo } from '@framework/Lines'
import { useAPI, useForceUpdate, useSize } from '@framework/Hooks'
import { Entity, EntityControlMessage, getToString, is, JavascriptMessage, Lite, liteKey, newMListElement, toLite } from '@framework/Signum.Entities'
import { classes } from '@framework/Globals'
import { NewItemPosition, WBSItemEntity, WBSItemOperation, WBSMessage, WBSModel } from '../Meros.Planning'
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
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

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
        {items && div && model.project && <WBSVisualEditor onReload={() => setRefreshCount(refreshCount + 1)} div={div} items={items.filter(i => !i.entity.isNew)} project={model.project} />}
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
  
  const [hoveringItem, setHoveringItem] = React.useState<{id:string | number, mode: NewItemPosition} | null>(null);
  const lineColor = "lightGray";

  var chartWidth = p.div.clientWidth - 10;

  var yRule = Rule.create({
    margin: 5,
    project: 50,
    projectMargin: 50,
    wbsItem: 50,
    wbsItemMargin: 10,
  });

  function handleClick(e: React.MouseEvent<SVGElement, MouseEvent>, liteOrEntity: Lite<Entity> | Entity) {
    e.preventDefault();
    e.stopPropagation();
    Navigator.view(liteOrEntity).then(p.onReload);
  }

  var levels = p.items.filter(i => i.entity.code != null).groupBy(i => i.entity.code!.before('.')).max(gr => gr.elements!.length) ?? 0;
  var mouseCursor = "pointer";
  var rectWidth = 200;
  var rectHeight = yRule.size('wbsItem');
  var rowMargin = yRule.size('wbsItemMargin');
  var rectColor = 'lightBlue';
  var chartHeight = yRule.start('wbsItem') + (levels * (rectHeight + rowMargin)) ?? 0;
  var projectStartX = (chartWidth - rectWidth) / 2;
  var childY = 0;
  var childHeight = yRule.size('wbsItem') + yRule.size('wbsItemMargin');
  var nextRootX = 20;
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
      {renderAddNewItem(null!, 0, yRule.size('wbsItem'), 20, 20, 'Child')}
    </g>

    <g>
      {p.items.filter(i => !i.entity.isNew && i.entity.parent == null).map((w, i) => {
        var wbs = w.entity;
        var startY = yRule.end('projectMargin');
        var startX = nextRootX;
        nextRootX += (rectWidth +p.items.filter(i => i.entity.code!.startsWith(w.entity.code!)).max(i => i.level)! * 50);
        childY = 0;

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
          {renderChilds(p.items.filter(e => is(e.entity.parent, toLite(wbs))), 50, childHeight) }

          {renderAddNewItem(wbs, -21, 20, 20, 30, 'SiblingBefore')}
          {renderAddNewItem(wbs, rectWidth + 1, 20, 20, 30, 'SiblingAfter')}
          {renderAddNewItem(wbs, 0, yRule.size('wbsItem'), 20, 20, 'Child')}
        </g>)
      })}
    </g>
    <g>
      {p.items.filter(i => i.entity.parent == null).map((w, i) => {
        var wbs = w.entity;
        if(i == 0)
            nextRootX = 20;
        var startX = nextRootX;
        nextRootX += (rectWidth +p.items.filter(i => i.entity.code!.startsWith(w.entity.code!)).max(i => i.level)! * 50);
        return (<g key={"rootline" + wbs.id} className="animated-rect">
          <path className="animated-rect"
          d={`M ${projectStartX + rectWidth / 2} ${yRule.end('project')} ${projectStartX + rectWidth / 2} ${yRule.end('project') + 25} ${startX + rectWidth / 2} ${yRule.end('project') + 25} ${startX + rectWidth / 2} ${yRule.start('wbsItem')}`}
          fill="none"
          stroke="black"
          strokeWidth="1" />
        </g>)
      })}
    </g>
  </svg>);
  function renderAddNewItem(node: WBSItemEntity | null, x: number, y: number, width: number, height: number, mode: NewItemPosition) {
    return <svg x={x} y={y} width={width} height={height} cursor={mouseCursor}
        onMouseEnter={() => setHoveringItem({ id: node ? node.id! : 0, mode: mode })} onMouseLeave={() => setHoveringItem(null)}
        onClick={() => { API.addWBSItem({ node: node ? toLite(node) : null, project: p.project, position: mode }).then(r => { if (r) p.onReload() }) } }>
        {<rect x={0} y={0} width={width} height={height} fill={'white'} opacity={((node && hoveringItem?.id == node.id) || (!node && hoveringItem?.id == 0)) && hoveringItem?.mode == mode ? 1 : 0} />}
        <FontAwesomeIcon icon={mode == 'SiblingBefore' ? "chevron-square-left" : mode == 'SiblingAfter' ? "chevron-square-right" : "chevron-square-down"} width={20} height={20} x={0} y={mode == 'Child' ? 0 : (height - 20) / 4 * 3} fill={'blue'} opacity={((node && hoveringItem?.id == node.id) || (!node && hoveringItem?.id == 0)) && hoveringItem?.mode == mode ? 1 : 0} />
    </svg>
  }

  function renderChilds(childs: WBSItemInfo[], x: number, y: number) {
    var nextChildY = 0;
    return (<g transform={translate(x, y)}>
      {childs?.map((w, i) => {
        var wbs = w.entity;
        var wbsStartY = nextChildY;
        nextChildY += p.items.filter(i => i.entity.code?.startsWith(wbs.code!)).length * childHeight;
        return (<g key={"root" + wbs.id} transform={translate(0, wbsStartY)} className="animated-rect">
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
          {renderChilds(p.items.filter(e => is(e.entity.parent, toLite(wbs))), 50, childHeight)}
          {renderAddNewItem(wbs, -21, 20, 20, 30, 'SiblingBefore')}
          {renderAddNewItem(wbs, rectWidth + 1, 20, 20, 30, 'SiblingAfter')}
          {renderAddNewItem(wbs, 0, yRule.size('wbsItem'), 20, 20, 'Child')}

          <path className="animated-rect"
          d={`M ${-25} ${-yRule.size('wbsItemMargin') - wbsStartY} ${-25} ${yRule.size('wbsItem') /2} ${0} ${yRule.size('wbsItem') /2}`}
          fill="none"
          stroke="black"
          strokeWidth="1" />
        </g>)
      })}
    </g>);
  }
}

