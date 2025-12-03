import { JavascriptMessage, liteKey, toLite } from '@framework/Signum.Entities';
import { DateTime } from 'luxon';
import * as React from 'react';
import { translate } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils';
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule';
import { useAPI, useForceUpdate, useUpdatedRef } from '@framework/Hooks';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { PlanOverviewInfo } from '../PortfolioExtClient';
import { Navigator } from '@framework/Navigator';
import { PLAN_HEADER_COLOR, PLAN_LINE_COLOR, PLAN_DEPENDENCY, PLAN_PREVIOUS, PLAN_WEEK_DAY, PLAN_WP_DONE, PLAN_WP_LACK_OF_RESOURCE, PLAN_TEXT_COLOR } from '../../Meros.PlanningProject/WorkPackage/Templates/ProjectPlannerChart'
import { PlanLevelColorConfigEntity } from '../../Meros.PlanningProject/WorkPackage/Meros.PlanningProject.WorkPackage';

interface PlanDay {
  day: string;
  isSaturday: boolean;
  weekStart: string;
  monthStart: string;
  quarterStart: string;
  yearStart: string;
}

export function PlanOverviewChart(p: {
  div: HTMLDivElement;
  nodes: PlanOverviewInfo[];
  startDate: DateTime;
  endDate: DateTime;
  expandedNodes: string[];
  setStartDate: React.Dispatch<React.SetStateAction<DateTime | undefined>>;
  setEndDate: React.Dispatch<React.SetStateAction<DateTime | undefined>>;
}): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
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
    row: 50,
    margin: 17,
    wp: 16,
    milestone: 22,
    prevMargin: 29,
    prev: 8
  });

  React.useEffect(() => {
    p.div.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    return () => {
      p.div.removeEventListener("wheel", handleWheel);
    };
  }, []);
  var datePair = useUpdatedRef({ startDate: p.startDate, endDate: p.endDate });

  if (levelColors === undefined)
    return JavascriptMessage.loading.niceToString();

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
  var rowY = yRule.start('row');
  return (<svg xmlns="http://www.w3.org/2000/svg" 
    width='100%'
    height={p.div.clientHeight}
    shapeRendering={'auto'}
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
    <rect width={divWidth} height={80} fill={PLAN_HEADER_COLOR} />
    <line x1={20} y1={33} x2={20} y2={50} stroke={'gray'} />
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
            fontSize={showYear ? "12" : undefined}
            fill={PLAN_TEXT_COLOR}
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
            fontSize={showYear ? "8" : showQuarter ? "12" : undefined}
            fill={PLAN_TEXT_COLOR}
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

    {/* portfolio, project or work package */}
    <g>
      {p.nodes.filter(wpi => wpi.parent == null).map((wpi) => renderRow(wpi))}
    </g>
    {currentDate && <g transform={translate(posX(currentDate), 0)}>
      <line x1={0} y1={0} x2={0} y2={p.div.clientHeight} strokeDasharray="5" stroke='red' />
      <path d='M 0 0 H 12 L 8 4 L 12 9 H 0 Z' fill='red' />
    </g>}
  </svg>
  );

  function renderRow(row: PlanOverviewInfo) {
    const children = p.nodes.filter(n => n.parent && liteKey(n.parent) == liteKey(row.lite));
    const isExpanded = p.expandedNodes.contains(liteKey(row.lite));
    var wp = row.lite;
    let wpColor = levelColors?.get(row.level) ?? PLAN_WP_DONE;
    let wpHeight = yRule.size('wp');
    let rowHeight = yRule.size('row');
    var wpStartY = rowY;
    rowY += 50;

    if (!row.startDate || !row.endDate)
      return (
        <g>
          <g key={"wp" + wp.id} transform={translate(0, wpStartY)} className="animated-rect">
            <line x1={0} y1={rowHeight} x2={divWidth} y2={rowHeight} strokeWidth={1} stroke={PLAN_LINE_COLOR} />
          </g>
          {isExpanded && children.map(child => renderRow(child))}
        </g>
      );

    let sDate = DateTime.fromISO(row.startDate!, { zone: 'utc' });
    let eDate = DateTime.fromISO(row.endDate!, { zone: 'utc' });

    let progressDate = row.progress > 0 && row.progress < 1 ? sDate.plus({ 'days': eDate.diff(sDate, 'days').days * row.progress }) : undefined;

    let wpStartX = posX(DateTime.max(sDate, p.startDate));
    let wpEndX = posX(DateTime.min(eDate, p.endDate));
    let isMilestone = sDate.equals(eDate);
    let wpWidth = wpEndX - wpStartX;
    let progressWidth = progressDate ? posX(DateTime.min(progressDate, p.endDate)) - wpStartX : undefined;
    let milestoneSize = yRule.size('milestone');
    return (
      <g>
        <g key={"wp" + wp.id} transform={translate(0, wpStartY)} className="animated-rect">
          <line x1={0} y1={rowHeight} x2={divWidth} y2={rowHeight} stroke={PLAN_LINE_COLOR} />
          {isMilestone && sDate > p.startDate && sDate < p.endDate && <g transform={translate(wpStartX - milestoneSize / 2, (rowHeight - milestoneSize) / 2)}>
            <path d={`M ${0} ${milestoneSize / 2} L ${milestoneSize / 2} ${0} L ${milestoneSize} ${milestoneSize / 2} L ${milestoneSize / 2} ${milestoneSize} L ${0} ${milestoneSize / 2} Z`} strokeWidth={1} fill={wpColor} />
          </g>}
          {!isMilestone &&  <g transform={translate(wpStartX, yRule.size('margin'))}>
            {/* work package width ( done + remained ) */}
            {row.progress < 1 && <rect
              className="animated-rect"
              transform={translate(0, 0)}
              width={wpWidth}
              height={wpHeight}
              strokeWidth="1"
              fill={wpColor}
              opacity={0.3}
              rx={3} />}
            {/* work package done part */}
            {progressWidth && progressWidth > 4 && <g transform={translate(0, 0)}>
              <StartRoundedRect width={progressWidth} height={wpHeight} color={wpColor} />
            </g>}
            {row.progress == 1 && <rect
              className="animated-rect"
              transform={translate(0, 0)}
              width={wpWidth}
              height={wpHeight}
              strokeWidth="1"
              fill={wpColor}
              rx={3} />}
          </g>}
          {(row.level == 'OrganizationalPortfolio' || row.level == 'Portfolio' || row.level == 'Program' || row.level == 'Project') && row.milestones.map(milestone => {
            let displayMilestone = p.startDate.toISODate()! < milestone.targetDate! && milestone.targetDate! < p.endDate.toISODate()!;            
            if (!displayMilestone)
              return null;
            let mStartX = posX(DateTime.fromISO(milestone.targetDate!));
            let mSize = 8;
            return <g key={milestone.id} transform={translate(mStartX - (mSize / 2), (rowHeight - mSize) / 2)} cursor='pointer' onClick={e => Navigator.view(toLite(milestone), { isOperationVisible: () => false, readOnly: true })}>
              <title>{milestone.name} {DateTime.fromISO(milestone.targetDate!).toLocaleString()}</title>
              <path d={`M ${0} ${mSize / 2} L ${mSize / 2} ${0} L ${mSize} ${mSize / 2} L ${mSize / 2} ${mSize} L ${0} ${mSize / 2} Z`} strokeWidth={1} fill={'purple'} />
            </g>
          })}
        </g>
        {isExpanded && children.map(child => renderRow(child))}
      </g>
    );
  }
}

function StartRoundedRect({ width, height, color }: { width: number; height: number; color: string }): React.ReactNode {
  if (width <= 0)
    return null;
  var finalWidth = width <= 3 ? 0 : width - 3;
  return <path d={`M0,3 q0,-3 3,-3 h${finalWidth} v${height} h-${finalWidth} q-3,0 -3,-3 v-${height - 6} z`} fill={color} />;
}

