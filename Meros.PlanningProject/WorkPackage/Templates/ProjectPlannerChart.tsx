import { is, JavascriptMessage, toLite } from '@framework/Signum.Entities';
import { DateTime } from 'luxon';
import * as React from 'react';
import { translate } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils';
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule';
import { useAPI, useUpdatedRef } from '@framework/Hooks';
import { FontAwesomeIcon } from '@framework/Lines';
import { ProjectWorkPackageEntity, PlannerView, ProjectPlanEntity, ProjectPlannerModel, EventEntity, PlanLevelColorConfigEntity, PlanLevel } from '../Meros.PlanningProject.WorkPackage';
import { minusWorkingDays, NodeInfo, plusWorkingDays, PreviousVersionInfo, WPInfo } from './ProjectPlannerPage';
import { isLockedByUser, isReadOnly, PSCClient } from '../../PSC/PSCClient';
import { Finder } from '@framework/Finder';
import TextEllipsis from '../../../../Framework/Extensions/Signum.Chart/D3Scripts/Components/TextEllipsis';
import { Color } from '@framework/Basics/Color'
import { Navigator } from '@framework/Navigator'

export const PLAN_LINE_COLOR = 'var(--bs-border-color)';
export const PLAN_HEADER_COLOR = 'var(--bs-secondary-bg)';
export const PLAN_ROW_EDITING = 'var(--bs-primary-bg-subtle)';
export const PLAN_ROW_READONLY = 'var(--bs-tertiary-bg)';
export const PLAN_TEXT_READONLY = 'var(--bs-secondary-color)';
export const PLAN_TEXT_COLOR = 'var(--bs-body-color)';

export const PLAN_WP_DONE = 'var(--bs-success-bg-subtle)';
export const PLAN_WP_LACK_OF_RESOURCE = 'var(--bs-warning-bg-subtle)';
export const PLAN_WEEK_DAY = 'var(--bs-secondary-color)';
export const PLAN_DEPENDENCY = 'var(--bs-tertiary-color)';
export const PLAN_PREVIOUS = 'var(--bs-purple)';

interface PlanDay {
  day: string;
  isSaturday: boolean;
  weekStart: string;
  monthStart: string;
  quarterStart: string;
  yearStart: string;
}
interface DependencyPoint {
  node: ProjectWorkPackageEntity;
  x: number;
  y: number;
  isVisible: boolean;
}
interface DependencyLine {
  from: DependencyPoint;
  to: DependencyPoint;
}
export function ProjectPlannerChart(p: {
  div: HTMLDivElement;
  svgRef: React.RefObject<SVGSVGElement | null>;
  connections: PSCClient.PSCConnection[];
  nodes: NodeInfo[];
  startDate: DateTime;
  endDate: DateTime;
  projectPlan: ProjectPlanEntity;
  expandedNodes: number[];
  setStartDate: React.Dispatch<React.SetStateAction<DateTime | undefined>>;
  setEndDate: React.Dispatch<React.SetStateAction<DateTime | undefined>>;
  model: ProjectPlannerModel;
  wpInfoMap: Map<string | number, WPInfo> | null;
  previousVersionMap: Map<string | number, PreviousVersionInfo> | null;
}): React.JSX.Element | string {
  const [mouseIsDown, setMouseIsDown] = React.useState(false);
  const [mouseIsMoved, setMouseIsMoved] = React.useState(false);

  var viewDaysCount = p.endDate.diff(p.startDate, 'days').days;
  const levelColors = Finder.useFetchEntities({ queryName: PlanLevelColorConfigEntity })?.toMap(c => c.level, c => c.colorHex);

  const planDays = React.useMemo<PlanDay[]>(() => {
    return allDays(p.startDate, p.endDate);
  }, [p.startDate, p.endDate]);
  const indent = 50;
  var divWidth = p.div.clientWidth;
  var chartWidth = p.div.clientWidth - indent;

  var dayWidth = chartWidth / viewDaysCount;

  const showDays = dayWidth > 15;
  const showQuarter = !showDays;
  const showYear = dayWidth < 1;

  var yRule = Rule.create({
    year: showDays ? 0 : 20,
    quarter: showDays ? 0 : 20,
    months: 20,
    weeks: 20,
    weekDays: showDays ? 20 : 0,
    days: showDays ? 20 : 0,
    row: 49.5,
    margin: 17,
    wp: 16,
    milestone: 22,
    prevMargin: 29,
    prev: 8
  });

  const events = useAPI(() => p.projectPlan?.events.length == 0 ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: EventEntity,
    filterOptions: [{ token: EventEntity.token(a => a.entity), operation: 'IsIn', value: p.projectPlan?.events.map(e => e.element) }]
  }), [p.projectPlan?.events]);

  React.useEffect(() => {
    p.div.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    return () => {
      p.div.removeEventListener("wheel", handleWheel);
    };
  }, []);

  var datePair = useUpdatedRef({ startDate: p.startDate, endDate: p.endDate });

  if (events === undefined || levelColors === undefined)
    return JavascriptMessage.loading.niceToString();

  var nodesMap = p.nodes.filter(n => !n.node.isNew).toMap(n => n.node.id, n => n.node);
  const ignoreRisk = p.model.earliestPossibleEnd;
  const dependencies: Array<DependencyLine> = [];
  p.nodes.filter(wpi => wpi.node.prerequisites.length > 0 &&
    (((p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') && wpi.node.startDate && wpi.node.endDate) ||
      (p.model.selectedView == 'Effort' && (ignoreRisk ? wpi.node.minimumEffort != null : wpi.node.plannedEffort != null)))).forEach(wpi => {
      wpi.node.prerequisites.forEach(pre => {
        let preNode = nodesMap.get(pre.element.id)!;
        if (preNode && ((p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') && preNode.startDate && preNode.endDate) ||
          (p.model.selectedView == 'Effort' && (ignoreRisk ? preNode.minimumEffort != null : preNode.plannedEffort != null)))
          dependencies.push({
            from: { node: preNode, x: 0, y: 0, isVisible: false },
            to: { node: wpi.node, x: 0, y: 0, isVisible: false }
          });
      });
    });

  function handleWheel(e: WheelEvent) {
    if (!e.ctrlKey && !e.altKey)
      return;

    e.preventDefault();
    e.stopPropagation();

    var startDate = datePair.current.startDate;
    var endDate = datePair.current.endDate;

    let totalDays = endDate.diff(startDate, "days").days;

    if (e.deltaY < 0 && totalDays <= 30) // min view size is one month
      return;

    if (e.deltaY > 0 && (chartWidth / totalDays) < 0.3) // reached max view size
      return;

    let ne = e /*.nativeEvent*/ as MouseEvent;

    let ratio = (ne.clientX - (p.div.getBoundingClientRect().left + indent)) / chartWidth;

    const inc = 1.2;

    let delta = 1 - (e.deltaY > 0 ? (1 / inc) : inc);

    p.setStartDate(a => a!.plus({ days: -Math.round(totalDays * delta * ratio) }));
    p.setEndDate(a => a!.plus({ days: Math.round(totalDays * delta * (1 - ratio)) }));
  }

  function posX(date: DateTime) {
    var clamp = DateTime.min(DateTime.max(p.startDate, date), p.endDate);

    return indent + clamp.diff(p.startDate, "days").days * dayWidth;
  }

  function allDays(startDate: DateTime, endDate: DateTime): PlanDay[] {

    const numDays = endDate.diff(startDate, 'days').days;
    const days: Array<PlanDay> = [];
    for (let i = 0; i <= numDays; i++) {
      var d = startDate.plus({ day: i });
      days.push({
        isSaturday: d.weekday == 6,
        day: startDate.plus({ day: i }).toISODate()!,
        weekStart: d.startOf('week').toISODate()!,
        monthStart: d.startOf('month').toISODate()!,
        quarterStart: d.startOf('quarter').toISODate()!,
        yearStart: d.startOf('year').toISODate()!,
      });
    }
    return days;
  }

  function handleMouseMove(e: React.MouseEvent<SVGElement, MouseEvent>) {
    e.preventDefault();
    e.stopPropagation();

    if (mouseIsDown) {
      setMouseIsMoved(true);

      var movedDays = Math.round(e.movementX / dayWidth);
      p.setStartDate(a => a!.plus({ days: -movedDays }));
      p.setEndDate(a => a!.plus({ days: -movedDays }));
    } else if (mouseIsMoved)
      setMouseIsMoved(false);
  }

  var currentDate: DateTime | undefined = DateTime.now();
  if (currentDate < p.startDate || currentDate > p.endDate)
    currentDate = undefined;

  return (<svg xmlns="http://www.w3.org/2000/svg" ref={p.svgRef}
    width='100%'
    height={p.div.clientHeight}
    shapeRendering={'auto'}
    tabIndex={0}
    onMouseDown={e => { e.preventDefault(); setMouseIsDown(true); setMouseIsMoved(false); }}
    onMouseUp={e => { e.preventDefault(); setMouseIsDown(false); }}
    onMouseMove={handleMouseMove}
    onMouseLeave={e => { e.preventDefault(); setMouseIsDown(false); setMouseIsMoved(false); }}
    cursor={mouseIsMoved && mouseIsDown ? "all-scroll" : undefined}
  >
    <pattern id="diagonalHatch" patternUnits="userSpaceOnUse" width="4" height="4">
      <path d="M-1,1 l2,-2 M0,4 l4,-4 M3,5 l2,-2" stroke={PLAN_WP_LACK_OF_RESOURCE} strokeWidth="1" />
    </pattern>
    <defs>
      <marker
        id="triangle"
        viewBox="0 0 4 4"
        refX="1"
        refY="2"
        markerUnits="strokeWidth"
        markerWidth="4"
        markerHeight="4"
        orient="auto">
        <path d="M 0 0 L 4 2 L 0 4 z" fill={PLAN_DEPENDENCY} />
      </marker>
    </defs>
    <rect width={divWidth} height={100} fill={PLAN_HEADER_COLOR} />
    <line x1={20} y1={60} x2={20} y2={45} stroke={'gray'} />
    {/* year */}
    {showYear && <g>
      {planDays.groupBy(p => p.yearStart).map((gr, i) => {
        let date = DateTime.fromISO(gr.key, { zone: 'utc' });
        let yearWidth = (dayWidth > 0.15 ? 40 : 25) + indent;
        let ignore = p.startDate.startOf('year').equals(date) && posX(p.startDate.endOf('year')) < yearWidth;
        return (!ignore && <g key={"year" + gr.key} className="animated-rect">
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('year') + yRule.size('year') / 2 + 1)}
            dominantBaseline="middle"
            fill={PLAN_TEXT_COLOR}
          >{date.toFormat(dayWidth > 0.15 ? "yyyy" : "yy")}</text>
        </g>);
      })}
    </g>}
    {/* quarter */}
    {showQuarter && <g>
      {planDays.groupBy(p => p.quarterStart).map((gr, i) => {
        let date = DateTime.fromISO(gr.key, { zone: 'utc' });
        let quarterWidth = (showYear ? 30 : 70) + indent;
        let ignore = p.startDate.startOf('quarter').equals(date) && posX(p.startDate.endOf('quarter')) < quarterWidth;
        return (!ignore && <g key={"quarter" + gr.key} className="animated-rect">
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('quarter') + yRule.size('quarter') / 2 + 1)}
            dominantBaseline="middle"
            fill={PLAN_TEXT_COLOR}
            fontSize={showYear ? "14" : undefined}
          >{date.toFormat(showYear ? "Qq" : "yyyy Qq")}</text>
        </g>);
      })}
    </g>}
    {/* months */}
    {dayWidth > 0.4 && <g>
      {planDays.groupBy(p => p.monthStart).map((gr, i) => {
        let date = DateTime.fromISO(gr.key, { zone: 'utc' });
        let monthWidth = (showDays ? 120 : dayWidth > 3 ? 90 : 30) + indent;
        let ignore = p.startDate.startOf('month').equals(date) && posX(p.startDate.endOf('month')) < monthWidth;
        return (!ignore && <g key={"month" + gr.key} className="animated-rect">
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('months') + yRule.size('months') / 2 + 1)}
            dominantBaseline="middle"
            fill={PLAN_TEXT_COLOR}
            fontSize={showYear ? "10" : showQuarter ? "12" : undefined}
          >{date.toFormat(showDays ? "MMMM yyyy" : dayWidth > 3 ? "MMMM" : "MM")}</text>
        </g>);
      })}
    </g>}
    {/* week numbers */}
    {dayWidth > 6 && <g>
      {planDays.groupBy(p => p.weekStart).map((gr, i) => {
        let date = DateTime.fromISO(gr.key, { zone: 'utc' });
        let ignore = p.startDate.startOf('week').equals(date) && posX(p.startDate.endOf('week')) < (45 + indent);

        return (!ignore && <g key={"week" + gr.key} className="animated-rect">
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('weeks') + yRule.size('weeks') / 2 + 1)}
            dominantBaseline="middle"
            fontSize={showQuarter ? '10' : '12'}
            fill={showQuarter ? PLAN_WEEK_DAY : PLAN_TEXT_COLOR}
          >KW{date.weekNumber}</text>
        </g>);
      })}
    </g>}
    {/* week days*/}
    {showDays && <g>
      {planDays.map((di, i) => {
        let date = DateTime.fromISO(di.day, { zone: 'utc' });

        return (<g key={"weekday" + di.day} className="animated-rect">
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('weekDays') + yRule.size('weekDays') / 2 + 1)}
            dominantBaseline="middle"
            fontSize='10'
            fill={PLAN_WEEK_DAY}
          >{date.weekdayShort?.substring(0, 2)}</text>
        </g>);
      })}
    </g>}

    {/*days*/}
    {showDays && <g>
      {planDays.map((di, i) => {
        let date = DateTime.fromISO(di.day, { zone: 'utc' });

        return (<g key={"day" + di.day} className="animated-rect">
          <text className="animated-rect"
            transform={translate(posX(date), yRule.start('days') + yRule.size('days') / 2 + 1)}
            dominantBaseline="middle"
            fontSize='10'
            fill={PLAN_WEEK_DAY}
          >{date.day}</text>
        </g>);
      })}
    </g>}

    {/* workPackages  */}
    <g>
      {p.nodes.filter(wpi => wpi.node.parent == null || p.expandedNodes.contains(Number(wpi.node.parent.id))).map((wpi, j) => {
        var wp = wpi.node;        
        let rowBG = isLockedByUser(wp, p.connections) ? PLAN_ROW_EDITING : isReadOnly(wp, p.connections) ? PLAN_ROW_READONLY : undefined;
        let wpColorLevel = wpi.level >= 4 ? 4 : wpi.level;
        let wpColor = wp.color ?? levelColors.get(PlanLevel.values()[PlanLevel.index('Project') + wpColorLevel]) ?? PLAN_WP_DONE;
        let wpHeight = yRule.size('wp');
        let rowHeight = yRule.size('row');
        let wpStartY = yRule.start('row') + (j * 50)+20;

        let wpInfo = wp.isNew ? null : p.wpInfoMap?.get(wp.id!);

        if (wp.isNew ||
          ((p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') && (!wp.startDate || !wp.endDate)) ||
          (p.model.selectedView == 'Effort' && wpInfo == null))
          return (
            <g key={"wp" + (wp.id ?? wp.temporalId)} transform={translate(0, wpStartY)} className="animated-rect">
              <line x1={0} y1={rowHeight} x2={divWidth} y2={rowHeight} strokeWidth={1} stroke={PLAN_LINE_COLOR} />
            </g>
          );

        let sDate = (p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') && wp.waitingDuration ? minusWorkingDays(DateTime.fromISO(wp.startDate!, { zone: 'utc' }), wp.waitingDuration)! :
          (p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') ? DateTime.fromISO(wp.startDate!, { zone: 'utc' }) : wpInfo!.startDate;
        let eDate = p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline' ? DateTime.fromISO(wp.endDate!, { zone: 'utc' }) : wpInfo!.endDate;

        let realStartDate = p.model.selectedView == 'Effort' && wpInfo?.realStartDate ? wpInfo.realStartDate :
          (p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') && wp.waitingDuration > 0 ? DateTime.fromISO(wp.startDate!, { zone: 'utc' }) : undefined;

        let progressDate = wp.progress > 0 && wp.progress < 1 ? plusWorkingDays(realStartDate ? realStartDate : sDate, wp.effectiveDuration * wp.progress) : undefined;

        let realStartX = realStartDate ? posX(DateTime.max(realStartDate, p.startDate)) : undefined;

        var isMilestone = (p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') ? wp.startDate == wp.endDate : ignoreRisk ? wp.minimumEffort == 0 : wp.plannedEffort == 0;
        var milestoneSize = yRule.size('milestone');

        let wpStartX = posX(DateTime.max(sDate, p.startDate));
        let wpEndX = posX(DateTime.min(eDate, p.endDate));

        let wpWidth = wpEndX - (realStartX ?? wpStartX);
        let progressWidth = progressDate ? posX(DateTime.min(progressDate, p.endDate)) - (realStartX ?? wpStartX): undefined;

        let lackOfResourceWidth = realStartX ? realStartX - wpStartX : 0;

        dependencies.filter(d => is(d.from.node, toLite(wp, wp.isNew))).forEach(d => {
          d.from.x = wpEndX;
          d.from.y = wpStartY + (rowHeight / 2);
          d.from.isVisible = p.startDate < eDate && eDate < p.endDate;
        });

        dependencies.filter(d => is(d.to.node, toLite(wp, wp.isNew))).forEach(d => {
          d.to.x = realStartX ?? wpStartX;
          d.to.y = wpStartY + (rowHeight / 2);
          d.to.isVisible = p.startDate < (realStartDate ?? sDate) && (realStartDate ?? sDate) < p.endDate;
        });

        let prevWP = p.model.selectedView == 'Baseline' && wp.id ? p.previousVersionMap?.get(wp.id) : undefined;
        let prevStartDate = prevWP?.startDate ? DateTime.fromISO(prevWP.startDate!, { zone: 'utc' }) : undefined;
        let prevStartX = prevStartDate ? posX(DateTime.max(prevStartDate, p.startDate)) : undefined;
        let prevEndX = prevWP?.endDate ? posX(DateTime.min(DateTime.fromISO(prevWP.endDate!, { zone: 'utc' }), p.endDate)) : undefined;
        let prevWidth = prevStartX && prevEndX ? prevEndX - prevStartX : undefined;
        let prevProgressDate = prevWP && prevStartDate && prevWP.duration && prevWP.progress > 0 && prevWP.progress < 1 ?
          plusWorkingDays(prevStartDate, prevWP.duration * wp.progress) : undefined;
        let prevProgressWidth = prevStartX && prevProgressDate ? posX(DateTime.min(prevProgressDate, p.endDate)) - prevStartX : undefined;
        let prevIsMilestone = prevWP?.startDate && prevWP?.endDate && prevWP.startDate == prevWP.endDate;
        let baselineColor = p.projectPlan?.baselineColor ?? PLAN_PREVIOUS;
        return (
          <g key={"wp" + (wp.id ?? wp.temporalId)} transform={translate(0, wpStartY)} className="animated-rect">
            {rowBG && <rect className="animated-rect" transform={translate(0, 0)} width={divWidth} height={rowHeight} strokeWidth="0" fill={rowBG} />}
            {(p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') && wpInfo && <title>{wpInfo.errors.map(e => e.message).join('\n')}</title>}
            <line x1={0} y1={rowHeight} x2={divWidth} y2={rowHeight} stroke={PLAN_LINE_COLOR} />
            {isMilestone && sDate > p.startDate && sDate < p.endDate && <g transform={translate(wpStartX - milestoneSize / 2, (rowHeight - milestoneSize) / 2)}>
              <path d={`M ${0} ${milestoneSize / 2} L ${milestoneSize / 2} ${0} L ${milestoneSize} ${milestoneSize / 2} L ${milestoneSize / 2} ${milestoneSize} L ${0} ${milestoneSize / 2} Z`} strokeWidth={1} fill={wpColor} opacity={wp.progress < 1 ? 0.3 : 1} />
            </g>}
            {!isMilestone && <g transform={translate(wpStartX, yRule.size('margin'))}>
              {/* work package delayed but can be start sooner */ }
              {lackOfResourceWidth && <rect
                className="animated-rect exclude-from-export"
                transform={translate(0, 0)}
                width={lackOfResourceWidth}
                height={wpHeight}
                strokeWidth="1"
                fill="url(#diagonalHatch)"
                rx={3} />}
              {/* work package width ( done + remained ) */ }
              {wp.progress < 1 && <rect 
                className="animated-rect"
                transform={translate(lackOfResourceWidth, 0)}
                width={wpWidth}
                height={wpHeight}
                strokeWidth="1"
                fill={wpColor}
                opacity={0.3}
                rx={3} />}
              {/* work package done part */}
              {progressWidth && progressWidth > 4 && <g transform={translate(lackOfResourceWidth, 0)}>
                <StartRoundedRect width={progressWidth} height={wpHeight} color={wpColor} />
              </g>}
              {wp.progress == 1 && <rect
                className="animated-rect"
                transform={translate(lackOfResourceWidth, 0)}
                width={wpWidth}
                height={wpHeight}
                strokeWidth="1"
                fill={wpColor}
                rx={3} />}
            </g>}
            {prevStartX && prevEndX && <g transform={translate(prevStartX, yRule.size('prevMargin'))}>
              {prevIsMilestone && prevStartDate && prevStartDate > p.startDate && prevStartDate < p.endDate && <g transform={translate(- milestoneSize / 2, -5)}>
                <path d={`M ${0} ${milestoneSize / 2} L ${milestoneSize / 2} ${0} L ${milestoneSize} ${milestoneSize / 2} L ${milestoneSize / 2} ${milestoneSize} L ${0} ${milestoneSize / 2} Z`} strokeWidth={1} fill={baselineColor} opacity={prevWP!.progress < 1 ? 0.3 : 1} />
              </g>}
              {prevWP!.progress < 1 && <rect
                className="animated-rect"
                transform={translate(0, 0)}
                width={prevWidth}
                height={yRule.size('prev')}
                strokeWidth="1"
                fill={baselineColor}
                opacity={0.3}
                rx={3} />}
              {prevProgressWidth && prevProgressWidth > 4 && <StartRoundedRect width={prevProgressWidth} height={yRule.size('prev')} color={baselineColor} />}
              {prevWP!.progress == 1 && <rect
                className="animated-rect"
                transform={translate(0, 0)}
                width={prevWidth}
                height={yRule.size('prev')}
                strokeWidth="1"
                fill={baselineColor}
                rx={3} />}
            </g>}

            {(p.model.selectedView == 'Manual' || p.model.selectedView == 'Baseline') && wpInfo && wpInfo.errors.length > 0 && <g transform={translate(15, 20)} className='exclude-from-export' tabIndex={0}>
              <rect width={10} height={10} x={0} y={0} fill='white' strokeWidth='0' opacity={0}>
                <title>{wpInfo.errors.map(e => e.message).join('\n')}</title>
              </rect>
              <FontAwesomeIcon icon={"warning"} title={wpInfo.errors.map(e => e.message).join('\n')}
                width={15} height={15} x={0} y={0} color={wpInfo.errors.some(s => s.type == 'Error') ? 'red' : 'orange'} />
            </g>}
          </g>);
      })}

    </g>
    <g>
      {dependencies.filter(d => (d.from.isVisible || d.to.isVisible) &&
        (d.from.node.parent == null || p.expandedNodes.contains(Number(d.from.node.parent.id))) &&
        (d.to.node.parent == null || p.expandedNodes.contains(Number(d.to.node.parent.id))))
        .map(d => {

          let milestoneSize = yRule.size('milestone');
          let fromIsMilestone = (ignoreRisk ? d.from.node.minimumEffort == 0 : d.from.node.plannedEffort == 0) ||
            (d.from.node.startDate && d.from.node.endDate && d.from.node.startDate == d.from.node.endDate);
          let toIsMilestone = (ignoreRisk ? d.to.node.minimumEffort : d.to.node.plannedEffort == 0) ||
            (d.to.node.startDate && d.to.node.endDate && d.to.node.startDate == d.to.node.endDate);

          if (fromIsMilestone && toIsMilestone)
            return <polyline key={"from" + d.from.node.id! + 'to' + d.to.node.id} className="animated-rect"
              points={`${d.from.x} ${d.from.y + milestoneSize / 2 - 2}, ${d.from.x} ${d.from.y + (d.to.y - d.from.y) / 2} ${d.to.x} ${d.from.y + (d.to.y - d.from.y) / 2} ${d.to.x} ${d.to.y - (milestoneSize / 2)}`}
              fill="none"
              stroke={d.from.x <= d.to.x ? PLAN_DEPENDENCY : "red"}
              strokeWidth="1"
              markerEnd={'url(#triangle)'} />;

          if (fromIsMilestone && d.to.x < d.from.x + milestoneSize) {
            return <polyline key={"from" + d.from.node.id! + 'to' + d.to.node.id} className="animated-rect"
              points={`${d.from.x} ${d.from.y + milestoneSize / 2 - 2}, ${d.from.x} ${d.to.y} ${d.to.x} ${d.to.y}`}
              fill="none"
              stroke={d.from.x <= d.to.x ? PLAN_DEPENDENCY : "red"}
              strokeWidth="1"
              markerEnd={'url(#triangle)'} />;
          }

          if (toIsMilestone && d.to.x < d.from.x + milestoneSize) {
            return <polyline key={"from" + d.from.node.id! + 'to' + d.to.node.id} className="animated-rect"
              points={`${d.from.x} ${d.from.y}, ${d.to.x} ${d.from.y} ${d.to.x} ${d.to.y - milestoneSize / 2}`}
              fill="none"
              stroke={d.from.x <= d.to.x ? PLAN_DEPENDENCY : "red"}
              strokeWidth="1"
              markerEnd={'url(#triangle)'} />;
          }

          if (d.to.x < d.from.x + 5) {
            return <polyline key={"from" + d.from.node.id! + 'to' + d.to.node.id} className="animated-rect"
              points={`${d.from.x} ${d.from.y}, ${d.from.x + 2} ${d.from.y} ${d.from.x + 2} ${d.to.y > d.from.y ? d.to.y - yRule.size('milestone') / 2 : d.to.y + yRule.size('milestone') / 2}`}
              fill="none"
              stroke={d.from.x <= d.to.x ? PLAN_DEPENDENCY : "red"}
              strokeWidth="1"
              markerEnd={'url(#triangle)'} />;
          }

          let x1 = fromIsMilestone ? d.from.x + milestoneSize / 2 : d.from.x;
          let x2 = toIsMilestone ? d.to.x - milestoneSize / 2 : d.to.x;

          return <polyline key={"from" + d.from.node.id! + 'to' + d.to.node.id} className="animated-rect"
            points={`${x1} ${d.from.y} ${x1 + (x2 - x1) / 2} ${d.from.y} ${x1 + (x2 - x1) / 2} ${d.to.y} ${x2 - 2} ${d.to.y}`}
            fill="none"
            stroke={d.from.x <= d.to.x ? PLAN_DEPENDENCY : "red"}
            strokeWidth="1"
            markerEnd={'url(#triangle)'} />;
        }
        )}
    </g>

    {events && <g>
      {events.orderByDescending(e => e.date).filter(e => DateTime.fromISO(e.date) >= p.startDate).map((event, index, orderedEvents)  => {

        var eventHight = 16;
        var eventWidth = 40;
        var eventWidthShort = 18;

        const currentDate = DateTime.fromISO(event.date);

        const closePreviousCount:number = orderedEvents
          .filter(e => {
            if (e.id === event.id) return false;
            const otherDate = DateTime.fromISO(e.date);
            const diff = currentDate.diff(otherDate, "days").days;
            return diff >= 1 && diff <= (showYear ? 90 : showQuarter ? 30 : 3);
          }).length;

        const closeNextCount: number = orderedEvents
          .filter(e => {
            if (e.id === event.id) return false;
            const otherDate = DateTime.fromISO(e.date);
            const diff = otherDate.diff(currentDate, "days").days;
            return diff >= 1 && diff <= (showYear ? 90 : showQuarter ? 30 : 3);
          }).length;

        const offsetY = closePreviousCount * 18;

        const baseY = 80;
        const finalY = baseY + (!showDays ? offsetY : 0);

        const eventStartX = posX(currentDate.plus({ days: 1 }));

        let eventColor = event.color ?? "orange";

        return (
          <g key={"event" + event.id}
            className="animated-rect"
            onClick={() => Navigator.view(event!)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                Navigator.view(event!);
              }
            }}
            style={{ cursor: "pointer", display: (currentDate) ? "" : "none"}}
            tabIndex={0}>

            

            {closeNextCount >= 1 && showDays ? (
              <>
                <rect transform={translate(eventStartX, finalY)} width={eventWidthShort} height={eventHight} fill={eventColor}/>
                <FontAwesomeIcon icon={"calendar-plus"} width={13} height={13} x={eventStartX + 2} y={finalY+2} color={Color.parse(eventColor).opositePole().toString()} />
              </>
            ) : (
              <>
                <rect transform={translate(eventStartX, finalY)} width={eventWidth} height={eventHight} fill={eventColor} />

                <TextEllipsis
                  transform={translate(eventStartX + 2, finalY + 9)}
                  maxWidth={eventWidth - 2}
                  textAnchor="start"
                  dominantBaseline="middle"
                  style={{
                    fontSize: "12px",
                    fill: Color.parse(eventColor).opositePole().toString()
                  }}>
                  {event.name}
                </TextEllipsis>
              </>
            )}

            <line
              x1={eventStartX}
              y1={yRule.start('days') - 14}
              x2={eventStartX}
              y2={finalY + eventHight}
              stroke={eventColor}
            />

            <title>
              {event.description ?? event.name}
            </title>
          </g>
        );
      })}
    </g>}

    {currentDate && <g transform={translate(posX(currentDate), 0)}>
      <line x1={0} y1={0} x2={0} y2={p.div.clientHeight} strokeDasharray="5" stroke='red' />
      <path d='M 0 0 H 12 L 8 4 L 12 9 H 0 Z' fill='red' />
    </g>}
  </svg>
  );
}

function StartRoundedRect({ width, height, color }: { width: number; height: number; color: string }): React.ReactNode {
  if (width <= 0)
    return null;
  var finalWidth = width <= 3 ? 0 : width - 3;
  return <path d={`M0,3 q0,-3 3,-3 h${finalWidth} v${height} h-${finalWidth} q-3,0 -3,-3 v-${height - 6} z`} fill={color} />;
}
