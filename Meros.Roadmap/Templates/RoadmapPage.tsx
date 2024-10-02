import { DateTime } from 'luxon'
import * as React from 'react'
import { useParams } from 'react-router-dom'
import { useLocation } from 'react-router'
import { useAPI, useForceUpdate, useSize, useUpdatedRef } from '@framework/Hooks'
import { Entity, EntityControlMessage, getToString, is, JavascriptMessage, Lite, liteKey, newMListElement, toLite } from '@framework/Signum.Entities'
import { Finder } from '@framework/Finder'
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule'
import { translate } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils'
import "./RoadmapPage.css"
import { EventEntity, MilestoneRoadmapMixin, RoadmapEntity, RoadmapMessage, RoadmapModel, RoadmapOperation, RoadmapTopicEntity } from '../Meros.Roadmap'
import { newLite } from '@framework/Reflection'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Navigator } from '@framework/Navigator'
import { useThrottle } from '@framework/Hooks'
import TextEllipsis from '@extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { softCast } from '@framework/Globals'
import { Color } from '@framework/Basics/Color'
import { QueryString } from '@framework/QueryString'
import { TypeContext, CheckboxLine } from '@framework/Lines'
import * as AppContext from '@framework/AppContext'
import { Operations } from '@framework/Operations'
import { MilestoneEntity, ProtocolPointEntity, ProtocolPointState } from '../../Meros.Protocol/Meros.Protocol'
import { LockedContent, useCryptoKey } from '../../Meros.Project/Cryptography'
import { ProjectMessage } from '../../Meros.Project/Meros.Project'
import { ProjectClient, downloadSVG } from '../../Meros.Project/ProjectClient'
import { EncryptedText } from '../RoadmapClient'


interface PlanDay {
  day: string;
  isSaturday: boolean;
  weekStart: string;
  monthStart: string;
  yearStart: string;
}

interface TopicInfo {
  topic: Lite<RoadmapTopicEntity>;
  name: string
  topicColor: string;
  milestones: Array<Array<MilestoneEntity>>;
} 

interface ProtocolPointInfo {
  lite: Lite<ProtocolPointEntity>;
  description : string;
  deadline: string | null;
  state: ProtocolPointState;
}

interface DependencyPoint {
  lite: Lite<MilestoneEntity>;
  x: number;
  y: number;
}

interface DependencyLine {
  from: DependencyPoint;
  to: DependencyPoint;
}

export default function Roadmap(): React.JSX.Element | null {

  const params = useParams() as { roadmapId: string | undefined };

  const forceUpdate = useForceUpdate();

  const [refreshCount, setRefreshCount] = React.useState<number>(0);
  const [isFullScreen, setIsFullScreen] = React.useState(false);
  const [secondRenderMode, setSecondRenderMode] = React.useState(false);

  useThrottle(isFullScreen, 200);

  const svgRef = React.useRef<SVGSVGElement>(null);

  const { size, setContainer, element: div } = useSize({initialTimeout: 100, resizeTimeout: 200, autoResetOnHide: true});

  const location = useLocation();
  var model = React.useMemo(() => {
    var m = getModelFromSearch(location.search);
    return m;
  }, []);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  React.useEffect(() => {
    var sm = getModelFromSearch(location.search);
    if (model.hideLines != sm.hideLines)
      AppContext.navigate("/roadmap/" + params.roadmapId + "?" + getSearchFromModel(model), { replace: true });
  }, [model.hideLines]);

  var roadmap = useAPI(() => params == undefined || params.roadmapId == undefined ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: RoadmapEntity,
    filterOptions: [{ token: RoadmapEntity.token(r => r.entity), value: newLite(RoadmapEntity, params.roadmapId) }]
  }).then(list => list.firstOrNull()), [params.roadmapId, refreshCount], {avoidReset: true});

  var cryptoKey = useCryptoKey(roadmap?.project);

  var topics = useAPI(signal => roadmap == null ? Promise.resolve(undefined) : Finder.fetchEntities({
    queryName: RoadmapTopicEntity,
    filterOptions: [{ token: RoadmapTopicEntity.token(t => t.roadmap), value: roadmap }]
  }), [roadmap, refreshCount], { avoidReset: true });

  var protocolPoints = useAPI(signal => roadmap == null ? Promise.resolve(null) : Finder.getResultTableTyped({
    queryName: ProtocolPointEntity,
    filterOptions: [{ token: ProtocolPointEntity.token(pp => pp.entity.milestone?.entity).mixin(MilestoneRoadmapMixin).append(m => m.roadmapTopic?.entity?.roadmap), value: roadmap }]
  }, {
    milestone: ProtocolPointEntity.token(pp => pp.entity.milestone!),
    protocolPoint: ProtocolPointEntity.token(pp => pp.entity),
    protocolPointDeadline: ProtocolPointEntity.token(pp => pp.entity.deadline),
    protocolPointDescription: ProtocolPointEntity.token(pp => pp.entity.description),
    protocolPointState: ProtocolPointEntity.token(pp => pp.entity.state),
  }).then(array => array.groupBy(pp => liteKey(pp.milestone)).toObject(g => g.key, g => g.elements.map(pp => softCast<ProtocolPointInfo>({ lite: pp.protocolPoint, deadline: pp.protocolPointDeadline, description: pp.protocolPointDescription, state: pp.protocolPointState }))
  )), [roadmap, refreshCount], { avoidReset: true });

  if (roadmap === undefined || topics === undefined || protocolPoints === undefined || cryptoKey === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  var topicInfos = Array<TopicInfo>();

  topics.forEach(t => {    
    let topic: TopicInfo = {
      topic: toLite(t),
      name: t.name,
      topicColor: t.color,
      milestones: []
    };
    var overlapped = [...t.milestones.map(m => m.element).orderBy(m => m.startDate)];
    while (overlapped.length > 0) {
      let notOverlapped: MilestoneEntity[] = [];
      overlapped.forEach((m, i) => {
        if (notOverlapped.length == 0) {
          notOverlapped.push(m);
        }
        else {
          var lastTargetDate = DateTime.fromISO(notOverlapped.last().targetDate).plus({'day': 1}).toISODate()!;
          if(!secondRenderMode && m.startDate >= lastTargetDate || m.startDate > lastTargetDate)
            notOverlapped.push(m);    
        }       
      });
      topic.milestones.push(notOverlapped);
      overlapped = overlapped.filter(m => !notOverlapped.contains(m));
    }
    topicInfos.push(topic);
  });

  const dependencies: Array<DependencyLine> = [];
  topics.flatMap(t => t.milestones).filter(m => m.element.prerequisiteMilestone != null).forEach(m => dependencies.push({
      from: { lite: m.element.prerequisiteMilestone!, x: 0, y: 0 },
      to: { lite: toLite(m.element), x: 0, y: 0 }
    }));

  if (roadmap == null)
    return null;

  return (
    <div className="" style={!isFullScreen ? {} : ({
      position: "absolute",
      background: "white",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 10000,
    })}>
      <div className="row my-2 alert alert-secondary">
        <div className="col-sm-4 d-flex align-items-center">
          <h5 className="m-0" style={{ whiteSpace: 'nowrap' }}>{RoadmapEntity.niceName()}: <EncryptedText project={roadmap.project} cryptoKey={cryptoKey} text={roadmap.name} >{text => <>
            {cryptoKey && <LockedContent project={roadmap!.project} unlocked={cryptoKey != "Locked"} />}
            <span>{text}</span></>}
          </EncryptedText>
          </h5> {roadmap && <a href="#" className="ms-1" style={{ whiteSpace: 'nowrap' }} onClick={() => AppContext.navigate(Navigator.navigateRoute(roadmap!.project))}>{getToString(roadmap.project).etc(30)}</a>}
        </div>
        <div className="col-sm-2">
          <div className='d-block form-text'>
            <label className="label-sm" htmlFor="renderMode">
              <input className='form-check-input me-1' type='checkbox' id="renderMode" onChange={e => setSecondRenderMode(e.target.checked)} />
              {RoadmapMessage.SecondRenderMode.niceToString()}
            </label>
          </div>
        </div>
        {roadmap && <div className="col-sm-3 d-flex">
          <button className="btn btn-sm btn-outline-primary" onClick={e => {
            Navigator.view(RoadmapTopicEntity.New({ roadmap: toLite(roadmap!) })).then(e => e && setRefreshCount(a => a + 1));
          }}>
            <FontAwesomeIcon icon="plus" className="me-1" title={RoadmapMessage.NewTopic.niceToString()} />{RoadmapMessage.NewTopic.niceToString()}
          </button>
          <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
            Navigator.view(EventEntity.New({ project: roadmap!.project })).then(e => {
              if (e) {
                roadmap!.events.push(newMListElement(e));
                roadmap!.modified = true;
                Operations.API.executeEntity(roadmap!, RoadmapOperation.Save).then(e => e && setRefreshCount(a => a + 1));
              }
            });
          }}>
            <FontAwesomeIcon icon="plus" className="me-1" title={RoadmapMessage.NewEvent.niceToString()} />{RoadmapMessage.NewEvent.niceToString()}
          </button>
          <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
            Navigator.view(MilestoneEntity.New({ project: roadmap?.project })).then(e => e && setRefreshCount(a => a + 1));
          }}>
            <FontAwesomeIcon icon="plus" className="me-1" title={RoadmapMessage.NewMilestone.niceToString()} />{RoadmapMessage.NewMilestone.niceToString()}
          </button>
        </div>}
        <div className="col-sm-3">
          <div className="d-flex justify-content-end align-items-center">
            <CheckboxLine ctx={ctx.subCtx(m => m.hideLines)} onChange={forceUpdate} inlineCheckbox />
            <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
              if (!svgRef.current)
                return;

              downloadSVG(svgRef.current, `${RoadmapEntity.niceName()} ${roadmap!.name}`);
            }}>
              <FontAwesomeIcon icon="download" className="me-1" title={RoadmapMessage.DownloadChart.niceToString()} />{RoadmapMessage.DownloadChart.niceToString()}
            </button>
            <button className="btn btn-sm btn-outline-primary ms-2" onClick={e => {
              e.preventDefault();
              setIsFullScreen(!isFullScreen);
            }}>
              <FontAwesomeIcon icon={isFullScreen ? "compress" : "expand"} title={isFullScreen ? EntityControlMessage.Minimize.niceToString() : EntityControlMessage.Maximize.niceToString()} />
            </button>
          </div>
        </div>
      </div>
      <div className="p-0" ref={setContainer} >
          {topics.length > 0 && div != null && svgRef != null && <RoadmapChart
            div={div}
            startDate={roadmap.startDate}
            endDate={roadmap.endDate}
            roadmap={roadmap}
            topics={topicInfos}
            protocolPoints={protocolPoints ?? {}}
            onReload={() => setRefreshCount(c => c + 1)}
            dependencies={dependencies}
            model={model}
            svgRef={svgRef}
            cryptoKey={cryptoKey}
          />}
        </div>
    </div>
  );
}

function RoadmapChart(p: {
  startDate: string,
  endDate: string,
  roadmap: RoadmapEntity,
  topics: Array<TopicInfo>,
  protocolPoints: { [mileston: string]: Array<ProtocolPointInfo> },
  onReload: () => void,
  div: HTMLDivElement,
  dependencies: Array<DependencyLine>,
  model: RoadmapModel,
  svgRef: React.RefObject<SVGSVGElement>,
  cryptoKey: CryptoKey | null | "Locked",
}) {
  const TopicHeight = 30;
  const TopicMargin = 5;
  const MilestoneHeight = 25;
  const MilestoneMargin = 5;
  const minVisibleDayWidth = 10;
  const minVisibleWeekWidth = 20;
  const minVisibleMonthWidth = 30;
  const lineColor = "lightGray";

  const [viewStartDate, setViewStartDate] = React.useState(DateTime.fromISO(p.startDate));
  const [viewEndDate, setViewEndDate] = React.useState(DateTime.fromISO(p.endDate));
  const [showDetail, setShowDetail] = React.useState<Array<Lite<MilestoneEntity>>>([]);
  const [mouseIsDown, setMouseIsDown] = React.useState(false);
  const [mouseIsMoved, setMouseIsMoved] = React.useState(false);

  const topics = p.topics;

  var startDate = viewStartDate;
  var endDate = viewEndDate;
  
  var viewDaysCount = endDate.diff(startDate, 'days').days + 1;

  var rangeOffset = Math.ceil(endDate.diff(startDate, 'days').days * 0.3);
  startDate = startDate.plus({ days: - rangeOffset });
  endDate = endDate.plus({ days: rangeOffset});

  const planDays = React.useMemo<PlanDay[]>(() => allDays(startDate, endDate), [startDate, endDate]);

  var chartStartDate = startDate;
  var chartEndDate = endDate.plus({ day: 1 });
  var divWidth = p.div.clientWidth - 10;

  var dayWidth = divWidth / viewDaysCount;

  var xOffset = posX(viewStartDate);

  var yRule = Rule.create({
    years: 30,
    months: dayWidth * 30 >= minVisibleMonthWidth ? 30 : 0,
    weeks: dayWidth * 7 >= minVisibleWeekWidth ? 30 : 0,
    days: dayWidth >= minVisibleDayWidth ? 30 : 0,
    margin: 5,
    content: Math.max(
      topics.length * (TopicHeight + TopicMargin) +
      topics.flatMap(t => t.milestones).length * (MilestoneHeight + MilestoneMargin) +
      showDetail.map(m => p.protocolPoints[liteKey(m)].length * (MilestoneHeight + MilestoneMargin)).sum()
      , 100)
  });

  React.useEffect(() => {
    p.div.addEventListener("wheel", handleWheel, { passive: false, capture: true });
    return () => {
      p.div.removeEventListener("wheel", handleWheel);
    };
  }, []);

  var datePair = useUpdatedRef({ startDate: viewStartDate, endDate: viewEndDate });

  function handleWheel(e: WheelEvent) {
    if (!e.altKey)
      return;

    e.preventDefault();
    e.stopPropagation();

    var startDate = datePair.current.startDate;
    var endDate = datePair.current.endDate;

    let totalDays = endDate.diff(startDate, "days").days;

    if (e.deltaY < 0 && totalDays <= 7)
      return;

    let ne = e/*.nativeEvent*/ as MouseEvent;

    let ratio = (ne.clientX - p.div.getBoundingClientRect().left) / divWidth;

    const inc = 1.2;

    let delta = 1 - (e.deltaY > 0 ? (1 / inc) : inc);

    setViewStartDate(a => a.plus({ days: - Math.round(totalDays * delta * ratio) }));
    setViewEndDate(a => a.plus({ days: Math.round(totalDays * delta * (1 - ratio)) }));
  }

  function posX(date: DateTime) {
    var clamp = DateTime.min(DateTime.max(chartStartDate, date), chartEndDate);

    return clamp.diff(chartStartDate, "days").days * dayWidth;
  }

  function handleMouseMove(e: React.MouseEvent<SVGElement, MouseEvent>) {
    e.preventDefault();
    e.stopPropagation();

    if (mouseIsDown) {
      setMouseIsMoved(true);

      var movedDays = Math.round(e.movementX / dayWidth);
      setViewStartDate(a => a.plus({ days: -movedDays }));
      setViewEndDate(a => a.plus({ days: -movedDays }));
    } else if (mouseIsMoved)
      setMouseIsMoved(false);
  }

  function handleClick(e: React.MouseEvent<SVGElement, MouseEvent>, liteOrEntity: Lite<Entity> | Entity) {
    e.preventDefault();
    e.stopPropagation();

    if (!mouseIsMoved) {
      Navigator.view(liteOrEntity).then(p.onReload);
    }
  }

  var mouseCursor = mouseIsMoved && mouseIsDown ? undefined : "pointer";

  var topicsCurrentY = yRule.start('content');
  var currentDate: DateTime | undefined = DateTime.now();
  if (currentDate < viewStartDate || currentDate > viewEndDate)
    currentDate = undefined;
  
  return (p.cryptoKey == "Locked" ? <svg xmlns="http://www.w3.org/2000/svg" ref={p.svgRef}
    width={divWidth}
    height={yRule.end('content') + 2}
  ><text transform={translate(10, 10)}>{ProjectMessage.UnlockEncryptedContent.niceToString()}</text> </svg> :
    <svg xmlns="http://www.w3.org/2000/svg" ref={p.svgRef}
      width={divWidth}
      height={yRule.end('content') + 2}
      shapeRendering={'crispEdges'}
      onMouseDown={e => { e.preventDefault(); setMouseIsDown(true); setMouseIsMoved(false); }}
      onMouseUp={e => { e.preventDefault(); setMouseIsDown(false); }}
      onMouseMove={handleMouseMove}
      onMouseLeave={e => { e.preventDefault(); setMouseIsDown(false); setMouseIsMoved(false); }}
      cursor={mouseIsMoved && mouseIsDown ? "all-scroll" : undefined}
    >
      {/* years */}
      <g>
        {planDays.groupBy(p => p.yearStart).map((gr, i) => {
          var date = DateTime.fromISO(gr.key);
          var yearWidth = gr.elements.length * dayWidth;

          return (<g key={"year" + gr.key} className="animated-rect">
            <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('years') + 1)} y1={yRule.size('years')} stroke={lineColor} />
            <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('years') + 1)} y1={yRule.size('years')} y2={yRule.size('years')} x2={yearWidth * 2 /*avoid flickering*/} stroke={lineColor} />
            <text className="animated-rect"
              transform={translate(posX(date) - xOffset + yearWidth / 2, yRule.start('years') + yRule.size('years') / 2 + 1)}
              dominantBaseline="middle"
              textAnchor="middle"
            >{DateTime.fromISO(gr.key).toFormat("yyyy")}</text>
          </g>);
        })}
      </g>

      {/* months */}
      <g>
        {yRule.size('months') && planDays.groupBy(p => p.monthStart).map((gr, i) => {
          var date = DateTime.fromISO(gr.key);
          var monthWidth = gr.elements.length * dayWidth;

          return (<g key={"month" + gr.key} className="animated-rect">
            <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('months') + 1)} y1={yRule.size('months')} stroke={lineColor} />
            <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('months') + 1)} y1={yRule.size('months')} y2={yRule.size('months')} x2={monthWidth * 2 /*avoid flickering*/} stroke={lineColor} />
            <text className="animated-rect"
              transform={translate(posX(date) - xOffset + monthWidth / 2, yRule.start('months') + yRule.size('months') / 2 + 1)}
              dominantBaseline="middle"
              textAnchor="middle"
            >{DateTime.fromISO(gr.key).toFormat(dayWidth > 3 ? "MMMM" : "MMM")}</text>
          </g>);
        })}
      </g>

      {/* weeks */}
      <g>
        {yRule.has('weeks') && planDays.groupBy(p => p.weekStart).map((gr, i) => {
          var date = DateTime.fromISO(gr.key);
          var weekWidth = gr.elements.length * dayWidth;

          return (<g key={"week" + gr.key} className="animated-rect">
            <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('weeks') + 1)} y1={yRule.size('weeks')} stroke={lineColor} />
            <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('weeks') + 1)} y1={yRule.size('weeks')} y2={yRule.size('weeks')} x2={weekWidth * 2 /*avoid flickering*/} stroke={lineColor} />
            {weekWidth > minVisibleWeekWidth && <text className="animated-rect"
              transform={translate(posX(date) - xOffset + weekWidth / 2, yRule.start('weeks') + yRule.size('weeks') / 2 + 1)}
              dominantBaseline="middle"
              textAnchor="middle"
            >{(dayWidth > minVisibleDayWidth ? "KW " : "") + DateTime.fromISO(gr.key).weekNumber}</text>}
          </g>);
        })
        }
      </g >

      {/* days */}
      <g>
        {planDays.map((d, i) => {
          var date = DateTime.fromISO(d.day);
          var dayIsVisible = dayWidth >= minVisibleDayWidth;
          var weekendIsVisible = yRule.has('weeks') && d.isSaturday;
          var endOfMonthIsVisible = !yRule.has('weeks') && yRule.has('months') && date.day == 1;
          var endOfYearIsVisible = !yRule.has('weeks') && !yRule.has('months') && date.day == 1 && date.month == 1;
          return ((dayIsVisible || weekendIsVisible || endOfMonthIsVisible || endOfYearIsVisible) && <g key={"day" + d.day} className="animated-rect" >
            {weekendIsVisible && <rect className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('days') + 1)} strokeWidth={0} width={dayWidth * 2 /*sat & sun*/} height={yRule.size('content') + yRule.size('days')} fill={"#f5f5f5"} />}
            {dayIsVisible && <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('days') + 1)} y2={yRule.size('days')} stroke={lineColor} />}
            {dayIsVisible && <line className="animated-rect" transform={translate(posX(date) - xOffset, yRule.start('days') + 1)} y1={yRule.size('days')} y2={yRule.size('days')} x2={dayWidth * 2 /*avoid flickering*/} stroke={lineColor} />}
            {dayIsVisible && dayWidth >= 20 && <text className="animated-rect"
              transform={translate(posX(date) - xOffset + dayWidth / 2, yRule.start('days') + yRule.size('days') / 2 + 1)}
              dominantBaseline="middle"
              textAnchor="middle"
            >{DateTime.fromISO(d.day).toFormat(dayWidth >= 50 ? "ccc d" : "d")}</text>}
            {dayIsVisible && <line className="animated-rect" transform={translate(posX(date.plus({ day: 1 })) - xOffset, 0)} y1={yRule.end('weeks')} stroke="lightgray" y2={yRule.end('content')} />}
            {endOfMonthIsVisible && <line className="animated-rect" transform={translate(posX(date) - xOffset, 0)} y1={yRule.end('months')} y2={yRule.end('content')} stroke={lineColor} />}
            {endOfYearIsVisible && <line className="animated-rect" transform={translate(posX(date) - xOffset, 0)} y1={yRule.end('years')} y2={yRule.end('content')} stroke={lineColor} />}
          </g>);
        })}
      </g>

      {/* topics */}
      <g>
        {topics && topics.map(t => {
          let roadMapStartDate = DateTime.fromISO(p.startDate);
          let roadMapEndDate = DateTime.fromISO(p.endDate);
          let topicStartX = posX(roadMapStartDate) - xOffset;
          let topicEndX = posX(DateTime.fromISO(p.endDate)) - xOffset;
          let topicWidth = topicEndX - topicStartX + 1;
          let topicTextX = viewStartDate >= roadMapEndDate ? undefined :
            viewStartDate > roadMapStartDate ? posX(viewStartDate) - posX(roadMapStartDate) : 0;
          let topicStartY = topicsCurrentY;
          let milestoneCurrentY = TopicHeight + TopicMargin;
          let milestoneRowCurrentY = TopicHeight + TopicMargin;
          topicsCurrentY += (TopicHeight + TopicMargin);
          let topicColor = t.topicColor ? t.topicColor : "lightBlue";
          return (
            <g key={"topic" + t.topic.id} transform={translate(topicStartX, topicStartY)} className="animated-rect" >
              <rect className="animated-rect"
                rx={7}
                transform={translate(0, 0)}
                width={topicWidth}
                height={TopicHeight}
                fill={topicColor}
                strokeWidth="1"
                stroke="gray"
                cursor={mouseCursor}
                onClick={e => handleClick(e, t.topic)}
              />
              {topicTextX != undefined && <EncryptedText project={p.roadmap.project} cryptoKey={p.cryptoKey} text={t.name} >
                {text => <TextEllipsis className="animated-rect"
                  transform={translate(topicTextX! + 10, TopicHeight / 2)}
                  textAnchor="start"
                  maxWidth={topicWidth - 10}
                  dominantBaseline="middle"
                  fill={Color.parse(topicColor).opositePole().toString()}
                  style={{ fontWeight: "bold", fontSize: "14px" }}
                  cursor={mouseCursor}
                  onClick={e => handleClick(e, t.topic)}
                >
                  {text}
                </TextEllipsis>}
              </EncryptedText>}

              {/* milestone */}
              {t.milestones.map(milestonesInRow => {
                let milestoneStartY = milestoneCurrentY;
                topicsCurrentY += (MilestoneHeight + MilestoneMargin);
                milestoneCurrentY += (MilestoneHeight + MilestoneMargin);


                return milestonesInRow.map((m, i) => {
                  let protocolPointCurrentY = MilestoneHeight + MilestoneMargin;
                  let sDate = DateTime.fromISO(m.startDate);
                  let tDate = DateTime.fromISO(m.targetDate);
                  let startMargin = i > 0 ? 4 : 0;
                  let key = liteKey(toLite(m));
                  let uncertainty = tDate.diff(sDate, 'days').days * (m.uncertainity ?? 0);

                  let ppCount = p.protocolPoints[key]?.length;
                  let buttonWidth = ppCount ? 20 : 0;
                  let mPosX = posX(sDate) + startMargin;
                  let milestoneStartX = mPosX - xOffset;
                  let milestoneEndX = posX(tDate.plus({ day: 1 })) - xOffset;
                  let milestoneWidth = milestoneEndX - milestoneStartX - buttonWidth + 1;
                  let milestoneUncertaintyEndX = posX(tDate.plus({ day: 1 + uncertainty })) - xOffset;
                  let milestoneUncertaintyWidth = milestoneUncertaintyEndX - milestoneEndX + 1;
                  let milestoneTextX = posX(viewStartDate) > mPosX ? (posX(viewStartDate) - Math.max(mPosX, 0)) : 0;

                  let detail = Boolean(buttonWidth) && showDetail.some(l => is(l, toLite(m)));
                  let ppHeight = ppCount * (MilestoneHeight + MilestoneMargin);

                  let arrowY = MilestoneHeight / (detail ? 2 : 2.5);
                  if (detail) {
                    if (milestonesInRow.filter(rm => !is(m, rm)).every(rm => !showDetail.some(l => is(l, toLite(rm))) ||
                      (showDetail.some(l => is(l, toLite(rm))) && p.protocolPoints[liteKey(toLite(rm))].length < ppCount))) {
                      topicsCurrentY += ppHeight;
                      milestoneCurrentY += ppHeight;
                    }
                  }

                  p.dependencies.filter(d => is(d.from.lite, toLite(m))).forEach(d => {
                    d.from.x = milestoneUncertaintyEndX;
                    d.from.y = topicStartY + milestoneStartY + (MilestoneHeight / 2);
                  });

                  p.dependencies.filter(d => is(d.to.lite, toLite(m))).forEach(d => {
                    d.to.x = milestoneStartX;
                    d.to.y = topicStartY + milestoneStartY + (MilestoneHeight / 2);
                  });

                  let milestoneColor = m.color ? m.color : "lightBlue";

                  return (
                    <g key={"milestone" + m.id} transform={translate(milestoneStartX - topicStartX, milestoneStartY)} className="animated-rect">
                      {Boolean(buttonWidth) && <g
                        onClick={e => setShowDetail(list => {
                          var lite = toLite(m);
                          if (list.some(l => is(l, lite)))
                            return [...list.filter(l => !is(l, lite))];
                          return [...list, lite];
                        })}>
                        <rect className="animated-rect"
                          transform={translate(0, 0)}
                          width={20}
                          style={{ borderRight: 0 }}
                          height={MilestoneHeight}
                          strokeWidth="1"
                          stroke="gray"
                          fill={milestoneColor}
                          cursor={mouseCursor}
                        />
                        <line className="animated-rect" x1={5} y1={arrowY} x2={10} y2={arrowY + (detail ? -5 : 5)} stroke={Color.parse(milestoneColor).opositePole().toString()} />
                        <line className="animated-rect" x1={10} y1={arrowY + (detail ? -5 : 5)} x2={15} y2={arrowY} stroke={Color.parse(milestoneColor).opositePole().toString()} />
                      </g>}
                      <g transform={translate(buttonWidth, 0)}>
                        <rect
                          className="animated-rect"
                          transform={translate(0, 0)}
                          style={{ borderLeft: 0 }}
                          width={milestoneWidth}
                          height={MilestoneHeight}
                          strokeWidth="1"
                          stroke="gray"
                          fill={milestoneColor}
                          cursor={mouseCursor}
                          onClick={e => handleClick(e, m)}
                        />
                        <EncryptedText project={p.roadmap.project} cryptoKey={p.cryptoKey} text={m.name}>
                          {text => <TextEllipsis className="animated-rect"
                            transform={translate(milestoneTextX + 5, MilestoneHeight / 2)}
                            maxWidth={milestoneWidth - 5}
                            textAnchor="start"
                            dominantBaseline="middle"
                            fill={Color.parse(milestoneColor).opositePole().toString()}
                            style={{ fontSize: "14px" }}
                            cursor={mouseCursor}
                            onClick={e => handleClick(e, m)}
                          >{text}</TextEllipsis>}
                        </EncryptedText>
                        <title>
                          <EncryptedText project={p.roadmap.project} cryptoKey={p.cryptoKey} text={m.name} >{text => text}</EncryptedText>
                        </title>
                        {m.uncertainity && <g transform={translate(milestoneWidth, 0)}>
                          <defs>
                            <pattern id={"lines" + m.id} height="10" width="10" patternTransform="rotate(-45)" patternUnits="userSpaceOnUse">
                              <rect width="10" height="10" fill={newShade(milestoneColor, 50)} />
                              <line x1="0" y1="4" x2="5" y2="4" strokeWidth="2" stroke={milestoneColor} />
                            </pattern>
                          </defs>
                          <rect
                            className="animated-rect"
                            transform={translate(0, 0)}
                            style={{ borderLeft: 0 }}
                            width={milestoneUncertaintyWidth}
                            height={MilestoneHeight}
                            strokeWidth="1"
                            stroke="gray"
                            fill={`url(#lines${m.id}) `}
                            cursor={mouseCursor}
                            onClick={e => handleClick(e, m)}
                          />
                        </g>}
                      </g>
                      {detail && <g transform={translate(buttonWidth, MilestoneHeight)}>
                        <rect
                          className="animated-rect"
                          transform={translate(0, 0)}
                          style={{ borderLeft: 0 }}
                          width={milestoneWidth}
                          height={ppHeight}
                          strokeWidth="1"
                          stroke="gray"
                          fill={milestoneColor}
                        />
                      </g>}
                      {detail && p.protocolPoints[key].map(pp => {
                        let ppWidth = pp.deadline ? posX(DateTime.fromISO(pp.deadline).plus({ day: 1 })) - xOffset - milestoneStartX - buttonWidth + 1 :
                          milestoneWidth;

                        let ppStartY = protocolPointCurrentY;
                        protocolPointCurrentY += (MilestoneHeight + MilestoneMargin);
                        let ppColor = newShade(milestoneColor, 50);
                        return (
                          <g key={"point" + pp.lite.id} transform={translate(buttonWidth, ppStartY)}>
                            <rect
                              className="animated-rect"
                              transform={translate(0, 0)}
                              style={{ borderLeft: 0 }}
                              width={ppWidth}
                              height={MilestoneHeight - 4}
                              strokeWidth="1"
                              stroke="gray"
                              fill={ppColor}
                              cursor={mouseCursor}
                              onClick={e => handleClick(e, pp.lite)}
                            />
                            <EncryptedText project={p.roadmap.project} cryptoKey={p.cryptoKey} text={pp.description}>
                              {text => text && <TextEllipsis className="animated-rect"
                                transform={translate(milestoneTextX + 5, MilestoneHeight / 2)}
                                maxWidth={ppWidth - 5}
                                textAnchor="start"
                                dominantBaseline="middle"
                                fill={Color.parse(ppColor).opositePole().toString()}
                                style={{ fontSize: "12px", textDecorationLine: pp.state == 'Done' ? 'line-through' : undefined }}
                                cursor={mouseCursor}
                                onClick={e => handleClick(e, pp.lite)}
                              >
                                {ProjectClient.stripHtml(text.contains("\n") ? text.before("\n") : text)}
                              </TextEllipsis>}
                            </EncryptedText>

                            <title>
                              <EncryptedText project={p.roadmap.project} cryptoKey={p.cryptoKey} text={pp.description} >{text => text && ProjectClient.stripHtml(text)}</EncryptedText>
                            </title>
                          </g>
                        );
                      })}

                    </g>);
                });
              })}
            </g>);
        })}
      </g>

      {/* events*/}
      {!p.model.hideLines && <g>
        {p.roadmap.events.map(e => {
          var event = e.element;
          var eventHight = yRule.size('years') - 10;
          var eventWidth = 50;
          var eventPosX = posX(DateTime.fromISO(event.date).plus({ days: 1 }));
          let eventStartX = eventPosX - xOffset;
          let eventColor = event.color ? event.color : "orange";
          return (
            <g key={"event" + event.id} className="animated-rect" >
              <rect
                className="animated-rect"
                transform={translate(eventStartX, yRule.start('years') + 5)}
                width={eventWidth}
                height={eventHight}
                fill={eventColor}
                cursor={mouseCursor}
                onClick={e => handleClick(e, event)}
              />
              <EncryptedText project={p.roadmap.project} cryptoKey={p.cryptoKey} text={event.name} >
                {text => <TextEllipsis className="animated-rect"
                  transform={translate(eventStartX + 2, yRule.start('years') + 5 + eventHight / 2)}
                  maxWidth={eventWidth - 2}
                  textAnchor="start"
                  dominantBaseline="middle"
                  style={{ fontSize: "10px", fill: Color.parse(eventColor).opositePole().toString() }}
                  cursor={mouseCursor}
                  onClick={e => handleClick(e, event)}
                >{text}</TextEllipsis>}
              </EncryptedText>
              
              <line className="animated-rect" x1={eventStartX} y1={yRule.start('years') + 5} x2={eventStartX} y2={yRule.end('content')} stroke={eventColor} />
              <title>
                <EncryptedText project={p.roadmap.project} cryptoKey={p.cryptoKey} text={event.description ?? ""} >
                  {text => text }
                </EncryptedText>
              </title>
            </g>
          );
        })}
      </g>}
      {!p.model.hideLines && <g>
        {p.dependencies.map(d => <path key={"dependency" + d.to.lite.id} className="animated-rect"
          d={`M ${d.from.x} ${d.from.y} C ${d.from.x + 50} ${d.from.y} ${d.to.x - 50} ${d.to.y} ${d.to.x} ${d.to.y}`}
          fill="none"
          stroke="orange"
          strokeWidth="2" />)}
      </g>}

      {!p.model.hideLines && currentDate && < g >
        <line className="animated-rect" transform={translate(posX(currentDate) - xOffset, 0)} y1={yRule.start('years')} y2={yRule.end('content')} stroke="blue" strokeWidth="1" strokeDasharray="5 2" />
      </g>}
      <rect x={1} y={1} width={viewDaysCount * dayWidth - 2} height={yRule.end('content')} stroke="black" strokeWidth={1} fill="none" />
    </svg>
  );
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
      yearStart: d.startOf('year').toISODate()!,
    });
  }
  return days;
}

function standardize_color(str:string) {
  var ctx = document.createElement("canvas").getContext("2d");
  if (ctx) {
    ctx.fillStyle = str;
    return ctx?.fillStyle;
  }
  throw new Error("Standardize_color => Can not create canvas.")
}

// https://natclark.com/tutorials/javascript-lighten-darken-hex-color/
const newShade = (color: string, magnitude:number) => {
  var hexColor = color;
  if (hexColor[0] != '#')
    hexColor = standardize_color(hexColor);

  hexColor = hexColor.replace(`#`, ``);
  if (hexColor.length === 6) {
    const decimalColor = parseInt(hexColor, 16);
    let r = (decimalColor >> 16) + magnitude;
    r > 255 && (r = 255);
    r < 0 && (r = 0);
    let g = (decimalColor & 0x0000ff) + magnitude;
    g > 255 && (g = 255);
    g < 0 && (g = 0);
    let b = ((decimalColor >> 8) & 0x00ff) + magnitude;
    b > 255 && (b = 255);
    b < 0 && (b = 0);
    return `#${(g | (b << 8) | (r << 16)).toString(16)}`;
  } else {
    return hexColor;
  }
};


function getModelFromSearch(search: string): RoadmapModel{

  var p = QueryString.parse(search);

  var hideLines = window.localStorage.getItem("RoadmapHideLines");

  var model = RoadmapModel.New({
    hideLines: p.hideLines != null ? Boolean(p.hideLines == "true") : Boolean(hideLines),
  });

  return model;
}

function getSearchFromModel(model: RoadmapModel): string {
  return QueryString.stringify({
    hideLines: model.hideLines ? "true" : "false",
  });
}
