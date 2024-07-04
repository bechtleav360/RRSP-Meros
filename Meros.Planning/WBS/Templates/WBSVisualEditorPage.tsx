import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, EntityTable, TextBoxLine, EntityCombo, CheckboxLine } from '@framework/Lines'
import { useAPI, useForceUpdate, useSize } from '@framework/Hooks'
import { Entity, EntityControlMessage, getToString, is, isLite, JavascriptMessage, Lite, liteKey, newMListElement, OperationMessage, toLite } from '@framework/Signum.Entities'
import { classes } from '@framework/Globals'
import { WBSClient } from '../WBSClient'
import { UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { KeyNames } from '@framework/Components'
import { AutoFocus } from '@framework/Components/AutoFocus'
import { GraphExplorer } from '@framework/Reflection'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import { useParams } from 'react-router'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { newLite } from '@framework/Reflection';
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule'
import './WBS.css'
import TextEllipsis from '@extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { Color } from '@framework/Basics/Color'
import { translate } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { EntityOperations } from '@framework/Operations/EntityOperations'
import MessageModal from '@framework/Modals/MessageModal'
import { NewItemPosition, WBSItemEntity, WBSItemOperation, WBSMessage, WBSModel } from '../Meros.Planning.WBS'

interface Cell {
  row: number;
  column: number;
}

export default function WBSVisualEditorPage(): React.JSX.Element {

  const params = useParams();
  const [refreshCount, setRefreshCount] = React.useState(0);
  const { size, setContainer, element: div } = useSize(100, 200, true);

  const [selectedItem, setSelectedItem ] = React.useState<WBSItemEntity | undefined>(undefined);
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

  var items = useAPI(signal => model?.project == null ? Promise.resolve(null) : WBSClient.API.getWBS(model.project), [model.project, refreshCount], { avoidReset: true });

  if (items === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>

  return (
    <div>
      <div className="row align-items-end">
        <div className="col-sm-3">
          <h3 className="my-2" style={{ color: "navy" }}>{WBSMessage.WorkBreakdownStructure.niceToString()}</h3>
        </div>
        <div className="col-sm-3">
          <AutoFocus>
            <EntityLine ctx={ctx.subCtx(m => m.project)} onChange={() => {
              if(ctx.value.project == null)
                setSelectedItem(undefined);
              forceUpdate();
              }} />
          </AutoFocus>
        </div>
      </div>
      <div className="row mt-3">
        <div className="col-2">
          <div className="me-1 p-2 h-100" style={{border: "1px solid gray"}}>
            <h5>{WBSItemEntity.niceName()}</h5>
            {selectedItem && <WBSItem entity={selectedItem} onSave={e => {
              setRefreshCount(refreshCount + 1);
              setSelectedItem(e);
            }}
            onDelete={() => {
                setRefreshCount(refreshCount + 1);
                setSelectedItem(undefined);
              }}
             />}
          </div>
        </div>
        <div className="col-10" style={{overflow: 'auto', maxHeight:750, border: "1px solid gray"}} ref={setContainer} >
            {items && model.project && div && <WBSVisualEditor 
                onReload={() => setRefreshCount(refreshCount + 1)}  
                items={items.filter(i => !i.entity.isNew)} 
                project={model.project} 
                selected={selectedItem}
                onSelected={e => setSelectedItem(e)}
                div={div}
                />}
        </div>
      </div>
    </div>
  );  
}

function WBSItem(p: {entity: WBSItemEntity, onSave: (e: WBSItemEntity) => void, onDelete: () => void})
{
  const forceUpdate = useForceUpdate();
  var ctx = TypeContext.root(p.entity).subCtx({formGroupStyle: 'Basic'});

  return (
  <div>
    <button className='btn btn-sm btn-primary my-4' onClick={e => {
      Operations.API.executeEntity(p.entity, WBSItemOperation.Save)
        .then(pack => {
        if(pack) {
          Operations.notifySuccess();
          p.onSave(pack.entity);
          forceUpdate();
        }
      });

    }}><FontAwesomeIcon icon="floppy-disk" className='me-2'/>{WBSMessage.Save.niceToString()}</button>

    <button className='btn btn-sm btn-outline-danger ms-2' onClick={e => {
      
      MessageModal.show({
        title: OperationMessage.Confirm.niceToString(),
        message: WBSMessage.PleaseConfirmYouWantToDeleteNode0WithAllSubNodes.niceToString().formatHtml(<strong style={{color: 'red'}}>{getToString(ctx.value)}</strong>),
        buttons: "yes_no",
        icon: "warning",
        style: "warning",
      }).then(result => { 
        if(result == 'yes'){
          Operations.API.deleteEntity(p.entity, WBSItemOperation.Delete).then(() => {
            Operations.notifySuccess();
            p.onDelete();
            forceUpdate();
          });    
        }});
    }}><FontAwesomeIcon icon="trash-can" className='me-2'/>{WBSMessage.Delete.niceToString()}</button>
    
    <AutoLine ctx={ctx.subCtx(w => w.code)} readOnly />
    <AutoLine ctx={ctx.subCtx(w => w.deliveryItem)} />
    <EntityLine ctx={ctx.subCtx(w => w.parent)} findOptions={{queryName: WBSItemEntity, filterOptions:[
      {token: WBSItemEntity.token(w => w.project), value: p.entity.project},
      {token: WBSItemEntity.token(w => w.code), operation: 'NotStartsWith', value: p.entity.code}
      ]}}/>
    <AutoLine ctx={ctx.subCtx(w => w.description)} />
    <AutoLine ctx={ctx.subCtx(w => w.estimate)} />
    <AutoLine ctx={ctx.subCtx(w => w.uncertainty)} />
    <AutoLine ctx={ctx.subCtx(w => w.skillOrArea)} />
    <CheckboxLine ctx={ctx.subCtx(w => w.isRoadmap)} inlineCheckbox={'block'} />
    <CheckboxLine ctx={ctx.subCtx(w => w.isEpic)} inlineCheckbox={'block'} />
    <CheckboxLine ctx={ctx.subCtx(w => w.isBookable)} inlineCheckbox={'block'} />
  </div>
  );
}

function WBSVisualEditor(p: {
  onReload: () => void,
  div: HTMLDivElement,
  items: WBSClient.WBSItemInfo[],
  project: Lite<ProjectEntity>,
  selected?: WBSItemEntity,
  onSelected: (e : WBSItemEntity | undefined) => void,
}) {
  
  const [hoveringItem, setHoveringItem] = React.useState<{id:string | number, mode: NewItemPosition} | null>(null);
  const [collapsedItems, setCollapsedItems] = React.useState<Array<Lite<WBSItemEntity>>>([]);
  const [projectIsCollapsed, setProjectIsCollapsed] = React.useState(false);
 
  var yRule = Rule.create({
    margin: 5,
    project: 50,
    projectMargin: 50,
    wbsItem: 40,
    wbsItemMargin: 15,
  });

  function handleClick(e: React.MouseEvent<SVGElement, MouseEvent>, liteOrEntity: Lite<Entity> | Entity) {
    e.preventDefault();
    e.stopPropagation();
    p.onSelected(WBSItemEntity.isInstance(liteOrEntity) ? liteOrEntity : undefined);
  }

  var mouseCursor = "pointer";
  var rectWidth = 200;
  var rectHeight = yRule.size('wbsItem');
  var rectColor = 'lightBlue';
  var projectColor = '#3dada7';
  var chartHeight = Math.max(yRule.start('wbsItem'), 600);
  var childY = 0;
  var nodeHeight = yRule.size('wbsItem') + yRule.size('wbsItemMargin');
  var nextRootX = 20;
  var roots = p.items.filter(i => !i.entity.isNew && i.entity.parent == null);
  var minWidth = p.div.clientWidth - 50;
  var chartWidth = projectIsCollapsed || p.items.length == 0 ? minWidth : 0;
  if(!projectIsCollapsed) {
    roots.forEach((w, i) => {
       chartWidth += (rectWidth + getNodeAndChildsLevel(w) * 50);       
    });
    chartHeight += (roots.map((w, i) => getNodeAndChildsHeight(w.entity)).max() ?? 0);
  }
  chartWidth = Math.max(minWidth, chartWidth);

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
        fill={projectColor}
        strokeWidth={1}
        stroke="gray"        
      />
      <TextEllipsis className="animated-rect"
          transform={translate(10, yRule.size('project') / 2)}
          textAnchor="start"
          maxWidth={rectWidth - 10}
          dominantBaseline="middle"
          fill={Color.parse(projectColor).opositePole().toString()}
          style={{ fontWeight: "bold", fontSize: "14px" }}
        >
          {getToString(p.project)}
      </TextEllipsis>      
      {renderAddNewItem(null!, 0, yRule.size('project'), 20, 20, 'Child')}
    </g>

    {!projectIsCollapsed && <g>
      {roots.map((w, i) => {
        var wbs = w.entity;
        var startY = yRule.end('projectMargin');
        var startX = nextRootX;
        nextRootX += (rectWidth + getNodeAndChildsLevel(w) * 50);
        childY = 0;

        return (<g key={"root" + wbs.id} transform={translate(startX, startY)} className="animated-rect">
          <rect className="animated-rect"
            rx={7}
            transform={translate(0, 0)}
            width={rectWidth}
            height={rectHeight}
            fill={rectColor}
            strokeWidth={is(wbs, p.selected) ? 3 : 1}
            stroke={is(wbs, p.selected) ? "orange" : "gray"}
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
          {renderChilds(p.items.filter(e => is(e.entity.parent, toLite(wbs))), 50, nodeHeight) }
          {renderAddNewItem(wbs, -21, 20, 20, 20, 'SiblingBefore')}
          {renderAddNewItem(wbs, rectWidth + 1, 20, 20, 20, 'SiblingAfter')}
          {renderAddNewItem(wbs, 0, yRule.size('wbsItem'), 20, 20, 'Child')}
        </g>)
      })}
    </g>}
    <g>
      {!projectIsCollapsed && p.items.filter(i => i.entity.parent == null).map((w, i) => {
        var wbs = w.entity;
        if(i == 0)
            nextRootX = 20;
        var startX = nextRootX;
        nextRootX += (rectWidth + getNodeAndChildsLevel(w) * 50);
        return (<g key={"rootline" + wbs.id} className="animated-rect">
          <path className="animated-rect"
          d={`M ${projectStartX + rectWidth / 2} ${yRule.end('project')} ${projectStartX + rectWidth / 2} ${yRule.end('project') + 25} ${startX + rectWidth / 2} ${yRule.end('project') + 25} ${startX + rectWidth / 2} ${yRule.start('wbsItem')}`}
          fill="none"
          stroke="black"
          strokeWidth="1" />
        </g>)
      })}
      {roots.length > 0 && renderCollapseExpand(null, projectStartX + rectWidth / 2 - 8, yRule.end('project') - 8, 16, 16)}
    </g>
  </svg>);

  function renderAddNewItem(node: WBSItemEntity | null, x: number, y: number, width: number, height: number, mode: NewItemPosition) {
    return <svg x={x} y={y} width={width} height={height} cursor={mouseCursor}
      onMouseEnter={() => setHoveringItem({ id: node ? node.id! : 0, mode: mode })} onMouseLeave={() => setHoveringItem(null)}
      onClick={() => { WBSClient.API.addWBSItem({ node: node ? toLite(node) : null, project: p.project, position: mode }).then(r => { if (r) p.onReload() }) }}>
      <title>{mode}</title>
      {<rect x={0} y={0} width={width} height={height} fill={'white'} opacity={((node && hoveringItem?.id == node.id) || (!node && hoveringItem?.id == 0)) && hoveringItem?.mode == mode ? 0.1 : 0} />}
      <FontAwesomeIcon
        icon={mode == 'SiblingBefore' ? "chevron-square-left" : mode == 'SiblingAfter' ? "chevron-square-right" : "chevron-square-down"}
        width={20} height={20} x={0} y={mode == 'Child' ? 0 : (height - 20) / 4 * 3} fill={'blue'}
        opacity={((node && hoveringItem?.id == node.id) || (!node && hoveringItem?.id == 0)) && hoveringItem?.mode == mode ? 1 : 0} />
    </svg>
  }

  function renderCollapseExpand(node: Lite<WBSItemEntity> | null, x: number, y: number, width: number, height: number) {
    var isCollapsed = node ? collapsedItems.some(l => is(l, node)) : projectIsCollapsed;
    return <svg x={x} y={y} width={width} height={height} cursor={mouseCursor}        
        onClick={e => {
          if(node) {
            setCollapsedItems(list => {
              if (list.some(l => is(l, node)))
                return [...list.filter(l => !is(l, node))];
              var nodeCode = p.items.filter(n => is(toLite(n.entity), node)).single().entity.code;
              var sCode = p.selected?.code;
              if(sCode && nodeCode && sCode != nodeCode && sCode.startsWith(nodeCode))
                p.onSelected(undefined);
              return [...list, node];
            });  
          }
          else {
            setProjectIsCollapsed(a => !a);
          }
        }}
        >
        <rect x={2} y={2} width={width-4} height={height-4} fill={'white'} />
        <FontAwesomeIcon icon={isCollapsed ? "plus-square" : "minus-square"} width={16} height={16} x={0} y={0} fill={'blue'} />
    </svg>
  }

  function getNodeAndChildsHeight(node: WBSItemEntity) : number {
    var height = nodeHeight;
    var childs = p.items.filter(e => is(e.entity.parent, toLite(node)));
    if(!collapsedItems.some(i => is(i, toLite(node))))
      childs.forEach(childNode => 
      {
          height += getNodeAndChildsHeight(childNode.entity);
      });
    return height;
  }

  function getNodeAndChildsLevel(node: WBSClient.WBSItemInfo) : number {
    var level = node.level;
    var childs = p.items.filter(e => is(e.entity.parent, toLite(node.entity)));
    if(!collapsedItems.some(i => is(i, toLite(node.entity))))
      childs.forEach(childNode => 
      {
          level = Math.max(level, getNodeAndChildsLevel(childNode));
      });
    return level;
  }

  function renderChilds(childs: WBSClient.WBSItemInfo[], x: number, y: number) {
    var nextChildY = 0;
    var isParentCollapsed = childs?.length > 0 && collapsedItems.some(i => is(i, childs.first().entity.parent));
    return (<g transform={translate(x, y)}>
      {!isParentCollapsed && childs?.map((w, i) => {
        var wbs = w.entity;
        var wbsStartY = nextChildY;        
        nextChildY += getNodeAndChildsHeight(wbs);
        return (<g key={"root" + wbs.id} transform={translate(0, wbsStartY)} className="animated-rect">
          <rect className="animated-rect"
            rx={7}
            transform={translate(0, 0)}
            width={rectWidth}
            height={rectHeight}
            fill={rectColor}
            strokeWidth={is(wbs, p.selected) ? 3 : 1}
            stroke={is(wbs, p.selected) ? "orange" : "gray"}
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
          {renderChilds(p.items.filter(e => is(e.entity.parent, toLite(wbs))), 50, nodeHeight)}
          {renderAddNewItem(wbs, -21, 20, 20, 20, 'SiblingBefore')}
          {renderAddNewItem(wbs, rectWidth + 1, 20, 20, 20, 'SiblingAfter')}
          {renderAddNewItem(wbs, 0, yRule.size('wbsItem'), 20, 20, 'Child')}

          <path className="animated-rect"
          d={`M ${-25} ${-yRule.size('wbsItemMargin') - wbsStartY} ${-25} ${yRule.size('wbsItem') /2} ${0} ${yRule.size('wbsItem') /2}`}
          fill="none"
          stroke="black"
          strokeWidth="1" />
        </g>)
      })}
      {childs?.length > 0 && renderCollapseExpand(childs.first().entity.parent!, -25 -8, -25, 16, 16)}
    </g>);
  }
}

