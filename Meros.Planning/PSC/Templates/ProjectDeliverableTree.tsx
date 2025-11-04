import * as React from 'react';
import { Lite, getToString, is, toLite } from '@framework/Signum.Entities';
import { Operations } from '@framework/Operations';
import { IDomainEntity, ProjectEntity } from '../../../Meros.Project/Meros.Project';
import { NewNodePosition, PSCMessage, ProjectDeliverableEntity, ProjectDeliverableOperation } from '../Meros.Planning.PSC';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { UserEntity } from '../../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { PSCClient, isReadOnly } from '../PSCClient';
import { urlProviders } from '../../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';
import { isPromise } from '../../../../Framework/Signum/React/Globals';
import { Rule } from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/Rule';
import { translate } from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/ChartUtils';
import TextEllipsis from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/TextEllipsis';
import { Color } from '../../../../Framework/Signum/React/Basics/Color';
import { Options, getUserInitials } from '../../../../Framework/Extensions/Signum.Authorization/Templates/UserCircle';


const FONT_SIZE = 14;
const TEXT_LINE_HEIGHT = 20;
const HORIZONTAL_SPACING = 50;
const NODE_WIDTH = 200;
const CURSOR = "pointer";

export function DeliverablesTree(p: {
  onReload: () => void;
  div: HTMLDivElement;
  nodes: ProjectDeliverableEntity[];
  project: Lite<ProjectEntity>;
  selected: ProjectDeliverableEntity | undefined;
  onSelected: (e: ProjectDeliverableEntity | undefined) => void;
  connections: PSCClient.PSCConnection[];
  onFocus: (n: ProjectDeliverableEntity) => void;
  onSaveAndRemoveLock: (n: ProjectDeliverableEntity, s?: ProjectDeliverableEntity) => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
}) : React.JSX.Element {

  const [hovering, setHovering] = React.useState(false);
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  var yRule = Rule.create({
    margin: 5,
    project: 50,
    projectMargin: 50,
    nodeHeight: 40,
    nodeMargin: 15,
  });

  const handleClick = (e: React.MouseEvent<SVGElement, MouseEvent>, node: ProjectDeliverableEntity) => {
    e.preventDefault();
    e.stopPropagation();
    p.onFocus(node);
  };

  var projectColor = '#3dada7';
  var chartHeight = 600;
  var nextRootX = 20;
  var roots = p.nodes.filter(n => !n.isNew && n.parent == null);
  var minWidth = p.div.clientWidth - 50;
  var chartWidth = isCollapsed || p.nodes.length == 0 ? minWidth : 0;
  const [updated, setUpdated] = React.useState(false);

  React.useEffect(() => {
    setUpdated(true);
  }, []);

  if (!isCollapsed) {
    roots.forEach((n, i) => {
      chartWidth += (NODE_WIDTH + getNodeAndChildrenLevel(n) * HORIZONTAL_SPACING);
    });
    chartHeight += (roots.map((w, i) => p.nodes.filter(c => c.routeId?.startsWith(w.routeId!)).sum(c => calculateNodeHeight(splitTextIntoLines(getToString(c), NODE_WIDTH - 20, measureText), yRule.size('nodeHeight'), 20) + yRule.size('nodeMargin'))).max() ?? 600);
  }
  chartWidth = Math.max(minWidth, chartWidth);

  var projectStartX = (chartWidth - NODE_WIDTH) / 2;

  function measureText(text: string) {
    const context = canvasRef.current?.getContext("2d");
    if (context) {
      context.font = `${FONT_SIZE}px Arial`;
      return context.measureText(text).width;
    }
    return 0;
  }

  return (
    <>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <svg xmlns="http://www.w3.org/2000/svg"
        ref={p.svgRef}
        width={chartWidth}
        height={chartHeight}
        shapeRendering={'crispEdges'}
        role="img">
        <g key={"project" + p.project.id} transform={translate(projectStartX, yRule.end('margin'))} className="animated-rect">
          <rect className="animated-rect"
            rx={7}
            transform={translate(0, 0)}
            width={NODE_WIDTH}
            height={yRule.size('project')}
            fill={projectColor}
            strokeWidth={1}
            stroke="gray" />
          <TextEllipsis className="animated-rect"
            transform={translate(10, yRule.size('project') / 2)}
            textAnchor="start"
            maxWidth={NODE_WIDTH - 10}
            dominantBaseline="middle"
            fill={Color.parse(projectColor).opositePole().toString()}
            style={{ fontWeight: "bold", fontSize: "14px" }}
          >
            {getToString(p.project)}
          </TextEllipsis>
          <AddNewChild node={null!} project={p.project} x={0} y={yRule.size('project')} width={20} height={20} parentIsHovering={hovering} onRefresh={p.onReload} />
        </g>

        {!isCollapsed && <g>
          {roots.map((n, i) => {
            var startY = yRule.end('projectMargin');
            var startX = nextRootX;
            nextRootX += (NODE_WIDTH + getNodeAndChildrenLevel(n) * HORIZONTAL_SPACING);

            return (
              <TreeItem
                key={"root" + n.id}
                node={n}
                nodes={p.nodes}
                x={startX}
                y={startY}
                level={0}
                minHeight={yRule.size('nodeHeight')}
                verticalMargin={yRule.size('nodeMargin')}
                connections={p.connections}
                handleClick={handleClick}
                measureText={measureText}
                onRefresh={p.onReload}
                selected={p.selected}

              />
            );
          })}
        </g>}
        <g>
          {!isCollapsed && p.nodes.filter(n => n.parent == null).map((n, i) => {
            if (i == 0)
              nextRootX = 20;
            var startX = nextRootX;
            nextRootX += (NODE_WIDTH + getNodeAndChildrenLevel(n) * HORIZONTAL_SPACING);
            return (<g key={"rootline" + n.id} className="animated-rect">
              <path className="animated-rect"
                d={`M ${projectStartX + NODE_WIDTH / 2} ${yRule.end('project')} ${projectStartX + NODE_WIDTH / 2} ${yRule.end('project') + 25} ${startX + NODE_WIDTH / 2} ${yRule.end('project') + 25} ${startX + NODE_WIDTH / 2} ${yRule.start('nodeHeight')}`}
                fill="none"
                stroke="black"
                strokeWidth="1" />
            </g>);
          })}
          {roots.length > 0 && <CollapseExpand x={projectStartX + NODE_WIDTH / 2 - 8} y={yRule.end('project') - 8} width={16} height={16} isCollapsed={isCollapsed} onClick={() => setIsCollapsed(a => !a)}/>}
        </g>
      </svg>
    </>
  );  

  function getNodeAndChildrenLevel(node: ProjectDeliverableEntity): number {
    var level = node.routeId!.match(/\./g)?.length ?? 1;
    var children = p.nodes.filter(n => is(n.parent, toLite(node)));
    children.forEach(childNode => {
      level = Math.max(level, getNodeAndChildrenLevel(childNode));
    });
    return level;
  }

}

interface TreeItemProps {
  node: ProjectDeliverableEntity;
  nodes: ProjectDeliverableEntity[];
  x: number;
  y: number;
  level: number;
  minHeight: number;
  verticalMargin: number;
  selected: ProjectDeliverableEntity | undefined;
  connections: PSCClient.PSCConnection[] | null;
  handleClick: (e: React.MouseEvent<SVGElement, MouseEvent>, node: ProjectDeliverableEntity) => void;
  measureText: (text: string) => number;
  onRefresh: () => void;
}

function TreeItem(p: TreeItemProps) {


  const [lines, setLines] = React.useState<string[]>([]);
  const [nodeHeight, setNodeHeight] = React.useState(0);
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [isHovering, setIsHovering] = React.useState(false);

  const rectColor = 'lightBlue';
  const focusedUsers = p.connections?.filter(c => c.locked.some(l => is(l, toLite(p.node, p.node.isNew))));
  const readOnly = isReadOnly(p.node, p.connections);

  React.useEffect(() => {
    const computedLines = splitTextIntoLines(getToString(p.node), NODE_WIDTH - 20, p.measureText);
    setLines(computedLines);
    const height = calculateNodeHeight(computedLines, p.minHeight, 20);
    setNodeHeight(height);
    //p.onUpdate();
  }, [getToString(p.node)]);

  var childY = nodeHeight + p.verticalMargin;
  var nextChildY = childY;
  const children = p.nodes.filter(c => is(c.parent, p.node));

  return (
    <g transform={translate(p.x, p.y)} className="animated-rect">
      <rect className="animated-rect"
        onMouseEnter={() => setIsHovering(true)} onMouseLeave={() => setIsHovering(false)}
        rx={7}
        transform={translate(0, 0)}
        width={NODE_WIDTH}
        height={nodeHeight}
        fill={readOnly ? 'gray' : rectColor}
        strokeWidth={is(p.node, p.selected) ? 3 : 1}
        stroke={is(p.node, p.selected) ? "orange" : "gray"}
        cursor={CURSOR}
        onClick={e => p.handleClick(e, p.node)} />
      {focusedUsers && focusedUsers.length > 0 && getProfilePhotoSVG(focusedUsers.first().user, 20)}
      {lines.map((line, index) => <text className="animated-rect" key={index}
        onMouseEnter={() => setIsHovering(true)} onMouseLeave={() => setIsHovering(false)}
        x={10}
        y={TEXT_LINE_HEIGHT * (index + 1)}
        textAnchor="start"
        alignmentBaseline='middle'
        fontSize={FONT_SIZE}
        fill={Color.parse(rectColor).opositePole().toString()}
        cursor={CURSOR}
        role="button"
        tabIndex={0}
        onKeyDown={e => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            p.handleClick(
              {
                ...e,
                type: "click"
              } as unknown as React.MouseEvent<SVGElement, MouseEvent>,
              p.node
            );
          }
        }}
        onClick={e => p.handleClick(e, p.node)}
      >
        {line}
      </text>

      )}
      <AddNewChild node={p.node} project={p.node.domain} x={0} y={nodeHeight} width={20} height={20} parentIsHovering={isHovering} onRefresh={p.onRefresh} />
      <AddNewSibling node={p.node} x={NODE_WIDTH + 1} y={nodeHeight - 20} width={20} height={20} parentIsHovering={isHovering} onRefresh={p.onRefresh} />

      {children && !isCollapsed && children.map((child, index) => {
        childY = nextChildY;
        const childX = HORIZONTAL_SPACING;
        const childH = calculateNodeHeight(splitTextIntoLines(getToString(child), NODE_WIDTH - 20, p.measureText), p.minHeight, 20);
        nextChildY += (p.nodes.filter(c => c.routeId?.startsWith(child.routeId!)).sum(c => calculateNodeHeight(splitTextIntoLines(getToString(c), NODE_WIDTH - 20, p.measureText), p.minHeight, 20) + p.verticalMargin));

        return (
          <g key={child.id}>
            {<path className="animated-rect"
              d={`M ${childX-25} ${nodeHeight} ${childX -25} ${childY + childH / 2} ${childX} ${childY + childH / 2}`}
              fill="none"
              stroke="black"
              strokeWidth="1" />}
            <TreeItem
              node={child}
              nodes={p.nodes}
              x={childX}
              y={childY}
              level={p.level + 1}
              measureText={p.measureText}
              minHeight={p.minHeight}
              verticalMargin={p.verticalMargin}
              connections={p.connections}
              handleClick={p.handleClick} 
              onRefresh={p.onRefresh}
              selected={p.selected}
            />
          </g>
        );
      })}
      {children.length > 0 && <CollapseExpand x={17} y={nodeHeight-8} width={16} height={16} isCollapsed={isCollapsed} onClick={() => setIsCollapsed(a => !a)} />}  
    </g>
  );
}

function getProfilePhotoSVG(user: Lite<UserEntity>, size?: number) {
  size = size ?? 40;
  var url = urlProviders.map(f => f(user, size!)).notNull().firstOrNull();

  if (!url) {
    var color = Options.getUserColor(user);
    return <svg width={size} height={size} x={-size / 2} y={-size / 2} role="img" aria-label={user.toString()} >
      <circle cx={size / 2} cy={size / 2} r={size / 2} fill={color} strokeWidth={1} stroke="gray" />

      <text transform={translate(size / 5, size / 4 * 3)} fontSize={12}>{getUserInitials(user)}</text>
    </svg>;
  }

  else if (isPromise(url)) {
    url.then(val => {
      return <svg width={size} height={size} aria-hidden={true}>
        <defs>
          <clipPath id="circleView">
            <circle cx={size! / 2} cy={size! / 2} r={size! / 2} fill="#FFFFFF" />
          </clipPath>
        </defs>
        <image
          width={size}
          height={size}
          xlinkHref={val ?? ""}
          clip-path="url(#circleView)"
          style={{ display: 'block' }} />
      </svg>;
    });
  } else {
    return <svg width={size} height={size} x={-size} y={-size} aria-hidden={true}>
      <defs>
        <clipPath id="circleView">
          <circle cx={size / 2} cy={size / 2} r={size / 2} fill="#FFFFFF" />
        </clipPath>
      </defs>
      <image
        width={size}
        height={size}
        xlinkHref={url ?? ""}
        clipPath="url(#circleView)" />
    </svg>;
  }
}

function splitTextIntoLines(text: string, maxWidth: number, measureText: (text: string) => number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const testWidth = measureText(testLine);

    if (testWidth > maxWidth) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }

  if (currentLine) lines.push(currentLine);

  return lines;
}

function calculateNodeHeight(lines: string[], minHeight: number, margin: number) {
  return Math.max(lines.length * TEXT_LINE_HEIGHT + margin, minHeight);
}

function AddNewChild(p: { node: ProjectDeliverableEntity | null, project: Lite<IDomainEntity>, x: number, y: number, width: number, height: number, parentIsHovering: boolean, onRefresh: () => void }) {
  const [hovering, setHovering] = React.useState(false);
  
  return <svg x={p.x} y={p.y} width={p.width} height={p.height} cursor={CURSOR}
    onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
    onClick={e => {
      e.preventDefault();
      var child = ProjectDeliverableEntity.New({ domain: p.project, parent: p.node ? toLite(p.node) : null, title: p.node ? PSCMessage.ChildOf0.niceToString(p.node.routeId) : PSCMessage.RootNode.niceToString() });
      Operations.API.executeEntity(child, ProjectDeliverableOperation.Save).then(g => p.onRefresh());
    }}>
    <title>{PSCMessage.AddChild.niceToString()}</title>
    {<rect x={0} y={0} width={p.width} height={p.height} fill={'white'} opacity={hovering || p.parentIsHovering ? 0.1 : 0} />}
    <FontAwesomeIcon
      aria-hidden={true}
      icon={"chevron-square-down"}
      width={20} height={20} x={0} y={0} fill={'blue'}
      opacity={hovering || p.parentIsHovering ? 1 : 0} />
  </svg>;
}

function AddNewSibling(p: { node: ProjectDeliverableEntity, x: number, y: number, width: number, height: number, parentIsHovering: boolean, onRefresh: () => void}) {
  const [hovering, setHovering] = React.useState(false);
  return <svg x={p.x} y={p.y} width={p.width} height={p.height} cursor={CURSOR}
    onMouseEnter={() => setHovering(true)} onMouseLeave={() => setHovering(false)}
    onClick={e => {
      e.preventDefault();
      var sibling = ProjectDeliverableEntity.New({ domain: p.node.domain, parent: p.node.parent, title: PSCMessage.SiblingOf0.niceToString(p.node.routeId) });
      Operations.API.executeEntity(sibling, ProjectDeliverableOperation.Save).then(g => p.onRefresh());
    }}>
    <title>{PSCMessage.InsertSibling.niceToString()}</title>
    {<rect x={0} y={0} width={p.width} height={p.height} fill={'white'} opacity={hovering || p.parentIsHovering ? 0.1 : 0} />}
    <FontAwesomeIcon
      icon={"chevron-square-right"}
      width={20} height={20} x={0} y={(p.height - 20) / 4 * 3} fill={'blue'}
      opacity={hovering || p.parentIsHovering ? 1 : 0} />
  </svg>;
}

function CollapseExpand(p:{x: number, y: number, width: number, height: number, isCollapsed: boolean, onClick: () => void}) {

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      p.onClick();
    }
  };

  return <svg x={p.x} y={p.y} width={p.width} height={p.height} cursor={CURSOR}
    onClick={e => p.onClick()}
    role="button"
    tabIndex={0}
    onKeyDown={handleKeyDown}>
    <rect x={2} y={2} width={p.width - 4} height={p.height - 4} fill={'white'} />
    <FontAwesomeIcon icon={p.isCollapsed ? "plus-square" : "minus-square"} width={16} height={16} x={0} y={0} fill={'blue'} />
  </svg>;
}
