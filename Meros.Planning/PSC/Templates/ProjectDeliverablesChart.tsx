import * as React from 'react'
import { TypeContext, AutoLine, EntityLine, TextAreaLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate, useSize } from '@framework/Hooks'
import { Entity, JavascriptMessage, Lite, OperationMessage, getToString, is, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Operations } from '@framework/Operations'
import { ProjectEntity } from '../../../Meros.Project/Meros.Project'
import { NewNodePosition, PSCMessage, ProjectDeliverableEntity, ProjectDeliverableOperation } from '../Meros.Planning.PSC'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useSignalRCallback, useSignalRConnection, useSignalRGroup } from '../../../../Framework/Signum/React/useSignalR'
import { GraphExplorer, MemberInfo, getOperationInfo } from '@framework/Reflection'
import { HubConnectionState } from '@microsoft/signalr'
import MessageModal from '../../../../Framework/Signum/React/Modals/MessageModal'
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as AppContext from '@framework/AppContext'
import { PSCClient, CollaboratedUsers, isLockedByUser, BorderedText, FocusableItem, ControlWithHelp, BorderedHtml, createRGB, isReadOnly, errorMsg, handleDelete } from '../PSCClient'
import { urlProviders } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto'
import ProjectMemberLine from '../../../Meros.Project/Templates/ProjectMemberLine';
import { HelpClient } from '@extensions/Signum.Help/HelpClient';
import { HelpIcon } from '../../../../Framework/Extensions/Signum.Help/HelpWidget'
import { AutoFocus } from '../../../../Framework/Signum/React/Components/AutoFocus'
import { TypeHelpEntity } from '../../../../Framework/Extensions/Signum.Help/Signum.Help'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { ValidationError } from '../../../../Framework/Signum/React/Services'
import { DomUtils, isPromise } from '../../../../Framework/Signum/React/Globals'
import HtmlEditorLine from '../../../../Framework/Extensions/Signum.HtmlEditor/HtmlEditorLine'
import { Rule } from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/Rule'
import { translate } from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/ChartUtils'
import TextEllipsis from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { Color } from '../../../../Framework/Signum/React/Basics/Color'
import { Options, getUserInitials } from '../../../../Framework/Extensions/Signum.Authorization/Templates/UserCircle'
import { IHasChanges } from '../../../../Framework/Signum/React/TypeContext'
import { FileMessage } from '../../../../Framework/Extensions/Signum.Files/Signum.Files'

export default function ProjectDeliverablesChart(p: { project: Lite<ProjectEntity>, innerRef: React.Ref<IHasChanges> }) {

  const forceUpdate = useForceUpdate();
  const svgRef = React.useRef<SVGSVGElement>(null);

  const user = toLite(AppContext.currentUser! as UserEntity);

  const projectId = p.project.id!.toString();
  const hubKey = `${ProjectDeliverableEntity.typeName}${projectId}`;
  var hasWriteAccess = React.useMemo(() => ProjectDeliverableEntity.tryTypeInfo()?.maxTypeAllowed == 'Write', []);
  const { size, setContainer, element: div } = useSize(100, 200, true);

  const conn = useSignalRConnection("/api/pschub");
  const [connections, reloadConnections] = useAPIWithReload(() => conn && conn.state == HubConnectionState.Connected ?
    conn?.invoke<PSCClient.PSCConnection[]>("GetConnections", hubKey) : null, [conn?.state, hubKey], { avoidReset: true });
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const [nodes, reloadNodes] = useAPIWithReload((signal, oldData?: ProjectDeliverableEntity[]) => Finder.fetchEntities({
    queryName: ProjectDeliverableEntity,
    filterOptions: [
      { token: ProjectDeliverableEntity.token(p => p.entity.project), value: p.project },
    ],
  }).then(list => {
    list.sort((a, b) => collator.compare(a.routeId!, b.routeId!));
    var modifiedNodes = oldData?.filter(c => !c.isNew && (c.modified || (c.mixins && Object.values(c.mixins).some(m => m.modified))) && c.saving != 'saved');
    modifiedNodes?.forEach(oldItem => {
      var newItem = list.singleOrNull(d => d.id == oldItem?.id);
      if (newItem) {
        newItem.title = oldItem.title;
        newItem.parent = oldItem.parent;
        newItem.description = oldItem.description;
        newItem.owner = oldItem.owner;
        newItem.otherInformation = oldItem.otherInformation;
        newItem.mixins = structuredClone(oldItem.mixins);
        newItem.error = structuredClone(oldItem.error);
        newItem.saving = oldItem.saving;
        newItem.modified = true;
      }
    });

    var prevNewDeliverable = oldData?.singleOrNull(g => Boolean(g.isNew));
    var newDeliverable = prevNewDeliverable && prevNewDeliverable.saving != 'saved' ? prevNewDeliverable : ProjectDeliverableEntity.New({ project: p.project });
    if (hasWriteAccess)
      list.push(newDeliverable);
    return list;
  }), [p.project], { avoidReset: true });

  React.useImperativeHandle(p.innerRef, () => ({
    entityHasChanges: () => nodes?.some(a => (a.saving == "error" || a.saving instanceof Promise)) ? true : undefined
  }), [p.innerRef, nodes]);

  const [selectedItem, setSelectedItem] = React.useState<ProjectDeliverableEntity | undefined>(undefined);

  useSignalRGroup(conn, {
    enterGroup: co => co.send("EnterPSC", hubKey, user),
    exitGroup: co => co.send("ExitPSC", hubKey),
    deps: []
  });

  useSignalRCallback(conn, "ReloadNodes", () => reloadNodes(), []);

  useSignalRCallback(conn, "UsersChanged", () => reloadConnections(), []);

  var typeHelp = useAPI(() => HelpClient.API.type(ProjectDeliverableEntity.typeName), []);

  if (nodes === undefined || connections === undefined || typeHelp === undefined)
    return JavascriptMessage.loading.niceToString();

  function handleFocus(node: ProjectDeliverableEntity) {
    if (!hasWriteAccess)
      return;

    var oldSelected = toLite(selectedItem);
    setSelectedItem(node);

    if (!isReadOnly(node, connections!)) {
      conn?.send("AddLock", hubKey, toLite(node));
    }

    if (connections?.filter(c => is(c.user, user) && c.locked.some(l => is(l, oldSelected)))) {
      conn?.send("RemoveLock", hubKey, oldSelected);
    }
  }

  function handleSave(node: ProjectDeliverableEntity) {
    var lite = toLite(node, node.isNew);

    var { saving, ...cloned } = node;
    if (node.isNew || (GraphExplorer.hasChanges(cloned))) {
      node.saving = Operations.API.executeEntity(cloned, ProjectDeliverableOperation.Save).then(g => {
        node.saving = "saved"
        forceUpdate();
        if (lite.id) {
          setSelectedItem(undefined);
          conn?.send("RemoveLock", hubKey, lite);
        }
      }, error => {
        if (error instanceof ValidationError) {
          GraphExplorer.setModelState(node, error.modelState, "");
        }
        node.saving = "error";
        forceUpdate();
      });
    } else {
      setSelectedItem(undefined);
      conn?.send("RemoveLock", hubKey, lite);
    }
  }

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <CollaboratedUsers connections={connections} />
        </div>
        <div className="col-sm-6 text-end">
          <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
            if (!svgRef.current)
              return;

            downloadChart(svgRef.current, getToString(p.project));
          }}>
            <FontAwesomeIcon icon="download" className="me-1" title={FileMessage.DownloadFile.niceToString()} />{FileMessage.DownloadFile.niceToString()}
          </button>
        </div>
      </div>

      <div className="row mt-1">
        <div className="col-2" >
          <div className="me-1 p-2 h-100" style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', border: "1px solid gray" }}>
            <h5>{ProjectDeliverableEntity.niceName()}</h5>
            {selectedItem && <NodeDetail
              hasWriteAccess={hasWriteAccess}
              entity={nodes.single(s => is(s, selectedItem))}
              onSave={e => handleSave(e)}
              onDelete={() => {
                setSelectedItem(undefined);
                reloadNodes();
              }}
              connections={connections ?? []}
              nodes={nodes}
              typeHelp={typeHelp}
            />}
          </div>
        </div>
        <div className="col-10" style={{ maxHeight: (window.visualViewport?.height ?? 600) - 200, overflow: 'auto', border: "1px solid gray" }} ref={setContainer} >
          {nodes && div && <NodesTree
            onReload={reloadNodes}
            nodes={nodes.filter(n => !n.isNew)}
            project={p.project}
            selected={selectedItem}
            onSelected={e => setSelectedItem(e)}
            div={div}
            connections={connections ?? []}
            onRefresh={reloadNodes}
            onFocus={e => handleFocus(e)}
            onSaveAndRemoveLock={(e) => handleSave(e)}
            svgRef={svgRef}
          />}
        </div>
      </div>
    </div>
  );
}

function NodesTree(p: {
  onReload: () => void,
  div: HTMLDivElement,
  nodes: ProjectDeliverableEntity[],
  project: Lite<ProjectEntity>,
  selected: ProjectDeliverableEntity | undefined,
  onSelected: (e: ProjectDeliverableEntity | undefined) => void,
  connections: PSCClient.PSCConnection[],
  onRefresh: () => void,
  onFocus: (n: ProjectDeliverableEntity) => void,
  onSaveAndRemoveLock: (n: ProjectDeliverableEntity, s?: ProjectDeliverableEntity) => void,
  svgRef: React.RefObject<SVGSVGElement>
}) {

  const [hoveringItem, setHoveringItem] = React.useState<{ id: string | number, mode: NewNodePosition | 'All' } | null>(null);
  const [collapsedItems, setCollapsedItems] = React.useState<Array<Lite<ProjectDeliverableEntity>>>([]);
  const [projectIsCollapsed, setProjectIsCollapsed] = React.useState(false);

  var yRule = Rule.create({
    margin: 5,
    project: 50,
    projectMargin: 50,
    wbsItem: 40,
    wbsItemMargin: 15,
  });

  function handleClick(e: React.MouseEvent<SVGElement, MouseEvent>, node: ProjectDeliverableEntity) {
    e.preventDefault();
    e.stopPropagation();
    p.onFocus(node);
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
  var roots = p.nodes.filter(n => !n.isNew && n.parent == null);
  var minWidth = p.div.clientWidth - 50;
  var chartWidth = projectIsCollapsed || p.nodes.length == 0 ? minWidth : 0;

  if (!projectIsCollapsed) {
    roots.forEach((n, i) => {
      chartWidth += (rectWidth + getNodeAndChildrenLevel(n) * 50);
    });
    chartHeight += (roots.map((w, i) => getNodeAndChildrenHeight(w)).max() ?? 0);
  }
  chartWidth = Math.max(minWidth, chartWidth);

  var projectStartX = (chartWidth - rectWidth) / 2;
  return (<svg xmlns="http://www.w3.org/2000/svg"
    ref={p.svgRef}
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
      {renderAddNewChild(null!, 0, yRule.size('project'), 20, 20)}
    </g>

    {!projectIsCollapsed && <g>
      {roots.map((n, i) => {
        var startY = yRule.end('projectMargin');
        var startX = nextRootX;
        nextRootX += (rectWidth + getNodeAndChildrenLevel(n) * 50);
        childY = 0;
        var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(n, n.isNew))));
        var readOnly = isReadOnly(n, p.connections);

        return (<g key={"root" + n.id} transform={translate(startX, startY)} className="animated-rect">
          <rect className="animated-rect"
            rx={7}
            onMouseEnter={() => setHoveringItem({ id: n.id!, mode: 'All' })} onMouseLeave={() => setHoveringItem(null)}
            transform={translate(0, 0)}
            width={rectWidth}
            height={rectHeight}
            fill={readOnly ? 'gray' : rectColor}
            strokeWidth={is(n, p.selected) ? 3 : 1}
            stroke={is(n, p.selected) ? "orange" : "gray"}
            cursor={mouseCursor}
            onClick={e => handleClick(e, n)}
          />
          {focusedUsers?.length > 0 && getProfilePhotoSVG(focusedUsers.first().user, 20)}
          <TextEllipsis className="animated-rect"
            onMouseEnter={() => setHoveringItem({ id: n.id!, mode: 'All' })} onMouseLeave={() => setHoveringItem(null)}
            transform={translate(10, rectHeight / 2)}
            textAnchor="start"
            maxWidth={rectWidth - 10}
            dominantBaseline="middle"
            fill={Color.parse(rectColor).opositePole().toString()}
            style={{ fontWeight: "bold", fontSize: "14px" }}
            cursor={mouseCursor}
            onClick={e => handleClick(e, n)}
          >
            {getToString(n)}
          </TextEllipsis>
          {renderChildren(n, p.nodes.filter(cn => is(cn.parent, toLite(n))), 50, nodeHeight)}
          {renderAddNewSibling(n, rectWidth + 1, 20, 20, 20)}
          {renderAddNewChild(n, 0, yRule.size('wbsItem'), 20, 20)}
        </g>)
      })}
    </g>}
    <g>
      {!projectIsCollapsed && p.nodes.filter(n => n.parent == null).map((n, i) => {
        if (i == 0)
          nextRootX = 20;
        var startX = nextRootX;
        nextRootX += (rectWidth + getNodeAndChildrenLevel(n) * 50);
        return (<g key={"rootline" + n.id} className="animated-rect">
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

  function renderAddNewChild(node: ProjectDeliverableEntity | null, x: number, y: number, width: number, height: number) {
    return <svg x={x} y={y} width={width} height={height} cursor={mouseCursor}
      onMouseEnter={() => setHoveringItem({ id: node ? node.id! : 0, mode: 'Child' })} onMouseLeave={() => setHoveringItem(null)}
      onClick={e => {
        e.preventDefault();
        var child = ProjectDeliverableEntity.New({ project: p.project, parent: node ? toLite(node) : null, title: node ? PSCMessage.ChildOf0.niceToString(node.routeId) : PSCMessage.RootNode.niceToString() });
        Operations.API.executeEntity(child, ProjectDeliverableOperation.Save).then(g => p.onRefresh());
      }}>
      <title>{PSCMessage.AddChild.niceToString()}</title>
      {<rect x={0} y={0} width={width} height={height} fill={'white'} opacity={((node && hoveringItem?.id == node.id) || (!node && hoveringItem?.id == 0)) && (hoveringItem?.mode == 'Child' || hoveringItem?.mode == 'All') ? 0.1 : 0} />}
      <FontAwesomeIcon
        icon={"chevron-square-down"}
        width={20} height={20} x={0} y={0} fill={'blue'}
        opacity={((node && hoveringItem?.id == node.id) || (!node && hoveringItem?.id == 0)) && (hoveringItem?.mode == 'Child' || hoveringItem?.mode == 'All') ? 1 : 0} />
    </svg>
  }

  function renderAddNewSibling(node: ProjectDeliverableEntity, x: number, y: number, width: number, height: number) {
    return <svg x={x} y={y} width={width} height={height} cursor={mouseCursor}
      onMouseEnter={() => setHoveringItem({ id: node.id!, mode: 'SiblingAfter' })} onMouseLeave={() => setHoveringItem(null)}
      onClick={e => {
        e.preventDefault();
        var sibling = ProjectDeliverableEntity.New({ project: node.project, parent: node.parent, title: PSCMessage.SiblingOf0.niceToString(node.routeId) });
        Operations.API.executeEntity(sibling, ProjectDeliverableOperation.Save).then(g => p.onRefresh());
      }}>
      <title>{PSCMessage.AddSibling.niceToString()}</title>
      {<rect x={0} y={0} width={width} height={height} fill={'white'} opacity={((node && hoveringItem?.id == node.id) || (!node && hoveringItem?.id == 0)) && (hoveringItem?.mode == 'SiblingAfter' || hoveringItem?.mode == 'All') ? 0.1 : 0} />}
      <FontAwesomeIcon
        icon={"chevron-square-right"}
        width={20} height={20} x={0} y={(height - 20) / 4 * 3} fill={'blue'}
        opacity={((node && hoveringItem?.id == node.id) || (!node && hoveringItem?.id == 0)) && (hoveringItem?.mode == 'SiblingAfter' || hoveringItem?.mode == 'All') ? 1 : 0} />
    </svg>
  }

  function renderCollapseExpand(node: ProjectDeliverableEntity | null, x: number, y: number, width: number, height: number) {
    var isCollapsed = node ? collapsedItems.some(l => is(l, node)) : projectIsCollapsed;
    return <svg x={x} y={y} width={width} height={height} cursor={mouseCursor}
      onClick={e => {
        if (node) {
          setCollapsedItems(list => {
            if (list.some(l => is(l, node)))
              return [...list.filter(l => !is(l, node))];
            var nodeRouteId = p.nodes.filter(n => is(toLite(n), node)).single().routeId;
            var sRouteId = p.selected?.routeId;
            if (sRouteId && nodeRouteId && sRouteId != nodeRouteId && sRouteId.startsWith(nodeRouteId))
              p.onSelected(undefined);
            return [...list, toLite(node)];
          });
        }
        else {
          setProjectIsCollapsed(a => !a);
        }
      }}
    >
      <rect x={2} y={2} width={width - 4} height={height - 4} fill={'white'} />
      <FontAwesomeIcon icon={isCollapsed ? "plus-square" : "minus-square"} width={16} height={16} x={0} y={0} fill={'blue'} />
    </svg>
  }

  function getNodeAndChildrenHeight(node: ProjectDeliverableEntity): number {
    var height = nodeHeight;
    var children = p.nodes.filter(e => is(e.parent, toLite(node)));
    if (!collapsedItems.some(i => is(i, toLite(node))))
      children.forEach(childNode => {
        height += getNodeAndChildrenHeight(childNode);
      });
    return height;
  }

  function getNodeAndChildrenLevel(node: ProjectDeliverableEntity): number {
    var level = node.routeId!.match(/\./g)?.length ?? 1;
    var children = p.nodes.filter(n => is(n.parent, toLite(node)));
    if (!collapsedItems.some(i => is(i, toLite(node))))
      children.forEach(childNode => {
        level = Math.max(level, getNodeAndChildrenLevel(childNode));
      });
    return level;
  }

  function renderChildren(parent: ProjectDeliverableEntity, children: ProjectDeliverableEntity[], x: number, y: number) {
    var nextChildY = 0;
    var isParentCollapsed = collapsedItems.some(i => is(i, parent));
    return (<g transform={translate(x, y)}>
      {!isParentCollapsed && children?.map((n, i) => {

        var nodeStartY = nextChildY;
        nextChildY += getNodeAndChildrenHeight(n);
        var focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(n, n.isNew))));
        var readOnly = isReadOnly(n, p.connections);

        return (<g key={"root" + n.id} transform={translate(0, nodeStartY)} className="animated-rect">
          <rect className="animated-rect"
            onMouseEnter={() => setHoveringItem({ id: n.id!, mode: 'All' })} onMouseLeave={() => setHoveringItem(null)}
            rx={7}
            transform={translate(0, 0)}
            width={rectWidth}
            height={rectHeight}
            fill={readOnly ? 'gray' : rectColor}
            strokeWidth={is(n, p.selected) ? 3 : 1}
            stroke={is(n, p.selected) ? "orange" : "gray"}
            cursor={mouseCursor}
            onClick={e => handleClick(e, n)}
          />
          {focusedUsers?.length > 0 && getProfilePhotoSVG(focusedUsers.first().user, 20)}
          <TextEllipsis className="animated-rect"
            onMouseEnter={() => setHoveringItem({ id: n.id!, mode: 'All' })} onMouseLeave={() => setHoveringItem(null)}
            transform={translate(10, rectHeight / 2)}
            textAnchor="start"
            maxWidth={rectWidth - 10}
            dominantBaseline="middle"
            fill={Color.parse(rectColor).opositePole().toString()}
            style={{ fontWeight: "bold", fontSize: "14px" }}
            cursor={mouseCursor}
            onClick={e => handleClick(e, n)}
          >
            {getToString(n)}
          </TextEllipsis>
          {renderChildren(n, p.nodes.filter(cn => is(cn.parent, toLite(n))), 50, nodeHeight)}
          {renderAddNewSibling(n, rectWidth + 1, 20, 20, 20)}
          {renderAddNewChild(n, 0, yRule.size('wbsItem'), 20, 20)}

          <path className="animated-rect"
            d={`M ${-25} ${-yRule.size('wbsItemMargin') - nodeStartY} ${-25} ${yRule.size('wbsItem') / 2} ${0} ${yRule.size('wbsItem') / 2}`}
            fill="none"
            stroke="black"
            strokeWidth="1" />
        </g>)
      })}
      {children?.length > 0 && renderCollapseExpand(parent, -25 - 8, -25, 16, 16)}
    </g>);
  }
}

function getProfilePhotoSVG(user: Lite<UserEntity>, size?: number) {
  size = size ?? 40;
  var url = urlProviders.map(f => f(user, size!)).notNull().firstOrNull();

  if (!url) {
    var color = Options.getUserColor(user);
    return <svg width={size} height={size} x={-size/2} y={-size/2} >
      <circle cx={size / 2} cy={size / 2} r={size / 2} fill={color} strokeWidth={1} stroke="gray" />

      <text transform={translate(size/5, size / 4  * 3)} fontSize={12 }>{getUserInitials(user)}</text>
    </svg>;
  }

  else if (isPromise(url)) {
    url.then(val => {
      return <svg width={size} height={size} >
        <defs>
          <clipPath id="circleView">
            <circle cx={size / 2} cy={size / 2} r={size / 2} fill="#FFFFFF" />
          </clipPath>
        </defs>
        <image
          width={size}
          height={size}
          xlinkHref={val ?? ""}
          clip-path="url(#circleView)"
          style={{ display: 'block' }}
        />
      </svg>
    })
  } else {
    return <svg width={size} height={size} x={-size} y={-size} >
      <defs>
        <clipPath id="circleView">
          <circle cx={size / 2} cy={size / 2} r={size / 2} fill="#FFFFFF" />
        </clipPath>
      </defs>
      <image
        width={size}
        height={size}
        xlinkHref={url ?? ""}
        clipPath="url(#circleView)"
      />
    </svg>
  }
}

function NodeDetail(p: {
  hasWriteAccess: boolean,
  entity: ProjectDeliverableEntity,
  onSave: (e: ProjectDeliverableEntity) => void,
  onDelete: () => void,
  connections: PSCClient.PSCConnection[],
  nodes: ProjectDeliverableEntity[],
  typeHelp?: TypeHelpEntity

}) {
  var ctx = TypeContext.root(p.entity).subCtx({ formGroupStyle: 'Basic', readOnly: !p.hasWriteAccess || (!p.entity.isNew && isReadOnly(p.entity, p.connections)) ? true : undefined });

  return (
    <div>
      {!ctx.readOnly && <div>
        <a className='btn btn-sm btn-primary my-4' onClick={e => {
          e.preventDefault();
          p.onSave(p.entity);
        }}><FontAwesomeIcon icon="floppy-disk" className='me-2' />{getOperationInfo(ProjectDeliverableOperation.Save, ProjectDeliverableEntity).niceName}</a>
        <a className='btn btn-sm btn-danger ms-2' onClick={e => handleDelete(e, p.entity, ProjectDeliverableOperation.Delete.key, p.onDelete, p.connections, p.nodes)}><FontAwesomeIcon icon="trash-can" className='me-2' />{getOperationInfo(ProjectDeliverableOperation.Delete, ProjectDeliverableEntity).niceName}</a>
      </div>}

      <AutoLine ctx={ctx.subCtx(n => n.routeId)} readOnly />
      <TextAreaLine ctx={ctx.subCtx(n => n.title)} helpText={errorMsg(p.entity, ctx.memberInfo(n => n.title))} />
      <EntityLine ctx={ctx.subCtx(n => n.parent)}
        itemHtmlAttributes={{ style: { maxWidth: 110, whiteSpace: 'nowrap', overflow: 'clip' } }}
        findOptions={{
          queryName: ProjectDeliverableEntity,
          orderOptions: [{ token: ProjectDeliverableEntity.token(g => g.routeId), orderType: 'Ascending' }],
          filterOptions: [
            { token: ProjectDeliverableEntity.token(n => n.routeId), operation: "StartsWith", pinned: { active: "WhenHasValue", splitValue: true } },
            { token: ProjectDeliverableEntity.token(n => n.project), value: p.entity.project, frozen: true },
            { token: ProjectDeliverableEntity.token(n => n.routeId), operation: 'NotStartsWith', value: p.entity.routeId, frozen: true },
          ]
        }} helpText={errorMsg(p.entity, ctx.memberInfo(n => n.parent))} />
      <ProjectMemberLine ctx={ctx.subCtx(n => n.owner)} project={p.entity.project} helpText={errorMsg(p.entity, ctx.memberInfo(n => n.owner))} />
      {ControlWithHelp(p.entity, ctx.subCtx(n => n.description), <HtmlEditorLine ctx={ctx.subCtx(n => n.description)}
        readOnly={ctx.readOnly ? true : undefined}
        small
        toolbarButtons={() => <div />}
        spellCheck
      />, p.connections, p.typeHelp)}
      {ControlWithHelp(p.entity, ctx.subCtx(n => n.otherInformation), <HtmlEditorLine ctx={ctx.subCtx(n => n.otherInformation)}
        readOnly={ctx.readOnly ? true : undefined}
        small
        toolbarButtons={() => <div />}
        spellCheck
      />, p.connections, p.typeHelp)}
    </div>
  );
}

const downloadChart = (svg: SVGSVGElement, title: string) => {

  if (svg == null)
    return;

  const data = (new XMLSerializer()).serializeToString(svg);
  const svgBlob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });

  const url = URL.createObjectURL(svgBlob);

  const a = document.createElement('a');
  a.download = `${title} ${ProjectDeliverableEntity.nicePluralName()}.svg`;
  document.body.appendChild(a);
  a.href = url;
  a.click();
  a.remove();
};
